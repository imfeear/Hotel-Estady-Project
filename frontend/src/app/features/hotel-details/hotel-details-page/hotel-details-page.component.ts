import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faBan,
  faCalendarXmark,
  faCar,
  faChild,
  faHeart,
  faLocationDot,
  faMedal,
  faShare,
  faSnowflake,
  faStar,
  faUser,
  faWater,
  faWifi,
} from '@fortawesome/free-solid-svg-icons';

import { NavbarComponent } from '../../../layout/navbar/navbar.component';
import { FooterComponent } from '../../../layout/footer/footer.component';
import {
  BookingWidgetComponent,
  ReservationRequest,
} from '../components/booking-widget/booking-widget.component';
import { AuthService } from '../../../core/services/auth.service';
import { FavoritesService } from '../../../core/services/favorites.service';
import { HotelService } from '../../../core/services/hotel.service';
import { Hotel, Room } from '../../hotel/home/models/hotel.model';
import { BookingFilters } from '../../booking/models/booking-state.model';
import { BookingStore } from '../../booking/store/booking.store';

@Component({
  selector: 'app-hotel-details-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    NavbarComponent,
    BookingWidgetComponent,
    FontAwesomeModule,
    FooterComponent,
  ],
  providers: [HotelService],
  templateUrl: './hotel-details-page.component.html',
  styleUrls: ['./hotel-details-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HotelDetailsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);

  private readonly destroyRef = inject(DestroyRef);

  private readonly hotelService = inject(HotelService);

  private readonly router = inject(Router);

  private readonly authService = inject(AuthService);

  private readonly favoritesService = inject(FavoritesService);

  readonly bookingStore = inject(BookingStore);

  hotel$!: Observable<Hotel | undefined>;

  readonly error$ = new BehaviorSubject<string | null>(null);

  readonly bookingFilters = computed<BookingFilters>(() => ({
    checkIn: this.bookingStore.checkIn(),
    checkOut: this.bookingStore.checkOut(),
    adults: this.bookingStore.adults(),
    childrenUnder5: this.bookingStore.childrenUnder5(),
  }));

  readonly guestsFilter = signal<number>(0);

  readonly faShare = faShare;
  readonly faHeart = faHeart;
  readonly faStar = faStar;
  readonly faMedal = faMedal;
  readonly faLocationDot = faLocationDot;
  readonly faCalendarXmark = faCalendarXmark;
  readonly faWifi = faWifi;
  readonly faCar = faCar;
  readonly faSnowflake = faSnowflake;
  readonly faWater = faWater;
  readonly faUser = faUser;
  readonly faChild = faChild;
  readonly faBan = faBan;

  ngOnInit(): void {
    this.favoritesService.load().subscribe({ error: () => undefined });

    this.hotel$ = this.route.paramMap.pipe(
      switchMap((params) => {
        const id = params.get('id');

        if (!id) {
          return of(undefined);
        }

        return this.hotelService.findOne(id).pipe(
          tap((hotel) => {
            this.bookingStore.initializeBooking({
              id: hotel.id,
              name: hotel.title,
              location: hotel.location,
              imageUrl: hotel.imageUrl,
              cancellationPolicy:
                hotel.cancellationPolicy ??
                'Cancelamento gratuito nas primeiras 48 horas. Após esse período, consulte as condições da hospedagem.',
              promotions: [...(hotel.promotions ?? [])],
            });
          }),
        );
      }),
      catchError(() => {
        this.error$.next('Não foi possível carregar os detalhes deste hotel.');

        return of(undefined);
      }),
    );

    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const guests = Number(params['guests']);
      if (guests && Number(params['guests'])) {
        this.guestsFilter.set(guests);
      }
    });
  }

  isRoomRecommended(room: Room): boolean {
    const requiredGuests = this.guestsFilter();
    if (requiredGuests === 0) return false;

    const capacity = room.adultsCapacity + room.childrenCapacity;
    return capacity >= requiredGuests;
  }

  toggleRoomSelection(room: Room): void {
    this.bookingStore.toggleRoom(room);
  }

  isRoomSelected(room: Room): boolean {
    return this.bookingStore.selectedRooms().some((selectedRoom) => selectedRoom.id === room.id);
  }

  handleFiltersChange(filters: BookingFilters): void {
    this.bookingStore.updateBookingFilters(filters);
  }

  isRoomSuggested(room: Room): boolean {
    const adultsMatch = room.adultsCapacity >= this.bookingStore.adults();

    const childrenMatch = room.childrenCapacity >= this.bookingStore.childrenUnder5();

    return adultsMatch && childrenMatch;
  }

  handleReservation(request: ReservationRequest): void {
    this.bookingStore.updateBookingFilters(request);
    this.bookingStore.setSelectedRooms(request.rooms);

    void this.router.navigate(['/booking/summary']);
  }

  isFavorite(hotel: Hotel): boolean {
    return this.favoritesService.isFavorite(hotel.id);
  }

  toggleFavorite(hotel: Hotel): void {
    if (!this.authService.hasValidAccessToken()) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    this.favoritesService.toggle(hotel.id).subscribe({ error: () => undefined });
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  }

  openCombinations(hotel: Hotel): void {
    void this.router.navigate(['/combinations'], {
      queryParams: {
        hotelId: hotel.id,
        guests:
          this.guestsFilter() || this.bookingStore.adults() + this.bookingStore.childrenUnder5(),
      },
    });
  }
}
