import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/hotel/auth/login-page/components/login-page.component').then(
        (module) => module.LoginPageComponent,
      ),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/hotel/auth/register-page/register-page').then(
        (module) => module.RegisterPageComponent,
      ),
  },
  {
    path: 'home',
    loadComponent: () =>
      import('./features/hotel/home/home-page/home-page').then(
        (module) => module.HomePageComponent,
      ),
  },
  {
    path: 'search',
    loadComponent: () =>
      import('./features/hotel/search-results/search-results-page.component').then(
        (module) => module.SearchResultsPageComponent,
      ),
  },
  {
    path: 'hotel/:id',
    loadComponent: () =>
      import('./features/hotel-details/hotel-details-page/hotel-details-page.component').then(
        (module) => module.HotelDetailsPageComponent,
      ),
  },
  {
    path: 'host/:id',
    loadComponent: () =>
      import('./features/host-profile/host-profile-page/host-profile-page.component').then(
        (module) => module.HostProfilePageComponent,
      ),
  },
  {
    path: 'host/hotel/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/host/create-hotel-flow/create-hotel-flow.component').then(
        (module) => module.CreateHotelFlowComponent,
      ),
  },
  {
    path: 'favorites',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/favorites/favorites-page/favorites-page.component').then(
        (module) => module.FavoritesPageComponent,
      ),
  },
  {
    path: 'booking/summary',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/booking/booking-summary-page/booking-summary-page.component').then(
        (module) => module.BookingSummaryPageComponent,
      ),
  },
  {
    path: 'history',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reservation-history/reservation-history-page/reservation-history-page.component').then(
        (module) => module.ReservationHistoryPageComponent,
      ),
  },
  {
    path: 'history/:id/cancel',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/cancellation/cancellation-page/cancellation-page.component').then(
        (module) => module.CancellationPageComponent,
      ),
  },
  {
    path: 'history/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reservation-details/reservation-details-page/reservation-details-page.component').then(
        (module) => module.ReservationDetailsPageComponent,
      ),
  },
  {
    path: 'combinations',
    loadComponent: () =>
      import('./features/room-combinations/room-combinations-page/room-combinations-page.component').then(
        (module) => module.RoomCombinationsPageComponent,
      ),
  },
  ...['profile', 'profile/security', 'profile/payments', 'profile/notifications'].map(
    (path, index) => ({
      path,
      canActivate: [authGuard],
      data: { mode: ['profile', 'security', 'payments', 'notifications'][index] },
      loadComponent: () =>
        import('./features/account/account-page/account-page.component').then(
          (module) => module.AccountPageComponent,
        ),
    }),
  ),
  {
    path: 'hotel-applications',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/hotel-applications/my-applications-page/my-applications-page.component').then(
        (module) => module.MyApplicationsPageComponent,
      ),
  },
  {
    path: 'admin/hotel-applications',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/hotel-applications-page/hotel-applications-page.component').then(
        (module) => module.HotelApplicationsAdminPageComponent,
      ),
  },
  {
    path: 'admin/hotels',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/manage-hotels-page/manage-hotels-page.component').then(
        (module) => module.ManageHotelsPageComponent,
      ),
  },
  {
    path: 'admin/hotels/new',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/create-hotel-page/create-hotel-page.component').then(
        (module) => module.CreateHotelPageComponent,
      ),
  },
  {
    path: 'admin/hotels/edit/:id',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/edit-hotel-page/edit-hotel-page.component').then(
        (module) => module.EditHotelPageComponent,
      ),
  },
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: '**', redirectTo: 'home' },
];
