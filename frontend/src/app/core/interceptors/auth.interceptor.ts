import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

const API_ORIGIN = '/api/';
const AUTH_ORIGIN = '/api/auth/';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (typeof window === 'undefined' || !request.url.startsWith(API_ORIGIN)) {
    return next(request);
  }

  if (request.url.startsWith(AUTH_ORIGIN)) {
    return next(request);
  }

  const authService = inject(AuthService);
  const router = inject(Router);
  const notifications = inject(NotificationService);
  const token = authService.getAccessToken();
  const authenticatedRequest = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authenticatedRequest).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) return throwError(() => error);
      if (error.status !== 401) {
        const messages: Record<number, string> = {
          0: 'Não foi possível conectar ao servidor.',
          403: 'Você não tem permissão para executar esta ação.',
          404: 'O recurso solicitado não foi encontrado.',
          409: 'A operação não pôde ser concluída por causa de um conflito.',
          500: 'O servidor encontrou um erro inesperado.',
        };
        const message = messages[error.status];
        if (message) notifications.showError(message);
        return throwError(() => error);
      }

      return authService.refreshAccessToken().pipe(
        switchMap(({ access_token }) =>
          next(
            request.clone({
              setHeaders: { Authorization: `Bearer ${access_token}` },
            }),
          ),
        ),
        catchError((refreshError: unknown) => {
          authService.clearSession();
          notifications.showError('Sua sessão expirou. Entre novamente.');
          void router.navigate(['/login'], {
            queryParams: { returnUrl: router.url },
          });
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
