import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { getState } from '@ngrx/signals';
import { BookingHotel } from '../models/booking-state.model';
import { Room } from '../../hotel/home/models/hotel.model';
import { BookingStore, initialBookingState } from './booking.store';

@Component({
  standalone: true,
  template: '',
})
class BookingStoreConsumer {
  readonly store = inject(BookingStore);
}

describe('BookingStore', () => {
  let store: InstanceType<typeof BookingStore>;

  const roomOne: Room = {
    type: 'standard',
    id: 'room-1',
    name: 'Ocean Suite',
    description: 'Ocean view',
    adultsCapacity: 2,
    childrenCapacity: 1,
    price: 100.25,
  };
  const roomTwo: Room = {
    type: 'suite',
    id: 'room-2',
    name: 'Garden Suite',
    description: 'Garden view',
    adultsCapacity: 4,
    childrenCapacity: 2,
    price: 200.1,
  };
  const hotel: BookingHotel = {
    id: 'hotel-1',
    name: 'Stay Discovery',
    location: 'Recife, Brazil',
    imageUrl: 'https://example.com/hotel.jpg',
    cancellationPolicy: 'Cancelamento gratuito nas primeiras 48 horas.',
    promotions: [],
  };
  const holidayHotel: BookingHotel = {
    ...hotel,
    promotions: [
      {
        name: 'Christmas',
        scope: 'global',
        startDate: '2026-12-20T00:00:00.000Z',
        endDate: '2026-12-31T00:00:00.000Z',
      },
    ],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(BookingStore);
    store.clearBooking();
  });

  it('starts with the complete initial state', () => {
    expect(getState(store)).toEqual(initialBookingState);
    expect(store.hasActiveBooking()).toBe(false);
    expect(store.canContinueToSummary()).toBe(false);
  });

  it('initializes a booking with a hotel', () => {
    store.initializeBooking(hotel);

    expect(store.hotel()).toEqual(hotel);
    expect(store.hasActiveBooking()).toBe(true);
  });

  it('keeps booking data when the same hotel is initialized again', () => {
    store.initializeBooking(hotel);
    store.toggleRoom(roomOne);
    store.updateBookingFilters({
      checkIn: '2026-09-10',
      checkOut: '2026-09-12',
      adults: 3,
      childrenUnder5: 1,
    });

    store.initializeBooking({ ...hotel, name: 'Updated hotel name' });

    expect(store.hotel()?.name).toBe('Updated hotel name');
    expect(store.selectedRooms()).toEqual([roomOne]);
    expect(store.checkIn()).toBe('2026-09-10');
    expect(store.adults()).toBe(3);
  });

  it('clears rooms and filters when a different hotel is initialized', () => {
    store.initializeBooking(hotel);
    store.toggleRoom(roomOne);
    store.updateBookingFilters({
      checkIn: '2026-09-10',
      checkOut: '2026-09-12',
      adults: 8,
      childrenUnder5: 1,
    });

    store.initializeBooking({ ...hotel, id: 'hotel-2' });

    expect(store.hotel()?.id).toBe('hotel-2');
    expect(store.selectedRooms()).toEqual([]);
    expect(store.checkIn()).toBe('');
    expect(store.checkOut()).toBe('');
    expect(store.adults()).toBe(2);
    expect(store.childrenUnder5()).toBe(0);
  });

  it('selects one room', () => {
    store.toggleRoom(roomOne);
    expect(store.selectedRooms()).toEqual([roomOne]);
  });

  it('selects multiple rooms', () => {
    store.toggleRoom(roomOne);
    store.toggleRoom(roomTwo);
    expect(store.selectedRooms()).toEqual([roomOne, roomTwo]);
  });

  it('removes a selected room', () => {
    store.setSelectedRooms([roomOne, roomTwo]);
    store.toggleRoom(roomOne);
    expect(store.selectedRooms()).toEqual([roomTwo]);
  });

  it('does not allow duplicate rooms', () => {
    store.setSelectedRooms([roomOne, roomOne, roomTwo]);
    expect(store.selectedRooms()).toEqual([roomOne, roomTwo]);
  });

  it('updates dates', () => {
    store.updateDates('2026-10-01', '2026-10-04');
    expect(store.checkIn()).toBe('2026-10-01');
    expect(store.checkOut()).toBe('2026-10-04');
  });

  it('updates adults and children under five', () => {
    store.updateGuests(8, 2);
    expect(store.adults()).toBe(8);
    expect(store.childrenUnder5()).toBe(2);
  });

  it('calculates the number of nights without local timezone conversion', () => {
    store.updateDates('2026-03-07', '2026-03-10');
    expect(store.nightsCount()).toBe(3);
    expect(store.hasValidDates()).toBe(true);
  });

  it('returns zero nights for empty dates', () => {
    store.updateDates('', '');
    expect(store.nightsCount()).toBe(0);
  });

  it('returns zero nights when check-out is not after check-in', () => {
    store.updateDates('2026-10-10', '2026-10-09');
    expect(store.nightsCount()).toBe(0);

    store.updateDates('2026-10-10', '2026-10-10');
    expect(store.nightsCount()).toBe(0);
  });

  it('sums the selected room prices per night', () => {
    store.setSelectedRooms([roomOne, roomTwo]);
    expect(store.pricePerNight()).toBe(300.35);
  });

  it('calculates the room cost for all valid nights', () => {
    store.setSelectedRooms([roomOne, roomTwo]);
    store.updateDates('2026-10-01', '2026-10-04');
    expect(store.roomCost()).toBe(901.05);
  });

  it('applies a 2 percent discount for children under five', () => {
    store.updateGuests(2, 1);
    expect(store.discountPercentage()).toBe(2);
    expect(store.applicablePromotion()?.type).toBe('children_under_5');
  });

  it('applies a 5 percent discount for groups with at least eight adults', () => {
    store.updateGuests(8, 0);
    expect(store.discountPercentage()).toBe(5);
    expect(store.applicablePromotion()?.type).toBe('group');
  });

  it('applies a 10 percent discount for an overlapping holiday promotion', () => {
    store.initializeBooking(holidayHotel);
    store.updateDates('2026-12-18', '2026-12-22');
    expect(store.discountPercentage()).toBe(10);
    expect(store.applicablePromotion()).toEqual({
      type: 'holiday',
      name: 'Christmas',
      percentage: 10,
    });
  });

  it('chooses only the largest applicable discount', () => {
    store.initializeBooking(holidayHotel);
    store.updateDates('2026-12-20', '2026-12-24');
    store.updateGuests(8, 1);
    expect(store.discountPercentage()).toBe(10);
    expect(store.applicablePromotion()?.type).toBe('holiday');
  });

  it('uses no discount when no promotion rule applies', () => {
    store.initializeBooking(holidayHotel);
    store.updateDates('2026-11-01', '2026-11-03');
    store.updateGuests(2, 0);
    expect(store.applicablePromotion()).toBeNull();
    expect(store.discountPercentage()).toBe(0);
    expect(store.discountAmount()).toBe(0);
  });

  it('adds fees only when rooms and dates are valid', () => {
    store.setSelectedRooms([roomOne]);
    expect(store.cleaningFee()).toBe(0);
    expect(store.serviceFee()).toBe(0);

    store.updateDates('2026-10-01', '2026-10-02');
    expect(store.cleaningFee()).toBe(150);
    expect(store.serviceFee()).toBe(303);
  });

  it('calculates discount and final cost with currency rounding', () => {
    store.setSelectedRooms([roomOne, roomTwo]);
    store.updateDates('2026-10-01', '2026-10-04');
    store.updateGuests(8, 0);

    expect(store.subtotalBeforeDiscount()).toBe(1354.05);
    expect(store.discountAmount()).toBe(45.05);
    expect(store.finalCost()).toBe(1309);
  });

  it('allows continuing only with a hotel, rooms, valid dates and valid guests', () => {
    store.initializeBooking(hotel);
    store.setSelectedRooms([roomOne]);
    store.updateDates('2026-10-01', '2026-10-02');
    expect(store.canContinueToSummary()).toBe(true);

    store.updateGuests(0, 0);
    expect(store.canContinueToSummary()).toBe(false);
  });

  it('restores exactly the initial state with clearBooking', () => {
    store.initializeBooking(holidayHotel);
    store.setSelectedRooms([roomOne]);
    store.updateBookingFilters({
      checkIn: '2026-12-20',
      checkOut: '2026-12-22',
      adults: 8,
      childrenUnder5: 1,
    });

    store.clearBooking();

    expect(getState(store)).toEqual(initialBookingState);
    expect(store.finalCost()).toBe(0);
  });

  it('keeps the root state after a consuming component is destroyed', () => {
    const fixture = TestBed.createComponent(BookingStoreConsumer);
    fixture.componentInstance.store.initializeBooking(hotel);
    fixture.componentInstance.store.setSelectedRooms([roomOne]);

    fixture.destroy();

    expect(TestBed.inject(BookingStore).hotel()).toEqual(hotel);
    expect(TestBed.inject(BookingStore).selectedRooms()).toEqual([roomOne]);
  });

  it('keeps all derived values outside the base state', () => {
    const filtersWithCalculatedValue = {
      checkIn: '2026-10-01',
      checkOut: '2026-10-02',
      adults: 2,
      childrenUnder5: 0,
      finalCost: 999,
    };
    store.updateBookingFilters(filtersWithCalculatedValue);

    expect(Object.keys(getState(store)).sort()).toEqual(
      ['hotel', 'selectedRooms', 'checkIn', 'checkOut', 'adults', 'childrenUnder5', 'submissionStatus', 'submissionError', 'confirmedReservation'].sort(),
    );
  });
});
