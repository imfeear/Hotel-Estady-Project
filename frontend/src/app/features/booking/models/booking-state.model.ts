import { Promotion, Room } from '../../hotel/home/models/hotel.model';

export interface BookingHotel {
  id: string;
  name: string;
  location: string;
  imageUrl: string;
  cancellationPolicy: string;
  promotions: Promotion[];
}

export interface BookingFilters {
  checkIn: string;
  checkOut: string;
  adults: number;
  childrenUnder5: number;
}

export type BookingSubmissionStatus = 'idle' | 'loading' | 'success' | 'error';

export interface BookingConfirmation {
  _id: string;
  confirmationCode?: string;
  hotelId: string;
  roomIds: string[];
  checkIn: string;
  checkOut: string;
  adultsCount: number;
  childrenUnder5Count: number;
  status: 'confirmed';
  roomCost: number;
  cleaningFee: number;
  serviceFee: number;
  appliedPromotion: string | null;
  appliedPromotionPercentage: number;
  discountAmount: number;
  finalCost: number;
  confirmedAt: string;
}

export interface BookingState extends BookingFilters {
  hotel: BookingHotel | null;
  selectedRooms: Room[];
  submissionStatus: BookingSubmissionStatus;
  submissionError: string | null;
  confirmedReservation: BookingConfirmation | null;
}

export type BookingPromotionType = 'children_under_5' | 'group' | 'holiday';

export interface ApplicableBookingPromotion {
  type: BookingPromotionType;
  name: string;
  percentage: number;
}
