import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faPlus, faTrash, faArrowLeft, faSave } from '@fortawesome/free-solid-svg-icons';
import { HotelService } from '../../../core/services/hotel.service';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';

@Component({
  selector: 'app-create-hotel-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FontAwesomeModule, RouterModule, NavbarComponent],
  providers: [HotelService],
  templateUrl: './create-hotel-page.component.html',
  styleUrls: ['./create-hotel-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateHotelPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly hotelService = inject(HotelService);
  private readonly router = inject(Router);

  faPlus = faPlus;
  faTrash = faTrash;
  faArrowLeft = faArrowLeft;
  faSave = faSave;

  hotelForm!: FormGroup;
  isSubmitting = false;
  readonly roomTypes = [
    { value: 'standard', label: 'Standard' },
    { value: 'luxury', label: 'Luxo' },
    { value: 'suite', label: 'Suíte' },
    { value: 'family', label: 'Família' },
    { value: 'executive', label: 'Executivo' },
  ] as const;

  ngOnInit(): void {
    this.hotelForm = this.fb.group({
      name: ['', Validators.required],
      description: ['', Validators.required],
      city: ['', Validators.required],
      country: ['', Validators.required],
      latitude: [0, [Validators.required, Validators.min(-90), Validators.max(90)]],
      longitude: [0, [Validators.required, Validators.min(-180), Validators.max(180)]],
      imageUrl: ['', Validators.required],
      price: [0, [Validators.required, Validators.min(0)]],
      rating: [5, [Validators.required, Validators.min(0), Validators.max(5)]],
      dateRange: ['', Validators.required],
      badge: [''],
      host: this.fb.group({
        name: ['', Validators.required],
        avatarUrl: [''],
        bio: [''],
        isSuperhost: [false],
      }),
      cancellationPolicy: ['Cancelamento gratuito nas primeiras 48 horas.'],
      rooms: this.fb.array([]),
    });

    // Adiciona um quarto vazio por padrão
    this.addRoom();
  }

  get rooms(): FormArray {
    return this.hotelForm.get('rooms') as FormArray;
  }

  addRoom(): void {
    const roomForm = this.fb.group({
      type: ['standard', Validators.required],
      name: ['', Validators.required],
      description: ['', Validators.required],
      adultsCapacity: [2, [Validators.required, Validators.min(1)]],
      childrenCapacity: [0, [Validators.required, Validators.min(0)]],
      price: [0, [Validators.required, Validators.min(0)]],
    });
    this.rooms.push(roomForm);
  }

  removeRoom(index: number): void {
    if (this.rooms.length > 1) {
      this.rooms.removeAt(index);
    }
  }

  onSubmit(): void {
    if (this.hotelForm.valid) {
      this.isSubmitting = true;
      this.hotelService.createHotel(this.hotelForm.value).subscribe({
        next: () => {
          alert('Hotel criado com sucesso!');
          this.router.navigate(['/home']);
        },
        error: (err) => {
          console.error(err);
          alert('Erro ao criar hotel. Verifique o console.');
          this.isSubmitting = false;
        },
      });
    } else {
      this.hotelForm.markAllAsTouched();
    }
  }
}
