import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faCircleExclamation,
  faClock,
  faHotel,
  faLocationDot,
  faPlus,
  faRotateRight,
} from '@fortawesome/free-solid-svg-icons';
import { finalize } from 'rxjs';
import { HotelApplication, HotelService } from '../../../core/services/hotel.service';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';

@Component({
  selector: 'app-my-applications-page',
  standalone: true,
  imports: [CommonModule, RouterLink, FontAwesomeModule, NavbarComponent],
  providers: [HotelService],
  templateUrl: './my-applications-page.component.html',
  styleUrls: ['./my-applications-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyApplicationsPageComponent implements OnInit {
  private readonly service = inject(HotelService);
  readonly applications = signal<HotelApplication[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly faCircleExclamation = faCircleExclamation;
  readonly faClock = faClock;
  readonly faHotel = faHotel;
  readonly faLocationDot = faLocationDot;
  readonly faPlus = faPlus;
  readonly faRotateRight = faRotateRight;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service
      .getMyHotelApplications()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (items) => this.applications.set(items),
        error: () => this.error.set('Não foi possível carregar suas solicitações.'),
      });
  }

  label(status: HotelApplication['status']): string {
    return { pending: 'Em análise', approved: 'Aprovado', rejected: 'Não aprovado' }[status];
  }
}
