import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface NotificationPreferences { reservations: boolean; messages: boolean; offers: boolean }
export interface PaymentMethod { id: string; brand: string; last4: string; expiryMonth: number; expiryYear: number; isDefault: boolean }
export interface PayoutAccount { bankName: string; accountType: string; last4: string }
export interface Account {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  bio?: string;
  createdAt?: string;
  notifications?: NotificationPreferences;
  paymentMethods?: PaymentMethod[];
  payoutAccount?: PayoutAccount | null;
  twoFactorEnabled?: boolean;
}
export interface ProfileUpdate { name: string; email: string; phone: string; address: string; bio: string }
export interface PaymentMethodInput { cardNumber: string; expiryMonth: number; expiryYear: number; securityCode: string; holderName: string }
export interface PayoutAccountInput { bankName: string; accountType: 'corrente' | 'poupanca'; accountNumber: string }

@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/account';

  getAccount(): Observable<Account> { return this.http.get<Account>(this.apiUrl); }
  getFavoriteHotelIds(): Observable<string[]> { return this.http.get<string[]>(`${this.apiUrl}/favorites`); }
  addFavorite(hotelId: string): Observable<string[]> { return this.http.put<string[]>(`${this.apiUrl}/favorites/${hotelId}`, {}); }
  removeFavorite(hotelId: string): Observable<string[]> { return this.http.delete<string[]>(`${this.apiUrl}/favorites/${hotelId}`); }
  updateProfile(data: ProfileUpdate): Observable<Account> { return this.http.patch<Account>(`${this.apiUrl}/profile`, data); }
  changePassword(currentPassword: string, newPassword: string): Observable<void> { return this.http.patch<void>(`${this.apiUrl}/password`, { currentPassword, newPassword }); }
  updateSecurity(twoFactorEnabled: boolean): Observable<{ twoFactorEnabled: boolean }> { return this.http.patch<{ twoFactorEnabled: boolean }>(`${this.apiUrl}/security`, { twoFactorEnabled }); }
  updateNotifications(data: NotificationPreferences): Observable<NotificationPreferences> { return this.http.patch<NotificationPreferences>(`${this.apiUrl}/notifications`, data); }
  addPaymentMethod(data: PaymentMethodInput): Observable<PaymentMethod> { return this.http.post<PaymentMethod>(`${this.apiUrl}/payment-methods`, data); }
  setDefaultPaymentMethod(id: string): Observable<PaymentMethod[]> { return this.http.patch<PaymentMethod[]>(`${this.apiUrl}/payment-methods/${id}/default`, {}); }
  removePaymentMethod(id: string): Observable<void> { return this.http.delete<void>(`${this.apiUrl}/payment-methods/${id}`); }
  updatePayoutAccount(data: PayoutAccountInput): Observable<PayoutAccount> { return this.http.patch<PayoutAccount>(`${this.apiUrl}/payout-account`, data); }
  deactivate(password: string): Observable<void> { return this.http.delete<void>(this.apiUrl, { body: { password } }); }

  getErrorMessage(error: unknown, fallback = 'Não foi possível salvar as alterações.'): string {
    if (!(error instanceof HttpErrorResponse)) return fallback;
    if (error.status === 0) return 'Não foi possível conectar ao servidor.';
    const raw = (error.error as { message?: string | string[] } | null)?.message;
    if (Array.isArray(raw)) return raw.join(' ');
    return typeof raw === 'string' && error.status < 500 ? raw : fallback;
  }
}
