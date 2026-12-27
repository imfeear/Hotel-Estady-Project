import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faBell, faCheck, faCircleUser, faCreditCard, faLock, faShieldHalved, faSpinner, faTrash, faUser } from '@fortawesome/free-solid-svg-icons';
import { Account, AccountService, PaymentMethod } from '../../../core/services/account.service';
import { AuthService } from '../../../core/services/auth.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { ReservationHistoryItem } from '../../reservation-history/models/reservation-history.model';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';
import { FooterComponent } from '../../../layout/footer/footer.component';

type AccountMode = 'profile' | 'security' | 'payments' | 'notifications';
type DialogMode = 'password' | 'card' | 'payout' | 'deactivate' | null;

@Component({
  selector: 'app-account-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FontAwesomeModule, NavbarComponent, FooterComponent],
  templateUrl: './account-page.component.html',
  styleUrl: './account-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly accountService = inject(AccountService);
  private readonly authService = inject(AuthService);
  private readonly reservationService = inject(ReservationService);

  readonly mode = computed<AccountMode>(() => (this.route.snapshot.data['mode'] ?? 'profile') as AccountMode);
  readonly account = signal<Account | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly dialog = signal<DialogMode>(null);
  readonly reservations = signal<ReservationHistoryItem[]>([]);
  readonly twoFactorEnabled = signal(false);

  readonly faBell = faBell; readonly faCheck = faCheck; readonly faCircleUser = faCircleUser;
  readonly faCreditCard = faCreditCard; readonly faLock = faLock; readonly faShieldHalved = faShieldHalved;
  readonly faSpinner = faSpinner; readonly faTrash = faTrash; readonly faUser = faUser;

  displayName = ''; email = ''; phone = ''; address = ''; bio = '';
  notifications = { reservations: true, messages: true, offers: false };
  currentPassword = ''; newPassword = ''; confirmPassword = ''; deactivatePassword = '';
  card = { holderName: '', cardNumber: '', expiryMonth: new Date().getMonth() + 1, expiryYear: new Date().getFullYear(), securityCode: '' };
  payout: { bankName: string; accountType: 'corrente' | 'poupanca'; accountNumber: string } = { bankName: '', accountType: 'corrente', accountNumber: '' };

  ngOnInit(): void {
    this.accountService.getAccount().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (account) => {
        this.account.set(account);
        this.displayName = account.name;
        this.email = account.email;
        this.phone = account.phone ?? '';
        this.address = account.address ?? '';
        this.bio = account.bio ?? '';
        this.notifications = account.notifications ?? this.notifications;
        this.twoFactorEnabled.set(account.twoFactorEnabled ?? false);
      },
      error: (error) => this.error.set(this.accountService.getErrorMessage(error, 'Não foi possível carregar seu perfil.')),
    });
    if (this.mode() === 'payments') {
      this.reservationService.getHistory().subscribe({ next: (items) => this.reservations.set(items), error: () => undefined });
    }
  }

  saveProfile(formValid: boolean | null): void {
    if (!formValid) { this.error.set('Confira os campos obrigatórios e o e-mail informado.'); return; }
    this.runSave(this.accountService.updateProfile({ name: this.displayName.trim(), email: this.email.trim().toLowerCase(), phone: this.phone.trim(), address: this.address.trim(), bio: this.bio.trim() }), 'Perfil atualizado com sucesso.', (account) => this.account.set(account));
  }

  changePassword(formValid: boolean | null): void {
    if (!formValid || this.newPassword !== this.confirmPassword) { this.error.set(this.newPassword !== this.confirmPassword ? 'A confirmação da nova senha não confere.' : 'Preencha as senhas corretamente.'); return; }
    this.runSave(this.accountService.changePassword(this.currentPassword, this.newPassword), 'Senha atualizada com sucesso.', () => { this.closeDialog(); });
  }

  toggleTwoFactor(): void {
    const enabled = !this.twoFactorEnabled();
    this.runSave(this.accountService.updateSecurity(enabled), enabled ? 'Verificação em duas etapas ativada.' : 'Verificação em duas etapas desativada.', () => this.twoFactorEnabled.set(enabled));
  }

  saveNotifications(): void { this.runSave(this.accountService.updateNotifications(this.notifications), 'Preferências atualizadas com sucesso.'); }

  addCard(formValid: boolean | null): void {
    const digits = this.card.cardNumber.replace(/\D/g, '');
    if (!formValid || digits.length < 13) { this.error.set('Confira os dados do cartão.'); return; }
    this.runSave(this.accountService.addPaymentMethod({ ...this.card, cardNumber: digits }), 'Forma de pagamento adicionada.', (method) => {
      this.account.update((current) =>
        current
          ? { ...current, paymentMethods: [...(current.paymentMethods ?? []), method] }
          : current,
      );
      this.closeDialog();
    });
  }

  setDefault(method: PaymentMethod): void {
    this.runSave(this.accountService.setDefaultPaymentMethod(method.id), 'Cartão padrão atualizado.', (methods) => this.account.update((value) => value ? ({ ...value, paymentMethods: methods }) : value));
  }

  removeCard(method: PaymentMethod): void {
    if (typeof window !== 'undefined' && !window.confirm(`Remover o cartão final ${method.last4}?`)) return;
    this.runSave(this.accountService.removePaymentMethod(method.id), 'Forma de pagamento removida.', () => {
      this.account.update((value) => value ? ({ ...value, paymentMethods: (value.paymentMethods ?? []).filter((item) => item.id !== method.id).map((item: PaymentMethod, index: number) => ({ ...item, isDefault: item.isDefault || (method.isDefault && index === 0) })) }) : value);
    });
  }

  savePayout(formValid: boolean | null): void {
    if (!formValid) { this.error.set('Confira os dados bancários.'); return; }
    this.runSave(this.accountService.updatePayoutAccount(this.payout), 'Conta bancária atualizada.', (payoutAccount) => { this.account.update((value) => value ? ({ ...value, payoutAccount }) : value); this.closeDialog(); });
  }

  deactivate(formValid: boolean | null): void {
    if (!formValid) { this.error.set('Informe sua senha para confirmar.'); return; }
    this.runSave(this.accountService.deactivate(this.deactivatePassword), '', () => {
      this.authService.clearSession(); void this.router.navigate(['/login'], { queryParams: { deactivated: 'true' } });
    });
  }

  exportCsv(): void {
    const rows = this.reservations();
    if (!rows.length) { this.error.set('Não há transações para exportar.'); return; }
    const csv = ['Data,Código,Status,Valor', ...rows.map((item) => [this.formatDate(item.createdAt), item._id, item.status, item.finalCost.toFixed(2).replace('.', ',')].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'transacoes-jala.csv'; anchor.click(); URL.revokeObjectURL(url);
    this.showMessage('Arquivo CSV exportado.');
  }

  openDialog(mode: Exclude<DialogMode, null>): void { this.error.set(null); this.dialog.set(mode); }
  closeDialog(): void { this.dialog.set(null); this.currentPassword = ''; this.newPassword = ''; this.confirmPassword = ''; this.deactivatePassword = ''; }
  memberSince(): string { const value = this.account()?.createdAt; return value ? new Date(value).getFullYear().toString() : '—'; }
  formatDate(value: string): string { return new Intl.DateTimeFormat('pt-BR').format(new Date(value)); }
  formatCurrency(value: number): string { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value); }

  private runSave<T>(request: import('rxjs').Observable<T>, success: string, onSuccess?: (value: T) => void): void {
    if (this.saving()) return;
    this.error.set(null); this.saving.set(true);
    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (value) => { onSuccess?.(value); if (success) this.showMessage(success); },
      error: (error) => this.error.set(this.accountService.getErrorMessage(error)),
    });
  }

  private showMessage(value: string): void { this.message.set(value); globalThis.setTimeout(() => this.message.set(null), 2800); }
}
