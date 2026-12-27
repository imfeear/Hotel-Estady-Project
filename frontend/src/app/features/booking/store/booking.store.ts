import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { Room } from '../../hotel/home/models/hotel.model';
import {
  ApplicableBookingPromotion,
  BookingConfirmation,
  BookingFilters,
  BookingHotel,
  BookingState,
} from '../models/booking-state.model';

const CLEANING_FEE = 150;
const SERVICE_FEE = 303;
const MILLISECONDS_PER_DAY = 86_400_000;

export const initialBookingState: BookingState = {
  hotel: null,
  selectedRooms: [],
  checkIn: '',
  checkOut: '',
  adults: 2,
  childrenUnder5: 0,
  submissionStatus: 'idle',
  submissionError: null,
  confirmedReservation: null,
};

const cleanSubmissionState = {
  submissionStatus: 'idle' as const,
  submissionError: null,
  confirmedReservation: null,
};

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function parseCalendarDate(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const timestamp = Date.UTC(year, month - 1, day);
  const parsedDate = new Date(timestamp);

  const isValidDate =
    parsedDate.getUTCFullYear() === year &&
    parsedDate.getUTCMonth() === month - 1 &&
    parsedDate.getUTCDate() === day;

  if (!isValidDate) {
    return null;
  }

  return timestamp;
}

function getHolidayPromotion(
  hotel: BookingHotel | null,
  checkIn: string,
  checkOut: string,
): ApplicableBookingPromotion | null {
  const bookingStart = parseCalendarDate(checkIn);
  const bookingEnd = parseCalendarDate(checkOut);

  if (bookingStart === null || bookingEnd === null || bookingEnd <= bookingStart) {
    return null;
  }

  const promotion = hotel?.promotions.find((candidate) => {
    const promotionStart = parseCalendarDate(candidate.startDate);
    const promotionEnd = parseCalendarDate(candidate.endDate);

    return (
      promotionStart !== null &&
      promotionEnd !== null &&
      promotionStart <= bookingEnd &&
      promotionEnd >= bookingStart
    );
  });

  if (!promotion) {
    return null;
  }

  return {
    type: 'holiday',
    name: promotion.name,
    percentage: 10,
  };
}

