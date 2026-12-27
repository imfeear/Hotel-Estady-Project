import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = () => {
  const router = inject(Router);
  const authService = inject(AuthService);
  const isAdmin = () => authService.getTokenPayload()?.['role'] === 'admin';

  if (authService.hasValidAccessToken()) {
    return isAdmin() ? true : router.createUrlTree(['/home']);
  }

  if (typeof window === 'undefined') {
    return router.createUrlTree(['/home']);
  }

  return authService.refreshAccessToken().pipe(
    map(() => (isAdmin() ? true : router.createUrlTree(['/home']))),
    catchError(() => {
      authService.clearSession();
      return of(router.createUrlTree(['/home']));
    }),
  );
};
