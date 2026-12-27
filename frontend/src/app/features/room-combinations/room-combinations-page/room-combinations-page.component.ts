import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faBed,
  faCircleInfo,
  faLightbulb,
  faStar,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import { finalize } from 'rxjs';
import { HotelService } from '../../../core/services/hotel.service';
import { FooterComponent } from '../../../layout/footer/footer.component';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';
import { BookingStore } from '../../booking/store/booking.store';
import { Hotel, Room } from '../../hotel/home/models/hotel.model';

interface RoomCombination {
  label: string;
  badge?: 'popular' | 'economy';
  rooms: Room[];
  capacity: number;
  nightlyPrice: number;
}

@Component({
  selector: 'app-room-combinations-page',
  standalone: true,
  imports: [FontAwesomeModule, NavbarComponent, FooterComponent],
  providers: [HotelService],
  templateUrl: './room-combinations-page.component.html',
  styleUrl: './room-combinations-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomCombinationsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly hotelService = inject(HotelService);
  readonly bookingStore = inject(BookingStore);

  readonly hotel = signal<Hotel | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly guests = computed(
    () =>
      Number(this.route.snapshot.queryParamMap.get('guests')) ||
      Math.max(2, this.bookingStore.adults() + this.bookingStore.childrenUnder5()),
  );
  readonly nights = computed(() => Math.max(1, this.bookingStore.nightsCount() || 5));
  readonly combinations = computed(() =>
    this.buildCombinations(this.hotel()?.rooms ?? [], this.guests()),
  );

  readonly faBed = faBed;
  readonly faCircleInfo = faCircleInfo;
  readonly faLightbulb = faLightbulb;
  readonly faStar = faStar;
  readonly faUsers = faUsers;

  ngOnInit(): void {
    const hotelId =
      this.route.snapshot.queryParamMap.get('hotelId') ?? this.bookingStore.hotel()?.id;
    if (!hotelId) {
      this.loading.set(false);
      this.error.set('Escolha uma hospedagem antes de comparar combinações de quartos.');
      return;
    }
    this.hotelService
      .findOne(hotelId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (hotel) => {
          this.hotel.set(hotel);
          this.bookingStore.initializeBooking({
            id: hotel.id,
            name: hotel.title,
            location: hotel.location,
            imageUrl: hotel.imageUrl,
            cancellationPolicy:
              hotel.cancellationPolicy ?? 'Cancelamento gratuito até 72 horas antes do check-in.',
            promotions: [...(hotel.promotions ?? [])],
          });
        },
        error: () =>
          this.error.set('Não foi possível calcular as combinações para esta hospedagem.'),
      });
  }

  selectCombination(option: RoomCombination): void {
    this.bookingStore.setSelectedRooms(option.rooms);
    const hotelId = this.hotel()?.id;
    void this.router.navigate(hotelId ? ['/hotel', hotelId] : ['/home'], {
      queryParams: { guests: this.guests() },
    });
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  }

  private buildCombinations(rooms: Room[], guests: number): RoomCombination[] {
    const available = rooms.length ? rooms : this.fallbackRooms();
    const candidates: Room[][] = [];
    for (const room of available) {
      if (this.capacity(room) >= guests) candidates.push([room]);
    }
    for (let first = 0; first < available.length; first += 1) {
      for (let second = first + 1; second < available.length; second += 1) {
        const pair = [available[first], available[second]];
        if (pair.reduce((sum, room) => sum + this.capacity(room), 0) >= guests)
          candidates.push(pair);
      }
    }
    if (!candidates.length) candidates.push(available.slice(0, Math.min(3, available.length)));
    const unique = candidates
      .filter(
        (candidate, index, all) =>
          all.findIndex(
            (other) =>
              other
                .map((room) => room.id)
                .sort()
                .join('|') ===
              candidate
                .map((room) => room.id)
                .sort()
                .join('|'),
          ) === index,
      )
      .map((candidate) => ({
        rooms: candidate,
        capacity: candidate.reduce((sum, room) => sum + this.capacity(room), 0),
        nightlyPrice: candidate.reduce((sum, room) => sum + room.price, 0),
      }))
      .sort((a, b) => a.nightlyPrice - b.nightlyPrice)
      .slice(0, 3);

    return unique.map((option, index) => ({
      ...option,
      label:
        option.rooms.length === 1
          ? option.rooms[0].name
          : option.rooms.map((room) => room.name).join(' + '),
      badge: index === 0 ? 'economy' : index === 1 ? 'popular' : undefined,
    }));
  }

  private capacity(room: Room): number {
    return room.adultsCapacity + room.childrenCapacity;
  }

  private fallbackRooms(): Room[] {
    return [
      {
        id: 'suite-ocean',
        type: 'suite',
        name: 'Suíte Ocean View',
        description: 'Cama king e varanda com vista para o mar.',
        adultsCapacity: 2,
        childrenCapacity: 1,
        price: 290,
      },
      {
        id: 'garden',
        type: 'standard',
        name: 'Quarto Garden',
        description: 'Espaço tranquilo próximo aos jardins.',
        adultsCapacity: 2,
        childrenCapacity: 0,
        price: 175,
      },
      {
        id: 'master',
        type: 'family',
        name: 'Suíte Master',
        description: 'Suíte ampla com sofá-cama e sala privativa.',
        adultsCapacity: 3,
        childrenCapacity: 2,
        price: 520,
      },
    ];
  }
}
