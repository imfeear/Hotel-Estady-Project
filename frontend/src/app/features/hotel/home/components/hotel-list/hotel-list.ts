import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { Hotel } from '../../models/hotel.model';
import { HotelCardComponent } from '../hotel-card/hotel-card';

@Component({
  selector: 'app-hotel-list',
  standalone: true,
  imports: [CommonModule, HotelCardComponent],
  templateUrl: './hotel-list.html',
  styleUrls: ['./hotel-list.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HotelListComponent {
  @Input({ required: true }) hotels: Hotel[] = [];
  @Input() favoriteHotelIds: string[] = []; // <-- Alterado para string[]

  @Output() hotelSelected = new EventEmitter<Hotel>();
  @Output() favoriteToggled = new EventEmitter<Hotel>();

  isFavorite(hotelId: string): boolean {
    // <-- Alterado para string
    return this.favoriteHotelIds.includes(hotelId);
  }

  onHotelSelected(hotel: Hotel): void {
    this.hotelSelected.emit(hotel);
  }

  onFavoriteToggled(hotel: Hotel): void {
    this.favoriteToggled.emit(hotel);
  }

  trackByHotelId(_index: number, hotel: Hotel): string {
    // <-- Alterado para string
    return hotel.id;
  }
}
