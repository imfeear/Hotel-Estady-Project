import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faPlus, faTrash, faArrowLeft, faSave } from '@fortawesome/free-solid-svg-icons';
import { HotelService } from '../../../core/services/hotel.service';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';
import { Hotel, Room } from '../../hotel/home/models/hotel.model';

@Component({
  selector: 'app-edit-hotel-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FontAwesomeModule, RouterModule, NavbarComponent],
  providers: [HotelService],
  templateUrl: './edit-hotel-page.component.html',
  styleUrls: ['../create-hotel-page/create-hotel-page.component.scss'], //Reutilizando o SCSS da criação!
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditHotelPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly hotelService = inject(HotelService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  faPlus = faPlus;
  faTrash = faTrash;
  faArrowLeft = faArrowLeft;
  faSave = faSave;

  hotelForm!: FormGroup;
  isSubmitting = false;
  hotelId!: string;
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
      cancellationPolicy: [''],
      rooms: this.fb.array([]),
    });

    // Pega o ID da URL e busca os dados
    this.hotelId = this.route.snapshot.paramMap.get('id')!;
    if (this.hotelId) {
      this.hotelService.findOne(this.hotelId).subscribe({
        next: (hotel) => this.populateForm(hotel),
        error: (err) => {
          console.error(err);
          alert('Erro ao carregar o hotel.');
          this.router.navigate(['/admin/hotels']);
        },
      });
    }
  }

  get rooms(): FormArray {
    return this.hotelForm.get('rooms') as FormArray;
  }

  private populateForm(hotel: Hotel): void {
    // Separa a localização (ex: "Rio de Janeiro, Brazil") para preencher cidade e país
    const [city, country] = hotel.location.split(', ');

    this.hotelForm.patchValue({
      name: hotel.title,
      description: hotel.description,
      city: city || '',
      country: country || '',
      latitude: hotel.latitude,
      longitude: hotel.longitude,
      imageUrl: hotel.imageUrl,
      price: hotel.price,
      rating: hotel.rating,
      dateRange: hotel.dateRange,
      badge: hotel.badge,
      host: {
        name: hotel.host?.name ?? '',
        avatarUrl: hotel.host?.avatarUrl ?? '',
        bio: hotel.host?.bio ?? '',
        isSuperhost: hotel.host?.isSuperhost ?? false,
      },
      cancellationPolicy: hotel.cancellationPolicy,
    });

    // Limpa o array e recria os quartos existentes
    this.rooms.clear();
    if (hotel.rooms && hotel.rooms.length > 0) {
      hotel.rooms.forEach((room) => this.addRoom(room));
    } else {
      this.addRoom(); // Adiciona um vazio se não houver quartos
    }
  }

  addRoom(roomData?: Room): void {
    const roomForm = this.fb.group({
      type: [roomData?.type ?? 'standard', Validators.required],
      name: [roomData?.name || '', Validators.required],
      description: [roomData?.description || '', Validators.required],
      adultsCapacity: [roomData?.adultsCapacity || 2, [Validators.required, Validators.min(1)]],
      childrenCapacity: [roomData?.childrenCapacity || 0, [Validators.required, Validators.min(0)]],
      price: [roomData?.price || 0, [Validators.required, Validators.min(0)]],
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
      this.hotelService.updateHotel(this.hotelId, this.hotelForm.value).subscribe({
        next: () => {
          alert('Hotel atualizado com sucesso!');
          this.router.navigate(['/admin/hotels']);
        },
        error: (err) => {
          console.error(err);
          alert('Erro ao atualizar hotel.');
          this.isSubmitting = false;
        },
      });
    } else {
      this.hotelForm.markAllAsTouched();
    }
  }
}
