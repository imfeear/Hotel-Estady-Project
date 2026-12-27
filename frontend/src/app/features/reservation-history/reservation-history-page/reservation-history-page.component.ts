import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faBed,
  faCalendarDays,
  faCircleCheck,
  faCircleXmark,
  faSpinner,
  faTriangleExclamation,
  faUsers,
  faClock,
} from '@fortawesome/free-solid-svg-icons';
import { finalize } from 'rxjs';
import { Router, RouterLink } from '@angular/router';
import { ReservationService } from '../../../core/services/reservation.service';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';
import { FooterComponent } from '../../../layout/footer/footer.component';
import {
  ReservationHistoryItem,
  ReservationHistoryStatus,
} from '../models/reservation-history.model';

@Component({
  selector: 'app-reservation-history-page',
  standalone: true,
  imports: [CommonModule, FontAwesomeModule, RouterLink, NavbarComponent, FooterComponent],
  templateUrl: './reservation-history-page.component.html',
  styleUrls: ['./reservation-history-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationHistoryPageComponent implements OnInit {
  private readonly reservationService = inject(ReservationService);
  private readonly router = inject(Router);
  private readonly cancellationToleranceMs = 3 * 24 * 60 * 60 * 1000;

  readonly reservations = signal<ReservationHistoryItem[]>([]);
  readonly isLoading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly faBed = faBed;
  readonly faCalendarDays = faCalendarDays;
  readonly faCircleCheck = faCircleCheck;
  readonly faCircleXmark = faCircleXmark;
  readonly faSpinner = faSpinner;
  readonly faTriangleExclamation = faTriangleExclamation;
  readonly faUsers = faUsers;
  readonly faClock = faClock;

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.actionError.set(null);
    this.successMessage.set(null);

    this.reservationService
      .getHistory()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (reservations) => this.reservations.set(reservations),
        error: (error: unknown) =>
          this.loadError.set(this.reservationService.getHistoryErrorMessage(error)),
      });
  }

  requestCancellation(reservation: ReservationHistoryItem): void {
    this.actionError.set(null);
    this.successMessage.set(null);
    if (!this.canCancel(reservation)) {
      this.actionError.set(
        'O cancelamento só é permitido quando faltam mais de 3 dias para a entrada.',
      );
      return;
    }
    void this.router.navigate(['/history', reservation._id, 'cancel']);
  }

  canCancel(reservation: ReservationHistoryItem): boolean {
    if (reservation.status !== 'confirmed') return false;
    const checkInTime = new Date(reservation.checkIn).getTime();
    if (!Number.isFinite(checkInTime)) return false;
    return checkInTime - Date.now() > this.cancellationToleranceMs;
  }

  cancellationPolicyMessage(reservation: ReservationHistoryItem): string {
    if (reservation.status === 'cancelled') return 'Esta reserva já foi cancelada.';
    if (reservation.status === 'in_progress')
      return 'Entrada realizada. Cancelamento indisponível.';
    if (reservation.status === 'finished') return 'Esta hospedagem já foi concluída.';
    if (this.canCancel(reservation))
      return 'Cancelamento disponível: faltam mais de 3 dias para a entrada.';
    return 'Cancelamento indisponível: faltam 3 dias ou menos para a entrada.';
  }

  statusLabel(reservation: ReservationHistoryItem): string {
    const labels: Record<ReservationHistoryStatus, string> = {
      confirmed: 'Confirmada',
      cancelled: 'Cancelada',
      pending: 'Pendente',
      in_progress: 'Iniciada',
      finished: 'Terminada',
    };
    return labels[reservation.status];
  }

  confirmationCode(reservationId: string): string {
    return `JH-${reservationId.slice(-8).toUpperCase()}`;
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  }

  formatDate(value: string): string {
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);
    if (!year || !month || !day) return value;
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month - 1, day)));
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
