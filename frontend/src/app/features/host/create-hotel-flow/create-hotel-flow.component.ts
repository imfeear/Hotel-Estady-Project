import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import type { LeafletMouseEvent, Map as LeafletMap, Marker as LeafletMarker } from 'leaflet';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faArrowLeft,
  faArrowRight,
  faBed,
  faCheck,
  faCircleCheck,
  faCloudArrowUp,
  faHotel,
  faLocationDot,
  faMinus,
  faPlus,
  faShieldHalved,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import { AuthService } from '../../../core/services/auth.service';
import { HotelService } from '../../../core/services/hotel.service';
import { NavbarComponent } from '../../../layout/navbar/navbar.component';

@Component({
  selector: 'app-create-hotel-flow',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, FontAwesomeModule, NavbarComponent],
  providers: [HotelService],
  templateUrl: './create-hotel-flow.component.html',
  styleUrls: ['./create-hotel-flow.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateHotelFlowComponent implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly hotelService = inject(HotelService);
  private readonly authService = inject(AuthService);
  private readonly platformId = inject(PLATFORM_ID);
  private leaflet?: typeof import('leaflet');
  private locationMap?: LeafletMap;
  private locationMarker?: LeafletMarker;
  private selectedImageFile: File | null = null;

  readonly step = signal(1);
  readonly isSubmitting = signal(false);
  readonly isComplete = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly imageLoadFailed = signal(false);
  readonly imagePreviewUrl = signal('');
  readonly selectedFileName = signal<string | null>(null);
  readonly uploadError = signal<string | null>(null);
  readonly mapError = signal<string | null>(null);
  readonly applicationId = signal<string | null>(null);

  readonly faArrowLeft = faArrowLeft;
  readonly faArrowRight = faArrowRight;
  readonly faBed = faBed;
  readonly faCheck = faCheck;
  readonly faCircleCheck = faCircleCheck;
  readonly faCloudArrowUp = faCloudArrowUp;
  readonly faHotel = faHotel;
  readonly faLocationDot = faLocationDot;
  readonly faMinus = faMinus;
  readonly faPlus = faPlus;
  readonly faShieldHalved = faShieldHalved;
  readonly faTrash = faTrash;

  readonly steps = [
    { number: 1, label: 'Seu hotel' },
    { number: 2, label: 'Localização' },
    { number: 3, label: 'Acomodação' },
    { number: 4, label: 'Revisão' },
  ];

  readonly categories = [
    { value: 'hotel', label: 'Hotel' },
    { value: 'resort', label: 'Resort' },
    { value: 'pousada', label: 'Pousada' },
    { value: 'boutique', label: 'Hotel boutique' },
  ];

  readonly hotelForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    category: ['hotel', Validators.required],
    description: ['', [Validators.required, Validators.minLength(40), Validators.maxLength(700)]],
    host: this.fb.group({
      name: [this.authService.currentUser()?.name ?? '', Validators.required],
      bio: ['', Validators.maxLength(280)],
    }),
    city: ['', Validators.required],
    country: ['Brasil', Validators.required],
    latitude: [
      null as number | null,
      [Validators.required, Validators.min(-90), Validators.max(90)],
    ],
    longitude: [
      null as number | null,
      [Validators.required, Validators.min(-180), Validators.max(180)],
    ],
    imageUrl: ['', Validators.required],
    confirmed: [false, Validators.requiredTrue],
    cancellationPolicy: ['Cancelamento gratuito nas primeiras 48 horas.', Validators.required],
    rooms: this.fb.array<FormGroup>([this.createRoom()]),
  });

  get rooms(): FormArray<FormGroup> {
    return this.hotelForm.controls.rooms;
  }

  get hotelName(): string {
    return this.hotelForm.controls.name.value?.trim() || 'Seu hotel';
  }

  get imageUrl(): string {
    return this.imagePreviewUrl();
  }

  get hasCoordinates(): boolean {
    return (
      this.hotelForm.controls.latitude.value !== null &&
      this.hotelForm.controls.longitude.value !== null
    );
  }

  nextStep(): void {
    this.serverError.set(null);
    const current = this.step();
    if (!this.validateStep(current)) return;
    this.navigateToStep(Math.min(4, current + 1));
  }

  previousStep(): void {
    this.serverError.set(null);
    this.navigateToStep(Math.max(1, this.step() - 1));
  }

  goToStep(target: number): void {
    if (target >= this.step()) return;
    this.navigateToStep(target);
  }

  addRoom(): void {
    this.rooms.push(this.createRoom());
  }

  removeRoom(index: number): void {
    if (this.rooms.length > 1) this.rooms.removeAt(index);
  }

  isInvalid(path: string): boolean {
    const control = this.hotelForm.get(path);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  roomInvalid(index: number, field: string): boolean {
    const control = this.rooms.at(index).get(field);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.uploadError.set(null);
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      this.uploadError.set('Escolha uma imagem JPEG, PNG ou WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.uploadError.set('A imagem deve ter no máximo 5 MB.');
      return;
    }

    this.revokeImagePreview();
    this.selectedImageFile = file;
    this.selectedFileName.set(file.name);
    this.imagePreviewUrl.set(URL.createObjectURL(file));
    this.imageLoadFailed.set(false);
    this.hotelForm.controls.imageUrl.setValue(file.name);
    this.hotelForm.controls.imageUrl.markAsTouched();
  }

  removePhoto(): void {
    this.revokeImagePreview();
    this.selectedImageFile = null;
    this.selectedFileName.set(null);
    this.imageLoadFailed.set(false);
    this.hotelForm.controls.imageUrl.reset('');
    this.hotelForm.controls.imageUrl.markAsTouched();
  }

  onImageError(): void {
    this.imageLoadFailed.set(true);
  }

  submit(): void {
    this.serverError.set(null);
    if (!this.validateStep(3) || this.hotelForm.invalid || !this.selectedImageFile) {
      this.hotelForm.markAllAsTouched();
      this.step.set(this.firstInvalidStep());
      this.scrollToTop();
      return;
    }

    const value = this.hotelForm.getRawValue();
    const roomPrices = value.rooms.map((room) => Number(room['price']));
    const payload = {
      name: (value.name ?? '').trim(),
      description: (value.description ?? '').trim(),
      city: (value.city ?? '').trim(),
      country: (value.country ?? '').trim(),
      latitude: Number(value.latitude),
      longitude: Number(value.longitude),
      imageUrl: '',
      price: Math.min(...roomPrices),
      rating: 0,
      dateRange: 'Disponibilidade sob consulta',
      categories: [value.category],
      host: {
        name: (value.host.name ?? '').trim(),
        bio: value.host.bio?.trim() || undefined,
        isSuperhost: false,
      },
      cancellationPolicy: (value.cancellationPolicy ?? '').trim(),
      rooms: value.rooms.map((room) => ({
        type: room['type'],
        name: (room['name'] as string).trim(),
        description: (room['description'] as string).trim(),
        adultsCapacity: Number(room['adultsCapacity']),
        childrenCapacity: Number(room['childrenCapacity']),
        price: Number(room['price']),
      })),
    };

    this.isSubmitting.set(true);
    this.hotelService
      .uploadHotelImage(this.selectedImageFile)
      .pipe(
        switchMap((imageUrl) => this.hotelService.submitHotelApplication({ ...payload, imageUrl })),
        finalize(() => this.isSubmitting.set(false)),
      )
      .subscribe({
        next: (application) => {
          this.applicationId.set(application.id);
          this.isComplete.set(true);
          this.scrollToTop();
        },
        error: (error: unknown) => {
          this.serverError.set(this.getSubmissionError(error));
          this.scrollToTop();
        },
      });
  }

  ngOnDestroy(): void {
    this.destroyLocationMap();
    this.revokeImagePreview();
  }

  private navigateToStep(target: number): void {
    if (this.step() === 2 && target !== 2) this.destroyLocationMap();
    this.step.set(target);
    if (target === 2) setTimeout(() => void this.initializeLocationMap(), 0);
    this.scrollToTop();
  }

  private async initializeLocationMap(): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || this.locationMap || this.step() !== 2) return;
    const container = document.getElementById('host-location-map');
    if (!container) return;

    try {
      const leafletModule = await import('leaflet');
      if (this.step() !== 2) return;
      this.leaflet =
        (leafletModule as unknown as { default?: typeof leafletModule }).default ?? leafletModule;
      this.locationMap = this.leaflet
        .map(container, { zoomControl: true })
        .setView([-14.2, -51.9], 4);
      this.leaflet
        .tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap',
        })
        .addTo(this.locationMap);
      this.locationMap.on('click', (event: LeafletMouseEvent) =>
        this.setLocation(event.latlng.lat, event.latlng.lng),
      );

      const latitude = this.hotelForm.controls.latitude.value;
      const longitude = this.hotelForm.controls.longitude.value;
      if (latitude !== null && longitude !== null) {
        this.setLocation(latitude, longitude, false);
        this.locationMap.setView([latitude, longitude], 15);
      }
    } catch {
      this.mapError.set('Não foi possível carregar o mapa. Tente novamente.');
    }
  }

  private setLocation(latitude: number, longitude: number, center = true): void {
    const roundedLatitude = Number(latitude.toFixed(6));
    const roundedLongitude = Number(longitude.toFixed(6));
    this.hotelForm.patchValue({ latitude: roundedLatitude, longitude: roundedLongitude });
    this.hotelForm.controls.latitude.markAsTouched();
    this.hotelForm.controls.longitude.markAsTouched();

    if (!this.leaflet || !this.locationMap) return;
    const position: [number, number] = [roundedLatitude, roundedLongitude];
    if (!this.locationMarker) {
      const icon = this.leaflet.divIcon({
        className: 'hotel-location-marker',
        html: '<span aria-hidden="true"></span>',
        iconSize: [38, 46],
        iconAnchor: [19, 42],
      });
      this.locationMarker = this.leaflet
        .marker(position, { draggable: true, icon, title: 'Localização do hotel' })
        .addTo(this.locationMap)
        .on('dragend', () => {
          const newPosition = this.locationMarker?.getLatLng();
          if (newPosition) this.setLocation(newPosition.lat, newPosition.lng, false);
        });
    } else {
      this.locationMarker.setLatLng(position);
    }
    if (center) this.locationMap.panTo(position);
  }

  private destroyLocationMap(): void {
    this.locationMap?.remove();
    this.locationMap = undefined;
    this.locationMarker = undefined;
  }

  private revokeImagePreview(): void {
    const previewUrl = this.imagePreviewUrl();
    if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    this.imagePreviewUrl.set('');
  }

  private createRoom(): FormGroup {
    return this.fb.group({
      type: ['standard', Validators.required],
      name: ['Quarto standard', Validators.required],
      description: ['', [Validators.required, Validators.minLength(15)]],
      adultsCapacity: [2, [Validators.required, Validators.min(1)]],
      childrenCapacity: [0, [Validators.required, Validators.min(0)]],
      price: [null as number | null, [Validators.required, Validators.min(1)]],
    });
  }

  private validateStep(step: number): boolean {
    const paths: Record<number, string[]> = {
      1: ['name', 'category', 'description', 'host.name', 'host.bio'],
      2: ['city', 'country', 'latitude', 'longitude', 'imageUrl'],
      3: ['cancellationPolicy', 'rooms'],
      4: [],
    };

    paths[step].forEach((path) => this.hotelForm.get(path)?.markAllAsTouched());
    return paths[step].every((path) => this.hotelForm.get(path)?.valid);
  }

  private firstInvalidStep(): number {
    if (!this.validateStep(1)) return 1;
    if (!this.validateStep(2)) return 2;
    if (!this.validateStep(3)) return 3;
    return 4;
  }

  private getSubmissionError(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'Não foi possível conectar ao servidor. Tente novamente em instantes.';
    }
    return 'Não foi possível enviar sua solicitação. Revise os dados e tente novamente.';
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
