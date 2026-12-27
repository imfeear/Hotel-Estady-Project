import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BookingConfirmation } from '../../features/booking/models/booking-state.model';
import { ReservationHistoryItem } from '../../features/reservation-history/models/reservation-history.model';

export interface CreateReservationPayload {
  hotelId: string;
  roomIds: string[];
  checkIn: string;
  checkOut: string;
  adultsCount: number;
  childrenUnder5Count: number;
}

export interface ProcessReservationResult extends ReservationHistoryItem {
  isCheckedIn?: boolean;
  isCheckedOut?: boolean;
  actualCheckInAt?: string;
  actualCheckOutAt?: string;
}

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/reservations';

  confirm(payload: CreateReservationPayload): Observable<BookingConfirmation> {
    return this.http.post<BookingConfirmation>(this.apiUrl, payload);
  }

  processAdminCode(
    code: string,
    action: 'checkin' | 'checkout',
  ): Observable<ProcessReservationResult> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : '';
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http.patch<ProcessReservationResult>(`${this.apiUrl}/admin/process-code`, { code, action }, { headers });
  }

  getHistory(): Observable<ReservationHistoryItem[]> {
    return this.http.get<ReservationHistoryItem[]>(`${this.apiUrl}/history`);
  }

  cancelReservation(reservationId: string): Observable<ReservationHistoryItem> {
    return this.http.patch<ReservationHistoryItem>(`${this.apiUrl}/${reservationId}/cancel`, {});
  }

  getHistoryErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) return 'Não foi possível carregar o histórico de reservas.';
    if (error.status === 0) return 'Não foi possível conectar ao servidor. Verifique se a API está disponível.';
    if (error.status === 401) return 'Sua sessão expirou. Entre novamente para consultar suas reservas.';
    return 'Não foi possível carregar o histórico de reservas.';
  }

  getCancellationErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) return 'Não foi possível cancelar a reserva. Tente novamente.';
    if (error.status === 0) return 'Não foi possível conectar ao servidor.';
    if (error.status === 400) return 'Esta reserva já foi cancelada ou não pode mais ser alterada.';
    if (error.status === 401) return 'Sua sessão expirou. Entre novamente.';
    if (error.status === 404) return 'A reserva não foi encontrada.';
    return 'Não foi possível cancelar a reserva. Tente novamente.';
  }

  getErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) return 'Não foi possível confirmar a reserva. Tente novamente.';
    if (error.status === 0) return 'Não foi possível conectar ao servidor. Verifique se a API está disponível.';
    if (error.status === 401) return 'Sua sessão expirou. Entre novamente para confirmar a reserva.';
    if (error.status === 409) return 'Um dos quartos não está mais disponível nessas datas. Volte e escolha outra opção.';
    if (error.status === 404) return 'O hotel ou um dos quartos selecionados não foi encontrado.';
    if (error.status === 400) return error.error?.message || 'Confira as datas, os hóspedes e a capacidade dos quartos selecionados.'; // Lê o erro real (ex: Datas do passado)
    return 'Não foi possível confirmar a reserva. Tente novamente.';
  }
}