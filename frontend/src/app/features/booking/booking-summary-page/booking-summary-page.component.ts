import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faArrowLeft,
  faBed,
  faCalendarDays,
  faCircleCheck,
  faCircleExclamation,
  faShieldHalved,
  faSpinner,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import { ReservationService } from '../../../core/services/reservation.service';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';
import { FooterComponent } from '../../../layout/footer/footer.component';
import { BookingStore } from '../store/booking.store';

@Component({
  selector: 'app-booking-summary-page',
  standalone: true,
  imports: [CommonModule, FontAwesomeModule, NavbarComponent, FooterComponent],
  templateUrl: './booking-summary-page.component.html',
  styleUrls: ['./booking-summary-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingSummaryPageComponent {
  readonly bookingStore = inject(BookingStore);
  private readonly reservationService = inject(ReservationService);
  private readonly router = inject(Router);

  readonly faArrowLeft = faArrowLeft;
  faBed = faBed;
  faCalendarDays = faCalendarDays;
  readonly faCircleCheck = faCircleCheck;
  faCircleExclamation = faCircleExclamation;
  readonly faShieldHalved = faShieldHalved;
  faSpinner = faSpinner;
  faUsers = faUsers;

  readonly confirmationCode = computed(() => {
    const reservation = this.bookingStore.confirmedReservation();
    if (reservation?.confirmationCode) return reservation.confirmationCode;
    const id = reservation?._id;
    return id ? `JH-${id.slice(-8).toUpperCase()}` : '';
  });

  confirmReservation(): void {
    const hotel = this.bookingStore.hotel();
    if (!hotel || !this.bookingStore.canContinueToSummary() || this.bookingStore.isSubmitting())
      return;
    this.bookingStore.startSubmission();

    this.reservationService
      .confirm({
        hotelId: hotel.id,
        roomIds: this.bookingStore.selectedRooms().map((room) => room.id),
        checkIn: this.bookingStore.checkIn(),
        checkOut: this.bookingStore.checkOut(),
        adultsCount: this.bookingStore.adults(),
        childrenUnder5Count: this.bookingStore.childrenUnder5(),
      })
      .subscribe({
        next: (reservation) => {
          this.bookingStore.submissionSucceeded(reservation);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        error: (error: unknown) => {
          this.bookingStore.submissionFailed(this.reservationService.getErrorMessage(error));
        },
      });
  }

  goBackToHotel(): void {
    const hotelId = this.bookingStore.hotel()?.id;

    void this.router.navigate(hotelId ? ['/hotel', hotelId] : ['/home']);
  }

  startAnotherBooking(): void {
    this.bookingStore.clearBooking();
    void this.router.navigate(['/home']);
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  }

  formatDate(value: string): string {
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);

    if (!year || !month || !day) {
      return value;
    }

    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month - 1, day)));
  }
}
