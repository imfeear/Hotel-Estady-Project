import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('uses one refresh call for concurrent 401 responses and retries both requests', () => {
    localStorage.setItem('access_token', 'expired-access-token');
    let response: unknown;

    forkJoin([http.get('/api/protected'), http.get('/api/protected')]).subscribe(
      (value) => (response = value),
    );

    const initialRequests = httpTesting.match('/api/protected');
    expect(initialRequests).toHaveLength(2);
    for (const request of initialRequests) {
      expect(request.request.headers.get('Authorization')).toBe('Bearer expired-access-token');
      request.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });
    }

    const refreshRequest = httpTesting.expectOne('/api/auth/refresh');
    expect(refreshRequest.request.withCredentials).toBe(true);
    refreshRequest.flush({ access_token: 'new-access-token' });

    const retriedRequests = httpTesting.match('/api/protected');
    expect(retriedRequests).toHaveLength(2);
    retriedRequests.forEach((request, index) => {
      expect(request.request.headers.get('Authorization')).toBe('Bearer new-access-token');
      request.flush({ index });
    });

    expect(response).toEqual([{ index: 0 }, { index: 1 }]);
    expect(TestBed.inject(AuthService).getAccessToken()).toBe('new-access-token');
  });
});
