import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faArrowLeft,
  faCircleCheck,
  faCircleExclamation,
  faSpinner,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import { finalize } from 'rxjs';
import { HotelService } from '../../../core/services/hotel.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { FooterComponent } from '../../../layout/footer/footer.component';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';
import { Hotel } from '../../hotel/home/models/hotel.model';
import { ReservationHistoryItem } from '../../reservation-history/models/reservation-history.model';

@Component({
  selector: 'app-cancellation-page',
  standalone: true,
  imports: [FormsModule, RouterLink, FontAwesomeModule, NavbarComponent, FooterComponent],
  providers: [HotelService],
  templateUrl: './cancellation-page.component.html',
  styleUrl: './cancellation-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CancellationPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly reservationService = inject(ReservationService);
  private readonly hotelService = inject(HotelService);

  readonly reservation = signal<ReservationHistoryItem | null>(null);
  readonly hotel = signal<Hotel | null>(null);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal(false);
  reason = '';

  readonly faArrowLeft = faArrowLeft;
  readonly faCircleCheck = faCircleCheck;
  readonly faCircleExclamation = faCircleExclamation;
  readonly faSpinner = faSpinner;
  readonly faTriangleExclamation = faTriangleExclamation;

  readonly daysUntilCheckIn = computed(() => {
    const checkIn = this.reservation()?.checkIn;
    if (!checkIn) return 0;
    return Math.ceil((new Date(checkIn).getTime() - Date.now()) / 86_400_000);
  });
  readonly isFree = computed(() => this.daysUntilCheckIn() > 3);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading.set(false);
      this.error.set('Reserva não encontrada.');
      return;
    }
    this.reservationService
      .getHistory()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (items) => {
          const reservation = items.find((item) => item._id === id) ?? null;
          this.reservation.set(reservation);
          if (!reservation) {
            this.error.set('Reserva não encontrada no seu histórico.');
            return;
          }
          this.hotelService
            .findOne(reservation.hotelId)
            .subscribe({ next: (hotel) => this.hotel.set(hotel) });
        },
        error: (error) => this.error.set(this.reservationService.getHistoryErrorMessage(error)),
      });
  }

  confirmCancellation(): void {
    const reservation = this.reservation();
    if (
      !reservation ||
      reservation.status !== 'confirmed' ||
      !this.isFree() ||
      !this.reason ||
      this.submitting() ||
      this.success()
    )
      return;
    this.submitting.set(true);
    this.error.set(null);
    this.reservationService
      .cancelReservation(reservation._id)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (updated) => {
          this.reservation.set(updated);
          this.success.set(true);
        },
        error: (error) =>
          this.error.set(this.reservationService.getCancellationErrorMessage(error)),
      });
  }

  goToHistory(): void {
    void this.router.navigate(['/history'], {
      queryParams: this.success() ? { cancelled: this.reservation()?._id } : undefined,
    });
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  }
  formatDate(value: string): string {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(value));
  }
}
