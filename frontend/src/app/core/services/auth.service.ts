import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { Observable, finalize, shareReplay, tap, throwError } from 'rxjs';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData extends LoginCredentials {
  name: string;
}

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  role?: 'user' | 'admin';
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginResponse {
  access_token: string;
  user: AuthUser;
}

export interface RefreshResponse {
  access_token: string;
}

interface AccessTokenPayload {
  userId?: string;
  email?: string;
  role?: 'user' | 'admin';
  exp?: number;
}

export type AuthAction = 'login' | 'register';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/auth';
  private readonly accessTokenState = signal<string | null>(this.readStoredToken());
  private readonly currentUserState = signal<AuthUser | null>(null);
  private refreshInFlight$: Observable<RefreshResponse> | null = null;

  readonly currentUser = this.currentUserState.asReadonly();
  readonly accessToken = this.accessTokenState.asReadonly();
  readonly isAuthenticated = computed(() => this.isTokenValid(this.accessTokenState()));
  readonly isAdmin = computed(() => this.isAuthenticated() && this.getTokenPayload()?.role === 'admin');

  constructor() {
    this.hydrateUserFromToken();
    effect(() => {
      if (typeof window === 'undefined') return;
      const token = this.accessTokenState();
      if (token) window.localStorage.setItem('access_token', token);
      else window.localStorage.removeItem('access_token');
    });
  }

  login(credentials: LoginCredentials): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/login`, credentials, { withCredentials: true })
      .pipe(
        tap((response) => {
          this.currentUserState.set(response.user);
          this.saveAccessToken(response.access_token);
        }),
      );
  }

  register(data: RegisterData): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${this.apiUrl}/register`, data);
  }

  refreshAccessToken(): Observable<RefreshResponse> {
    if (typeof window === 'undefined') {
      return throwError(() => new Error('Refresh de sessão indisponível no servidor'));
    }
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = this.http
        .post<RefreshResponse>(`${this.apiUrl}/refresh`, {}, { withCredentials: true })
        .pipe(
          tap((response) => {
            this.saveAccessToken(response.access_token);
            this.hydrateUserFromToken();
          }),
          finalize(() => (this.refreshInFlight$ = null)),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
    }
    return this.refreshInFlight$;
  }

  logout(): Observable<void> {
    return this.http
      .post<void>(`${this.apiUrl}/logout`, {}, { withCredentials: true })
      .pipe(finalize(() => this.clearSession()));
  }

  clearSession(): void {
    this.accessTokenState.set(null);
    this.currentUserState.set(null);
  }

  getAccessToken(): string | null {
    return this.accessTokenState();
  }

  getTokenPayload(): AccessTokenPayload | null {
    return this.decodeToken(this.accessTokenState());
  }

  hasValidAccessToken(leewaySeconds = 5): boolean {
    return this.isTokenValid(this.accessTokenState(), leewaySeconds);
  }

  getErrorMessage(error: unknown, action: AuthAction): string {
    const fallback =
      action === 'login'
        ? 'Não foi possível entrar. Tente novamente.'
        : 'Não foi possível concluir o cadastro. Tente novamente.';
    if (!(error instanceof HttpErrorResponse)) return fallback;
    if (error.status === 0)
      return 'Não foi possível conectar ao servidor. Verifique se a API está disponível.';
    if (action === 'login' && error.status === 401) return 'E-mail ou senha inválidos.';
    if (action === 'register' && error.status === 409) return 'Este e-mail já está cadastrado.';

    const messages = this.extractApiMessages(error);
    return messages.length > 0 && error.status < 500
      ? messages.map((message) => this.translateApiMessage(message)).join(' ')
      : fallback;
  }

  private saveAccessToken(token: string): void {
    this.accessTokenState.set(token);
  }

  private readStoredToken(): string | null {
    return typeof window === 'undefined' ? null : window.localStorage.getItem('access_token');
  }

  private hydrateUserFromToken(): void {
    const payload = this.getTokenPayload();
    if (!payload?.userId || !payload.email) {
      this.currentUserState.set(null);
      return;
    }
    const existing = this.currentUserState();
    this.currentUserState.set({
      _id: payload.userId,
      name: existing?.name ?? payload.email,
      email: payload.email,
      role: payload.role,
    });
  }

  private isTokenValid(token: string | null, leewaySeconds = 5): boolean {
    const expiration = this.decodeToken(token)?.exp;
    return (
      typeof expiration === 'number' && expiration > Math.floor(Date.now() / 1000) + leewaySeconds
    );
  }

  private decodeToken(token: string | null): AccessTokenPayload | null {
    if (!token || typeof window === 'undefined') return null;
    try {
      const encodedPayload = token.split('.')[1];
      if (!encodedPayload) return null;
      const normalized = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
      return JSON.parse(window.atob(padded)) as AccessTokenPayload;
    } catch {
      return null;
    }
  }

  private extractApiMessages(error: HttpErrorResponse): string[] {
    if (typeof error.error === 'string') return [error.error];
    const response = error.error as { message?: string | string[] } | null;
    if (Array.isArray(response?.message)) return response.message;
    return response?.message ? [response.message] : [];
  }

  private translateApiMessage(message: string): string {
    const knownMessages: Record<string, string> = {
      'Email already registered': 'Este e-mail já está cadastrado.',
      'Invalid credentials': 'E-mail ou senha inválidos.',
      'email must be an email': 'Informe um e-mail válido.',
      'name should not be empty': 'Informe seu nome.',
      'password should not be empty': 'Informe sua senha.',
      'password must be longer than or equal to 6 characters':
        'A senha deve ter pelo menos 6 caracteres.',
    };
    return knownMessages[message] ?? message;
  }
}
