export type ReservationHistoryStatus =
  'pending' | 'confirmed' | 'cancelled' | 'in_progress' | 'finished';

export interface ReservationHistoryItem {
  _id: string;
  hotelId: string;
  roomIds: string[];
  checkIn: string;
  checkOut: string;
  adultsCount: number;
  childrenUnder5Count: number;
  status: ReservationHistoryStatus;
  roomCost: number;
  cleaningFee: number;
  serviceFee: number;
  appliedPromotion: string | null;
  appliedPromotionPercentage: number;
  discountAmount: number;
  finalCost: number;
  confirmedAt?: string;
  cancelledAt?: string;
  actualCheckInAt?: string;
  actualCheckOutAt?: string;
  createdAt: string;
  updatedAt: string;
}
