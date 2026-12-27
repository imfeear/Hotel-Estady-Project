import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faEdit, faTrash, faPlus, faHotel, faQrcode } from '@fortawesome/free-solid-svg-icons';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BehaviorSubject, Observable } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { HotelService } from '../../../core/services/hotel.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';
import { Hotel } from '../../hotel/home/models/hotel.model';

@Component({
  selector: 'app-manage-hotels-page',
  standalone: true,
  imports: [CommonModule, RouterModule, FontAwesomeModule, NavbarComponent, ReactiveFormsModule],
  providers: [HotelService, ReservationService],
  templateUrl: './manage-hotels-page.component.html',
  styleUrls: ['./manage-hotels-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManageHotelsPageComponent implements OnInit {
  private readonly hotelService = inject(HotelService);
  private readonly reservationService = inject(ReservationService);

  faEdit = faEdit;
  faTrash = faTrash;
  faPlus = faPlus;
  faHotel = faHotel;
  faQrcode = faQrcode;

  private readonly refreshTrigger$ = new BehaviorSubject<void>(undefined);

  hotels$!: Observable<Hotel[]>;
  error$ = new BehaviorSubject<string | null>(null);

  codeInput = new FormControl('');

  ngOnInit(): void {
    this.hotels$ = this.refreshTrigger$.pipe(
      switchMap(() => this.hotelService.getHotels()),
      catchError((err) => {
        console.error(err);
        this.error$.next('Erro ao carregar a lista de hotéis.');
        return [];
      }),
    );
  }

  deleteHotel(id: string, name: string): void {
    if (
      confirm(`Tem certeza que deseja excluir o hotel "${name}"? Esta ação não pode ser desfeita.`)
    ) {
      this.hotelService.deleteHotel(id).subscribe({
        next: () => this.refreshTrigger$.next(),
        error: (err) => alert('Erro ao excluir o hotel.'),
      });
    }
  }

  handleCode(action: 'checkin' | 'checkout'): void {
    const code = this.codeInput.value?.trim().toUpperCase();
    if (!code) {
      alert('Digite o código de confirmação (Ex: JH-A1B2C3D4).');
      return;
    }

    this.reservationService.processAdminCode(code, action).subscribe({
      next: () => {
        alert(
          `${action === 'checkin' ? 'Entrada' : 'Saída'} processada com sucesso para a reserva ${code}!`,
        );
        this.codeInput.reset();
      },
      error: (err) => {
        alert(
          err.error?.message ||
            `Não foi possível registrar a ${action === 'checkin' ? 'entrada' : 'saída'}.`,
        );
      },
    });
  }
}
