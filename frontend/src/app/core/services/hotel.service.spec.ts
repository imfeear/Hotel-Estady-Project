import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HotelApplication, HotelService } from './hotel.service';

describe('HotelService hotel applications', () => {
  let service: HotelService;
  let http: HttpTestingController;

  const application: HotelApplication = {
    id: '507f1f77bcf86cd799439011',
    status: 'pending',
    hotel: {
      name: 'Hotel Teste',
      description: 'Descrição do hotel',
      city: 'Recife',
      country: 'Brasil',
      imageUrl: '/api/uploads/hotel-images/teste.jpg',
      price: 300,
    },
    createdAt: '2026-09-07T12:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [HotelService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(HotelService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('includes the application id in the approval URL', () => {
    service.approveHotelApplication(application.id).subscribe();

    const request = http.expectOne('/api/hotel-applications/507f1f77bcf86cd799439011/approve');
    expect(request.request.method).toBe('PATCH');
    request.flush({ data: { ...application, status: 'approved' } });
  });

  it('includes the application id and reason in the rejection request', () => {
    service.rejectHotelApplication(application.id, 'Foto pouco nítida.').subscribe();

    const request = http.expectOne('/api/hotel-applications/507f1f77bcf86cd799439011/reject');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ reason: 'Foto pouco nítida.' });
    request.flush({ data: { ...application, status: 'rejected' } });
  });
});
