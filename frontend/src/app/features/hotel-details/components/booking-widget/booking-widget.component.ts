import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faCalendarDays,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faMinus,
  faPlus,
  faShield,
  faUserGroup,
} from '@fortawesome/free-solid-svg-icons';
import { BookingFilters } from '../../../booking/models/booking-state.model';
import { Room } from '../../../hotel/home/models/hotel.model';

export interface ReservationRequest extends BookingFilters {
  rooms: Room[];
}

interface CalendarDay {
  date: Date;
  dateValue: string;
  day: number;
  isCurrentMonth: boolean;
}

const bookingDateRangeValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const checkIn = control.get('checkIn')?.value as string | undefined;
  const checkOut = control.get('checkOut')?.value as string | undefined;
  if (!checkIn || !checkOut) return null;

  const today = new Date();
  const todayValue = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');

  if (checkIn < todayValue || checkOut < todayValue) return { pastDate: true };
  return checkOut > checkIn ? null : { invalidDateRange: true };
};

@Component({
  selector: 'app-booking-widget',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FontAwesomeModule],
  templateUrl: './booking-widget.component.html',
  styleUrls: ['./booking-widget.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingWidgetComponent implements OnInit, OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  readonly faShield = faShield;
  readonly faChevronDown = faChevronDown;
  readonly faChevronLeft = faChevronLeft;
  readonly faChevronRight = faChevronRight;
  readonly faCalendarDays = faCalendarDays;
  readonly faUserGroup = faUserGroup;
  readonly faMinus = faMinus;
  readonly faPlus = faPlus;
  readonly weekDays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

  activePopover: 'dates' | 'guests' | null = null;
  calendarMonth = this.startOfMonth(new Date());

  @Input({ required: true }) rating!: number;
  @Input({ required: true }) reviewsCount!: number;
  @Input() selectedRooms: Room[] = [];
  @Input() initialFilters: BookingFilters = {
    checkIn: '',
    checkOut: '',
    adults: 2,
    childrenUnder5: 0,
  };
  @Input() pricePerNight = 0;
  @Input() nightsCount = 0;
  @Input() roomCost = 0;
  @Input() cleaningFee = 0;
  @Input() serviceFee = 0;
  @Input() discountPercentage = 0;
  @Input() discountAmount = 0;
  @Input() finalCost = 0;
  @Input() canContinueToSummary = false;

  @Output() filtersChange = new EventEmitter<BookingFilters>();
  @Output() reserve = new EventEmitter<ReservationRequest>();

  readonly bookingForm = this.fb.nonNullable.group(
    {
      checkIn: ['', Validators.required],
      checkOut: ['', Validators.required],
      adults: [2, [Validators.required, Validators.min(1)]],
      childrenUnder5: [0, [Validators.required, Validators.min(0)]],
    },
    { validators: bookingDateRangeValidator },
  );

  ngOnInit(): void {
    this.syncFormWithFilters();
    const initialDate = this.parseDate(this.initialFilters.checkIn);
    if (initialDate) {
      this.calendarMonth = this.startOfMonth(initialDate);
    }
    this.bookingForm.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((values) => {
      this.filtersChange.emit({
        checkIn: values.checkIn ?? '',
        checkOut: values.checkOut ?? '',
        adults: Number(values.adults ?? 0),
        childrenUnder5: Number(values.childrenUnder5 ?? 0),
      });
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialFilters'] && !changes['initialFilters'].firstChange) {
      this.syncFormWithFilters();
    }
  }

  onSubmit(): void {
    if (this.bookingForm.valid && this.canContinueToSummary) {
      const values = this.bookingForm.getRawValue();
      this.reserve.emit({
        checkIn: values.checkIn,
        checkOut: values.checkOut,
        adults: Number(values.adults),
        childrenUnder5: Number(values.childrenUnder5),
        rooms: [...this.selectedRooms],
      });
    } else {
      this.bookingForm.markAllAsTouched();
    }
  }

  @HostListener('document:click', ['$event'])
  closePopoverFromOutside(event: MouseEvent): void {
    const target = event.target as Element;
    if (
      !this.elementRef.nativeElement.contains(target) ||
      !target.closest('.booking-widget__control')
    ) {
      this.activePopover = null;
    }
  }

  @HostListener('document:keydown.escape')
  closePopover(): void {
    this.activePopover = null;
  }

  togglePopover(popover: 'dates' | 'guests'): void {
    this.activePopover = this.activePopover === popover ? null : popover;
  }

  get calendarTitle(): string {
    const title = new Intl.DateTimeFormat('pt-BR', {
      month: 'long',
      year: 'numeric',
    }).format(this.calendarMonth);
    return title.charAt(0).toUpperCase() + title.slice(1);
  }

  get calendarDays(): CalendarDay[] {
    const firstVisibleDay = new Date(
      this.calendarMonth.getFullYear(),
      this.calendarMonth.getMonth(),
      1 - this.calendarMonth.getDay(),
    );

    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(firstVisibleDay);
      date.setDate(firstVisibleDay.getDate() + index);
      return {
        date,
        dateValue: this.toDateValue(date),
        day: date.getDate(),
        isCurrentMonth: date.getMonth() === this.calendarMonth.getMonth(),
      };
    });
  }

  previousMonth(): void {
    this.calendarMonth = new Date(
      this.calendarMonth.getFullYear(),
      this.calendarMonth.getMonth() - 1,
      1,
    );
  }

  nextMonth(): void {
    this.calendarMonth = new Date(
      this.calendarMonth.getFullYear(),
      this.calendarMonth.getMonth() + 1,
      1,
    );
  }

  selectDate(day: CalendarDay): void {
    if (this.isPastDate(day.dateValue)) return;
    const checkIn = this.bookingForm.controls.checkIn.value;
    const checkOut = this.bookingForm.controls.checkOut.value;

    if (!checkIn || checkOut || day.dateValue <= checkIn) {
      this.bookingForm.patchValue({ checkIn: day.dateValue, checkOut: '' });
      return;
    }

    this.bookingForm.controls.checkOut.setValue(day.dateValue);
    this.activePopover = null;
  }

  isPastDate(dateValue: string): boolean {
    return dateValue < this.toDateValue(new Date());
  }

  get dateErrorMessage(): string | null {
    if (!(this.bookingForm.touched || this.bookingForm.dirty)) return null;
    if (this.bookingForm.hasError('pastDate')) return 'As datas não podem estar no passado.';
    if (this.bookingForm.hasError('invalidDateRange')) {
      return 'A data de saída deve ser posterior à data de entrada.';
    }
    if (
      this.bookingForm.controls.checkIn.hasError('required') ||
      this.bookingForm.controls.checkOut.hasError('required')
    ) {
      return 'Informe as datas de entrada e saída.';
    }
    return null;
  }

  isSelectedDate(dateValue: string): boolean {
    return (
      dateValue === this.bookingForm.controls.checkIn.value ||
      dateValue === this.bookingForm.controls.checkOut.value
    );
  }

  isDateInRange(dateValue: string): boolean {
    const checkIn = this.bookingForm.controls.checkIn.value;
    const checkOut = this.bookingForm.controls.checkOut.value;
    return Boolean(checkIn && checkOut && dateValue > checkIn && dateValue < checkOut);
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  }

  formatSelectedDate(value: string): string {
    const date = this.parseDate(value);
    return date
      ? new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })
          .format(date)
          .replace('.', '')
      : 'Adicionar data';
  }

  updateGuests(control: 'adults' | 'childrenUnder5', change: number): void {
    const field = this.bookingForm.controls[control];
    const minimum = control === 'adults' ? 1 : 0;
    const maximum = 10;
    field.setValue(Math.min(maximum, Math.max(minimum, field.value + change)));
  }

  guestSummary(): string {
    const adults = this.bookingForm.controls.adults.value;
    const children = this.bookingForm.controls.childrenUnder5.value;
    const adultLabel = `${adults} ${adults === 1 ? 'adulto' : 'adultos'}`;
    if (!children) return adultLabel;
    return `${adultLabel}, ${children} ${children === 1 ? 'criança' : 'crianças'}`;
  }

  private syncFormWithFilters(): void {
    this.bookingForm.setValue(this.initialFilters, { emitEvent: false });
  }

  private startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  private parseDate(value: string): Date | null {
    if (!value) return null;
    const [year, month, day] = value.split('-').map(Number);
    return year && month && day ? new Date(year, month - 1, day) : null;
  }

  private toDateValue(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
