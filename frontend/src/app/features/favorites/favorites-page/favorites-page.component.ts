import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faArrowRight, faHeart, faRotateRight } from '@fortawesome/free-solid-svg-icons';

import { FavoritesService } from '../../../core/services/favorites.service';
import { HotelService } from '../../../core/services/hotel.service';
import { FooterComponent } from '../../../layout/footer/footer.component';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';
import { HotelListComponent } from '../../hotel/home/components/hotel-list/hotel-list';
import { Hotel } from '../../hotel/home/models/hotel.model';

@Component({
  selector: 'app-favorites-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FontAwesomeModule,
    NavbarComponent,
    FooterComponent,
    HotelListComponent,
  ],
  providers: [HotelService],
  templateUrl: './favorites-page.component.html',
  styleUrl: './favorites-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoritesPageComponent implements OnInit {
  private readonly hotelService = inject(HotelService);
  private readonly favoritesService = inject(FavoritesService);
  private readonly router = inject(Router);

  readonly hotels = signal<Hotel[]>([]);
  readonly favoriteIds = this.favoritesService.favoriteIds;
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly removingId = signal<string | null>(null);

  readonly faArrowRight = faArrowRight;
  readonly faHeart = faHeart;
  readonly faRotateRight = faRotateRight;

  ngOnInit(): void {
    this.loadFavorites();
  }

  loadFavorites(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      ids: this.favoritesService.load(true),
      hotels: this.hotelService.getHotels(),
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ ids, hotels }) => {
          const favoriteSet = new Set(ids);
          this.hotels.set(hotels.filter((hotel) => favoriteSet.has(hotel.id)));
        },
        error: () => {
          this.error.set('Não foi possível carregar seus favoritos. Tente novamente.');
        },
      });
  }

  openHotel(hotel: Hotel): void {
    void this.router.navigate(['/hotel', hotel.id]);
  }

  removeFavorite(hotel: Hotel): void {
    if (this.removingId()) return;
    this.removingId.set(hotel.id);
    this.error.set(null);

    this.favoritesService
      .remove(hotel.id)
      .pipe(finalize(() => this.removingId.set(null)))
      .subscribe({
        next: () => this.hotels.update((hotels) => hotels.filter((item) => item.id !== hotel.id)),
        error: () => this.error.set('Não foi possível remover o hotel dos favoritos.'),
      });
  }
}
