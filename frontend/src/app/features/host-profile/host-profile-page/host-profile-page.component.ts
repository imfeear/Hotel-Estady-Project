import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faArrowLeft,
  faBed,
  faLocationDot,
  faMedal,
  faStar,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';

import { HotelService } from '../../../core/services/hotel.service';
import { FooterComponent } from '../../../layout/footer/footer.component';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';
import { Hotel } from '../../hotel/home/models/hotel.model';

@Component({
  selector: 'app-host-profile-page',
  standalone: true,
  imports: [CommonModule, RouterLink, FontAwesomeModule, NavbarComponent, FooterComponent],
  providers: [HotelService],
  templateUrl: './host-profile-page.component.html',
  styleUrl: './host-profile-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HostProfilePageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly hotelService = inject(HotelService);

  hotel$!: Observable<Hotel | undefined>;
  readonly error$ = new BehaviorSubject<string | null>(null);

  readonly faArrowLeft = faArrowLeft;
  readonly faBed = faBed;
  readonly faLocationDot = faLocationDot;
  readonly faMedal = faMedal;
  readonly faStar = faStar;
  readonly faUsers = faUsers;

  ngOnInit(): void {
    this.hotel$ = this.route.paramMap.pipe(
      switchMap((params) => {
        const hotelId = params.get('id');
        return hotelId ? this.hotelService.findOne(hotelId) : of(undefined);
      }),
      catchError(() => {
        this.error$.next('Não foi possível carregar o perfil deste anfitrião.');
        return of(undefined);
      }),
    );
  }

  initials(name: string): string {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  }

  roomsCount(hotel: Hotel): number {
    return hotel.rooms?.length ?? 0;
  }

  guestsCapacity(hotel: Hotel): number {
    return (hotel.rooms ?? []).reduce(
      (total, room) => total + room.adultsCapacity + room.childrenCapacity,
      0,
    );
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    }).format(value);
  }
}
