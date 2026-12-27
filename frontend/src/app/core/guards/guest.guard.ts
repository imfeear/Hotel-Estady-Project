import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  const authService = inject(AuthService);
  if (authService.hasValidAccessToken()) return router.createUrlTree(['/home']);
  if (typeof window === 'undefined' || !authService.getAccessToken()) return true;

  return authService.refreshAccessToken().pipe(
    map(() => router.createUrlTree(['/home'])),
    catchError(() => {
      authService.clearSession();
      return of(true);
    }),
  );
};