export const BookingStore = signalStore(
  { providedIn: 'root' },

  withState(initialBookingState),

  withComputed((store) => {
    const nightsCount = computed(() => {
      const checkIn = parseCalendarDate(store.checkIn());
      const checkOut = parseCalendarDate(store.checkOut());

      if (checkIn === null || checkOut === null || checkOut <= checkIn) {
        return 0;
      }

      return (checkOut - checkIn) / MILLISECONDS_PER_DAY;
    });

    const hasSelectedRooms = computed(() => store.selectedRooms().length > 0);

    const hasValidDates = computed(() => nightsCount() > 0);

    const pricePerNight = computed(() => {
      const total = store
        .selectedRooms()
        .reduce((currentTotal, room) => currentTotal + room.price, 0);

      return roundCurrency(total);
    });

    const roomCost = computed(() => {
      return roundCurrency(pricePerNight() * nightsCount());
    });

    const applicablePromotion = computed<ApplicableBookingPromotion | null>(() => {
      const promotions: ApplicableBookingPromotion[] = [];

      if (store.childrenUnder5() > 0) {
        promotions.push({
          type: 'children_under_5',
          name: 'Desconto para crianças menores de 5 anos',
          percentage: 2,
        });
      }

      if (store.adults() >= 8) {
        promotions.push({
          type: 'group',
          name: 'Desconto para grupos',
          percentage: 5,
        });
      }

      const holidayPromotion = getHolidayPromotion(
        store.hotel(),
        store.checkIn(),
        store.checkOut(),
      );

      if (holidayPromotion) {
        promotions.push(holidayPromotion);
      }

      return promotions.reduce<ApplicableBookingPromotion | null>((bestPromotion, promotion) => {
        if (!bestPromotion || promotion.percentage > bestPromotion.percentage) {
          return promotion;
        }

        return bestPromotion;
      }, null);
    });

    const discountPercentage = computed(() => {
      return applicablePromotion()?.percentage ?? 0;
    });

    const discountAmount = computed(() => {
      const percentage = discountPercentage() / 100;

      return roundCurrency(roomCost() * percentage);
    });

    const feesApply = computed(() => {
      return hasSelectedRooms() && hasValidDates();
    });

    const cleaningFee = computed(() => {
      return feesApply() ? CLEANING_FEE : 0;
    });

    const serviceFee = computed(() => {
      return feesApply() ? SERVICE_FEE : 0;
    });

    const subtotalBeforeDiscount = computed(() => {
      return roundCurrency(roomCost() + cleaningFee() + serviceFee());
    });

    const finalCost = computed(() => {
      return roundCurrency(roomCost() - discountAmount() + cleaningFee() + serviceFee());
    });

    const hasActiveBooking = computed(() => {
      return store.hotel() !== null;
    });

    const isSubmitting = computed(() => {
      return store.submissionStatus() === 'loading';
    });

    const isConfirmed = computed(() => {
      return store.submissionStatus() === 'success';
    });

    const hasSubmissionError = computed(() => {
      return store.submissionStatus() === 'error' && store.submissionError() !== null;
    });

    const canContinueToSummary = computed(() => {
      return (
        hasActiveBooking() &&
        hasSelectedRooms() &&
        hasValidDates() &&
        store.adults() >= 1 &&
        store.childrenUnder5() >= 0
      );
    });

    return {
      nightsCount,
      hasSelectedRooms,
      hasValidDates,
      pricePerNight,
      roomCost,
      applicablePromotion,
      discountPercentage,
      discountAmount,
      cleaningFee,
      serviceFee,
      subtotalBeforeDiscount,
      finalCost,
      hasActiveBooking,
      isSubmitting,
      isConfirmed,
      hasSubmissionError,
      canContinueToSummary,
    };
  }),

  withMethods((store) => ({
    initializeBooking(hotel: BookingHotel): void {
      const currentHotel = store.hotel();

      if (currentHotel?.id === hotel.id) {
        patchState(store, {
          hotel,
        });

        return;
      }

      patchState(store, {
        ...initialBookingState,
        hotel,
      });
    },

    setSelectedRooms(rooms: Room[]): void {
      const uniqueRooms = rooms.filter((room, index, allRooms) => {
        return allRooms.findIndex((candidate) => candidate.id === room.id) === index;
      });

      patchState(store, {
        selectedRooms: [...uniqueRooms],
        ...cleanSubmissionState,
      });
    },

    toggleRoom(room: Room): void {
      const selectedRooms = store.selectedRooms();

      const isSelected = selectedRooms.some((selectedRoom) => {
        return selectedRoom.id === room.id;
      });

      const updatedRooms = isSelected
        ? selectedRooms.filter((selectedRoom) => selectedRoom.id !== room.id)
        : [...selectedRooms, room];

      patchState(store, {
        selectedRooms: updatedRooms,
        ...cleanSubmissionState,
      });
    },

    updateDates(checkIn: string, checkOut: string): void {
      patchState(store, {
        checkIn,
        checkOut,
        ...cleanSubmissionState,
      });
    },

    updateGuests(adults: number, childrenUnder5: number): void {
      patchState(store, {
        adults,
        childrenUnder5,
        ...cleanSubmissionState,
      });
    },

    updateBookingFilters(filters: BookingFilters): void {
      patchState(store, {
        checkIn: filters.checkIn,
        checkOut: filters.checkOut,
        adults: filters.adults,
        childrenUnder5: filters.childrenUnder5,
        ...cleanSubmissionState,
      });
    },

    startSubmission(): void {
      patchState(store, {
        submissionStatus: 'loading',
        submissionError: null,
        confirmedReservation: null,
      });
    },

    submissionFailed(message: string): void {
      patchState(store, {
        submissionStatus: 'error',
        submissionError: message,
        confirmedReservation: null,
      });
    },

    submissionSucceeded(reservation: BookingConfirmation): void {
      patchState(store, {
        submissionStatus: 'success',
        submissionError: null,
        confirmedReservation: reservation,
      });
    },

    resetSubmission(): void {
      patchState(store, {
        ...cleanSubmissionState,
      });
    },

    clearBooking(): void {
      patchState(store, {
        ...initialBookingState,
      });
    },
  })),
);
