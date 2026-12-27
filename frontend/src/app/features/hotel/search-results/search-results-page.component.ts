import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnDestroy,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import type { Map as LeafletMap, Marker } from 'leaflet';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faFilter,
  faList,
  faLocationDot,
  faMap,
  faSearch,
} from '@fortawesome/free-solid-svg-icons';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';
import { HotelCardComponent } from '../home/components/hotel-card/hotel-card';
import { AuthService } from '../../../core/services/auth.service';
import { FavoritesService } from '../../../core/services/favorites.service';
import { HotelService } from '../../../core/services/hotel.service';
import { Hotel } from '../home/models/hotel.model';

@Component({
  selector: 'app-search-results-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FontAwesomeModule,
    NavbarComponent,
    HotelCardComponent,
  ],
  providers: [HotelService],
  templateUrl: './search-results-page.component.html',
  styleUrls: ['./search-results-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchResultsPageComponent implements AfterViewInit, OnDestroy {
  private readonly hotelService = inject(HotelService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly authService = inject(AuthService);
  private readonly favoritesService = inject(FavoritesService);
  private leaflet?: typeof import('leaflet');
  private map?: LeafletMap;
  private readonly markers = new Map<string, Marker>();

  readonly faFilter = faFilter;
  readonly faList = faList;
  readonly faLocationDot = faLocationDot;
  readonly faMap = faMap;
  readonly faSearch = faSearch;
  readonly hotels = signal<Hotel[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly activeHotelId = signal<string | null>(null);
  readonly favoriteHotelIds = this.favoritesService.favoriteIds;
  readonly mobileMapVisible = signal(false);
  readonly filtersForm = this.formBuilder.nonNullable.group({
    city: [''],
    checkIn: [''],
    checkOut: [''],
    guests: [''],
    minPrice: [''],
    maxPrice: [''],
  });

  constructor() {
    this.favoritesService
      .load()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });

    this.filtersForm.valueChanges
      .pipe(
        debounceTime(500),
        distinctUntilChanged(
          (previous, current) => JSON.stringify(previous) === JSON.stringify(current),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.updateFilterQueryParams(true));

    this.route.queryParams
      .pipe(
        tap((params) => {
          this.loading.set(true);
          this.error.set(null);
          this.filtersForm.patchValue(
            {
              city: params['city'] ?? params['location'] ?? '',
              checkIn: params['checkIn'] ?? '',
              checkOut: params['checkOut'] ?? '',
              guests: params['guests'] ?? '',
              minPrice: params['minPrice'] ?? '',
              maxPrice: params['maxPrice'] ?? params['price'] ?? '',
            },
            { emitEvent: false },
          );
        }),
        switchMap((params) =>
          this.hotelService.getHotels(params).pipe(
            catchError(() => {
              this.error.set('Não foi possível carregar os hotéis. Tente novamente.');
              return of([]);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((hotels) => {
        this.hotels.set(hotels);
        this.loading.set(false);
        if (!this.activeHotelId() || !hotels.some((hotel) => hotel.id === this.activeHotelId())) {
          this.activeHotelId.set(hotels[0]?.id ?? null);
        }
        this.renderMarkers();
      });
  }

  async ngAfterViewInit(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) return;
    const leafletModule = await import('leaflet');
    this.leaflet =
      (leafletModule as unknown as { default?: typeof leafletModule }).default ?? leafletModule;
    this.map = this.leaflet
      .map('hotel-results-map', { zoomControl: true })
      .setView([-14.2, -51.9], 4);
    this.leaflet
      .tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      })
      .addTo(this.map);
    this.renderMarkers();
  }

  applyFilters(): void {
    this.updateFilterQueryParams(false);
  }

  ngOnDestroy(): void {
    this.map?.remove();
    this.map = undefined;
    this.markers.clear();
  }

  private updateFilterQueryParams(replaceUrl: boolean): void {
    const values = this.filtersForm.getRawValue();
    const hasCompletePeriod = Boolean(values.checkIn && values.checkOut);
    const queryParams: Record<string, string | null> = {
      city: values.city.trim() || null,
      checkIn: hasCompletePeriod ? values.checkIn : null,
      checkOut: hasCompletePeriod ? values.checkOut : null,
      guests: values.guests === '' ? null : String(values.guests),
      minPrice: values.minPrice === '' ? null : String(values.minPrice),
      maxPrice: values.maxPrice === '' ? null : String(values.maxPrice),
      price: null,
    };
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }

  focusHotel(hotel: Hotel, scroll = false): void {
    this.activeHotelId.set(hotel.id);
    for (const [id, marker] of this.markers) {
      marker.getElement()?.classList.toggle('hotel-price-marker--active', id === hotel.id);
    }
    const marker = this.markers.get(hotel.id);
    if (marker && this.map) this.map.panTo(marker.getLatLng());
    if (scroll && isPlatformBrowser(this.platformId)) {
      document
        .getElementById(`hotel-result-${hotel.id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  openHotel(hotel: Hotel): void {
    void this.router.navigate(['/hotel', hotel.id], {
      queryParams: this.route.snapshot.queryParams,
    });
  }

  toggleFavorite(hotel: Hotel): void {
    if (!this.authService.hasValidAccessToken()) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    this.favoritesService.toggle(hotel.id).subscribe({ error: () => undefined });
  }

  isFavorite(hotel: Hotel): boolean {
    return this.favoritesService.isFavorite(hotel.id);
  }

  toggleMobileMap(): void {
    this.mobileMapVisible.update((visible) => !visible);
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => this.map?.invalidateSize(), 0);
    }
  }

  private renderMarkers(): void {
    if (!this.map || !this.leaflet) return;
    for (const marker of this.markers.values()) marker.remove();
    this.markers.clear();

    const bounds: [number, number][] = [];
    for (const hotel of this.hotels()) {
      if (!Number.isFinite(hotel.latitude) || !Number.isFinite(hotel.longitude)) continue;
      const position: [number, number] = [hotel.latitude, hotel.longitude];
      bounds.push(position);
      const icon = this.leaflet.divIcon({
        className: 'hotel-price-marker',
        html: `<span>R$ ${Math.round(hotel.price)}</span>`,
        iconSize: [74, 34],
        iconAnchor: [37, 17],
      });
      const marker = this.leaflet
        .marker(position, { icon, keyboard: true, title: hotel.title })
        .addTo(this.map)
        .on('click', () => this.focusHotel(hotel, true));
      this.markers.set(hotel.id, marker);
    }

    if (bounds.length === 1) this.map.setView(bounds[0], 13);
    else if (bounds.length > 1) this.map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
    else this.map.setView([-14.2, -51.9], 4);
    const selected = this.hotels().find((hotel) => hotel.id === this.activeHotelId());
    if (selected) this.focusHotel(selected);
  }
}
