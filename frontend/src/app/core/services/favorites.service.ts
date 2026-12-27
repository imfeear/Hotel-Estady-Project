import { Injectable, inject, signal } from '@angular/core';
import { Observable, of, tap } from 'rxjs';

import { AccountService } from './account.service';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly accountService = inject(AccountService);
  private readonly authService = inject(AuthService);
  private readonly favoriteIdsState = signal<string[]>([]);
  private loadedForUserId: string | null = null;

  readonly favoriteIds = this.favoriteIdsState.asReadonly();

  load(force = false): Observable<string[]> {
    if (!this.authService.hasValidAccessToken()) {
      this.reset();
      return of([]);
    }

    const userId = String(this.authService.getTokenPayload()?.['userId'] ?? '');
    if (this.loadedForUserId === userId && !force) return of(this.favoriteIdsState());

    return this.accountService.getFavoriteHotelIds().pipe(
      tap((ids) => {
        this.favoriteIdsState.set(ids);
        this.loadedForUserId = userId;
      }),
    );
  }

  toggle(hotelId: string): Observable<string[]> {
    return this.isFavorite(hotelId) ? this.remove(hotelId) : this.add(hotelId);
  }

  add(hotelId: string): Observable<string[]> {
    return this.accountService
      .addFavorite(hotelId)
      .pipe(tap((ids) => this.favoriteIdsState.set(ids)));
  }

  remove(hotelId: string): Observable<string[]> {
    return this.accountService
      .removeFavorite(hotelId)
      .pipe(tap((ids) => this.favoriteIdsState.set(ids)));
  }

  isFavorite(hotelId: string): boolean {
    return this.favoriteIdsState().includes(hotelId);
  }

  reset(): void {
    this.favoriteIdsState.set([]);
    this.loadedForUserId = null;
  }
}
