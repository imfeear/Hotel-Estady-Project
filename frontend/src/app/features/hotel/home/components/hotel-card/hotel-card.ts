import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faHeart, faStar } from '@fortawesome/free-solid-svg-icons';
import { Hotel } from '../../models/hotel.model';
import { PromotionBadgeComponent } from '../promotion-badge/promotion-badge.component';

@Component({
  selector: 'app-hotel-card',
  standalone: true,
  imports: [CommonModule, FontAwesomeModule, PromotionBadgeComponent],
  templateUrl: './hotel-card.html',
  styleUrls: ['./hotel-card.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HotelCardComponent {
  @Input({ required: true })
  hotel!: Hotel;

  @Input()
  isFavorite = false;

  @Output()
  hotelSelected = new EventEmitter<Hotel>();

  @Output()
  favoriteToggled = new EventEmitter<Hotel>();

  readonly faStar = faStar;
  readonly faHeart = faHeart;

  onCardClick(): void {
    this.hotelSelected.emit(this.hotel);
  }

  onFavoriteClick(event: MouseEvent): void {
    event.stopPropagation();
    this.favoriteToggled.emit(this.hotel);
  }
}
