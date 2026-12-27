import { Injectable, signal } from '@angular/core';

export interface AppNotification {
  type: 'error' | 'success';
  message: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly notificationState = signal<AppNotification | null>(null);
  private dismissTimer: ReturnType<typeof setTimeout> | null = null;
  readonly notification = this.notificationState.asReadonly();

  showError(message: string): void {
    this.show({ type: 'error', message });
  }

  showSuccess(message: string): void {
    this.show({ type: 'success', message });
  }

  dismiss(): void {
    if (this.dismissTimer) clearTimeout(this.dismissTimer);
    this.dismissTimer = null;
    this.notificationState.set(null);
  }

  private show(notification: AppNotification): void {
    this.dismiss();
    this.notificationState.set(notification);
    this.dismissTimer = setTimeout(() => this.dismiss(), 6000);
  }
}
