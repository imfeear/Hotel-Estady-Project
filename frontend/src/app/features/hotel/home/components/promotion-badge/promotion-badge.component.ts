import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Promotion } from '../../models/hotel.model';

@Component({
  selector: 'app-promotion-badge',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './promotion-badge.component.html',
  styleUrls: ['./promotion-badge.component.scss'],
})
export class PromotionBadgeComponent {
  @Input() promotion!: Promotion;
}
