import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-global-notification',
  standalone: true,
  template: `
    @if (notificationService.notification(); as notification) {
      <div
        class="notification"
        [class.notification--success]="notification.type === 'success'"
        role="alert"
        aria-live="assertive"
      >
        <span>{{ notification.message }}</span>
        <button type="button" aria-label="Fechar aviso" (click)="notificationService.dismiss()">×</button>
      </div>
    }
  `,
  styles: `
    .notification { position: fixed; z-index: 3000; top: 1rem; left: 50%; display: flex;
      width: min(34rem, calc(100% - 2rem)); min-height: 3rem; align-items: center;
      justify-content: space-between; gap: 1rem; padding: .75rem 1rem; border-radius: .75rem;
      color: #fff; background: var(--color-danger); box-shadow: var(--shadow-floating); transform: translateX(-50%); }
    .notification--success { background: var(--color-success); }
    button { border: 0; color: inherit; background: transparent; font-size: 1.5rem; cursor: pointer; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GlobalNotificationComponent {
  readonly notificationService = inject(NotificationService);
}
