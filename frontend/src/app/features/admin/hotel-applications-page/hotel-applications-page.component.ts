import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faCheck,
  faClock,
  faHotel,
  faLocationDot,
  faRotateRight,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { finalize } from 'rxjs';
import { HotelApplication, HotelService } from '../../../core/services/hotel.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';

type Filter = 'all' | HotelApplication['status'];

@Component({
  selector: 'app-hotel-applications-admin-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    RouterLinkActive,
    FontAwesomeModule,
    NavbarComponent,
  ],
  providers: [HotelService],
  templateUrl: './hotel-applications-page.component.html',
  styleUrls: ['./hotel-applications-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HotelApplicationsAdminPageComponent implements OnInit {
  private readonly service = inject(HotelService);
  private readonly notifications = inject(NotificationService);
  readonly applications = signal<HotelApplication[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly filter = signal<Filter>('pending');
  readonly processingId = signal<string | null>(null);
  readonly rejectingId = signal<string | null>(null);
  readonly reason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(500)],
  });
  readonly filtered = computed(() =>
    this.filter() === 'all'
      ? this.applications()
      : this.applications().filter((item) => item.status === this.filter()),
  );
  readonly pendingCount = computed(
    () => this.applications().filter((item) => item.status === 'pending').length,
  );
  readonly faCheck = faCheck;
  readonly faClock = faClock;
  readonly faHotel = faHotel;
  readonly faLocationDot = faLocationDot;
  readonly faRotateRight = faRotateRight;
  readonly faXmark = faXmark;

  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service
      .getHotelApplications()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (items) => this.applications.set(items),
        error: () => this.error.set('Não foi possível carregar as solicitações.'),
      });
  }
  setFilter(filter: Filter): void {
    this.filter.set(filter);
    this.cancelRejection();
  }
  approve(item: HotelApplication): void {
    this.processingId.set(item.id);
    this.service
      .approveHotelApplication(item.id)
      .pipe(finalize(() => this.processingId.set(null)))
      .subscribe({
        next: (updated) => {
          this.replace(updated);
          this.notifications.showSuccess(item.hotel.name + ' foi publicado.');
        },
        error: () => this.error.set('Não foi possível aprovar esta solicitação.'),
      });
  }
  startRejection(id: string): void {
    this.rejectingId.set(id);
    this.reason.reset('');
  }
  cancelRejection(): void {
    this.rejectingId.set(null);
    this.reason.reset('');
  }
  reject(item: HotelApplication): void {
    if (this.reason.invalid) {
      this.reason.markAsTouched();
      return;
    }
    this.processingId.set(item.id);
    this.service
      .rejectHotelApplication(item.id, this.reason.value)
      .pipe(finalize(() => this.processingId.set(null)))
      .subscribe({
        next: (updated) => {
          this.replace(updated);
          this.cancelRejection();
          this.notifications.showSuccess('Solicitação rejeitada.');
        },
        error: () => this.error.set('Não foi possível rejeitar esta solicitação.'),
      });
  }
  label(status: HotelApplication['status']): string {
    return { pending: 'Pendente', approved: 'Aprovado', rejected: 'Rejeitado' }[status];
  }
  private replace(updated: HotelApplication): void {
    this.applications.update((items) =>
      items.map((item) => (item.id === updated.id ? updated : item)),
    );
  }
}
