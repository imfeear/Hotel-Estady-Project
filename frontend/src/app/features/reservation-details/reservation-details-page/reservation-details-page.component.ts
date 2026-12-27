import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faArrowLeft,
  faBed,
  faCalendarCheck,
  faCircleCheck,
  faCircleXmark,
  faClock,
  faLocationDot,
  faReceipt,
  faSpinner,
  faTriangleExclamation,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import { finalize, switchMap } from 'rxjs';
import { HotelService } from '../../../core/services/hotel.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { FooterComponent } from '../../../layout/footer/footer.component';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';
import { Hotel, Room } from '../../hotel/home/models/hotel.model';
import {
  ReservationHistoryItem,
  ReservationHistoryStatus,
} from '../../reservation-history/models/reservation-history.model';

@Component({
  selector: 'app-reservation-details-page',
  standalone: true,
  imports: [RouterLink, FontAwesomeModule, NavbarComponent, FooterComponent],
  providers: [HotelService],
  templateUrl: './reservation-details-page.component.html',
  styleUrl: './reservation-details-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationDetailsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly reservationService = inject(ReservationService);
  private readonly hotelService = inject(HotelService);
  private readonly cancellationToleranceMs = 3 * 24 * 60 * 60 * 1000;

  readonly reservation = signal<ReservationHistoryItem | null>(null);
  readonly hotel = signal<Hotel | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly selectedRooms = computed<Room[]>(() => {
    const reservation = this.reservation();
    const hotel = this.hotel();
    if (!reservation || !hotel?.rooms) return [];
    const selectedIds = new Set(reservation.roomIds);
    return hotel.rooms.filter((room) => selectedIds.has(room.id));
  });
  readonly nights = computed(() => {
    const item = this.reservation();
    return item
      ? Math.max(
          1,
          Math.round(
            (new Date(item.checkOut).getTime() - new Date(item.checkIn).getTime()) / 86_400_000,
          ),
        )
      : 0;
  });
  readonly totalGuests = computed(() => {
    const item = this.reservation();
    return item ? item.adultsCount + item.childrenUnder5Count : 0;
  });

  readonly faArrowLeft = faArrowLeft;
  readonly faBed = faBed;
  readonly faCalendarCheck = faCalendarCheck;
  readonly faCircleCheck = faCircleCheck;
  readonly faCircleXmark = faCircleXmark;
  readonly faClock = faClock;
  readonly faLocationDot = faLocationDot;
  readonly faReceipt = faReceipt;
  readonly faSpinner = faSpinner;
  readonly faTriangleExclamation = faTriangleExclamation;
  readonly faUsers = faUsers;

  ngOnInit(): void {
    const reservationId = this.route.snapshot.paramMap.get('id');
    if (!reservationId) {
      this.loading.set(false);
      this.error.set('Reserva não encontrada.');
      return;
    }
    this.reservationService
      .getHistory()
      .pipe(
        switchMap((items) => {
          const item = items.find((reservation) => reservation._id === reservationId);
          if (!item) throw new Error('RESERVATION_NOT_FOUND');
          this.reservation.set(item);
          return this.hotelService.findOne(item.hotelId);
        }),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (hotel) => this.hotel.set(hotel),
        error: (error: unknown) => {
          this.error.set(
            error instanceof Error && error.message === 'RESERVATION_NOT_FOUND'
              ? 'Esta reserva não foi encontrada no seu histórico.'
              : this.reservationService.getHistoryErrorMessage(error),
          );
        },
      });
  }

  canCancel(item: ReservationHistoryItem): boolean {
    return (
      item.status === 'confirmed' &&
      new Date(item.checkIn).getTime() - Date.now() > this.cancellationToleranceMs
    );
  }
  statusLabel(status: ReservationHistoryStatus): string {
    return {
      pending: 'Pendente',
      confirmed: 'Confirmada',
      cancelled: 'Cancelada',
      in_progress: 'Hospedagem em andamento',
      finished: 'Hospedagem concluída',
    }[status];
  }
  confirmationCode(id: string): string {
    return `JH-${id.slice(-8).toUpperCase()}`;
  }
  formatCurrency(value: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  }
  formatDate(value: string): string {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(value));
  }
  formatDateTime(value: string): string {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  }
}
