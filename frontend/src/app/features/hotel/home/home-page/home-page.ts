import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Observable, map, shareReplay } from 'rxjs';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  IconDefinition,
  faArrowRight,
  faBriefcase,
  faBuilding,
  faLocationDot,
  faMountainSun,
  faPalette,
  faSearch,
  faUmbrellaBeach,
  faWaterLadder,
} from '@fortawesome/free-solid-svg-icons';
import { NavbarComponent } from '../../../../layout/navbar/navbar.component';
import { FooterComponent } from '../../../../layout/footer/footer.component';
import { HotelListComponent } from '../components/hotel-list/hotel-list';
import { AuthService } from '../../../../core/services/auth.service';
import { FavoritesService } from '../../../../core/services/favorites.service';
import { HotelService } from '../../../../core/services/hotel.service';
import { Hotel } from '../models/hotel.model';

interface Destination {
  city: string;
  country: string;
  imageUrl: string;
  hotelCount: number;
  startingPrice: number;
}

interface HotelCategory {
  value: string;
  label: string;
  description: string;
  icon: IconDefinition;
}

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FontAwesomeModule,
    NavbarComponent,
    FooterComponent,
    HotelListComponent,
  ],
  providers: [HotelService],
  templateUrl: './home-page.html',
  styleUrls: ['./home-page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePageComponent {
  private readonly hotelService = inject(HotelService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly favoritesService = inject(FavoritesService);
  readonly faSearch = faSearch;
  readonly faLocationDot = faLocationDot;
  readonly faArrowRight = faArrowRight;
  readonly favoriteHotelIds = this.favoritesService.favoriteIds;

  constructor() {
    this.favoritesService.load().subscribe({ error: () => undefined });
  }

  readonly categories: HotelCategory[] = [
    { value: 'beach', label: 'Praia', description: 'Perto do mar', icon: faUmbrellaBeach },
    { value: 'pools', label: 'Piscinas', description: 'Para relaxar', icon: faWaterLadder },
    { value: 'nature', label: 'Natureza', description: 'Refúgios tranquilos', icon: faMountainSun },
    { value: 'city', label: 'Grandes cidades', description: 'No centro de tudo', icon: faBuilding },
    { value: 'design', label: 'Design', description: 'Arquitetura especial', icon: faPalette },
    {
      value: 'business',
      label: 'Negócios',
      description: 'Praticidade na viagem',
      icon: faBriefcase,
    },
  ];

  readonly searchForm = this.formBuilder.nonNullable.group({
    city: [''],
    checkIn: [''],
    checkOut: [''],
    guests: [1],
  });

  private readonly hotels$ = this.hotelService
    .getHotels()
    .pipe(shareReplay({ bufferSize: 1, refCount: true }));

  readonly destinations$: Observable<Destination[]> = this.hotels$.pipe(
    map((hotels) => this.groupDestinations(hotels)),
  );

  readonly featuredHotels$: Observable<Hotel[]> = this.hotels$.pipe(
    map((hotels) => [...hotels].sort((a, b) => b.rating - a.rating).slice(0, 6)),
  );

  search(): void {
    const value = this.searchForm.getRawValue();
    const queryParams = Object.fromEntries(
      Object.entries(value).filter(([, item]) => item !== '' && item !== null),
    );
    void this.router.navigate(['/search'], { queryParams });
  }

  openDestination(destination: Destination): void {
    void this.router.navigate(['/search'], { queryParams: { city: destination.city } });
  }

  openCategory(category: HotelCategory): void {
    void this.router.navigate(['/search'], { queryParams: { category: category.value } });
  }

  openAllHotels(): void {
    void this.router.navigate(['/search']);
  }

  onHotelSelected(hotel: Hotel): void {
    void this.router.navigate(['/hotel', hotel.id]);
  }

  onFavoriteToggled(hotel: Hotel): void {
    if (!this.authService.hasValidAccessToken()) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    this.favoritesService.toggle(hotel.id).subscribe({ error: () => undefined });
  }

  private groupDestinations(hotels: Hotel[]): Destination[] {
    const groups = new Map<string, Destination>();
    for (const hotel of hotels) {
      const key = `${hotel.city}|${hotel.country}`;
      const destination = groups.get(key);
      if (destination) {
        destination.hotelCount += 1;
        destination.startingPrice = Math.min(destination.startingPrice, hotel.price);
      } else {
        groups.set(key, {
          city: hotel.city,
          country: hotel.country,
          imageUrl: hotel.imageUrl,
          hotelCount: 1,
          startingPrice: hotel.price,
        });
      }
    }
    return [...groups.values()].sort((a, b) => a.city.localeCompare(b.city, 'pt-BR'));
  }
}
