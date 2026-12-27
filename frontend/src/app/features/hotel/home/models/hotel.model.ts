export type PromotionScope = 'global' | 'local';

export interface Promotion {
  name: string;
  scope: PromotionScope;
  startDate: string;
  endDate: string;
}

export interface HotelHost {
  name: string;
  avatarUrl?: string;
  bio?: string;
  isSuperhost: boolean;
}

export interface Hotel {
  id: string;
  imageUrl: string;
  location: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  title: string;
  dateRange: string;
  price: number;
  rating: number;
  badge?: string;
  categories?: string[];
  description?: string;
  host?: HotelHost;
  cancellationPolicy?: string;
  promotions?: Promotion[];
  rooms?: Room[];
}

export type RoomType = 'standard' | 'luxury' | 'suite' | 'family' | 'executive';

export interface Room {
  type: RoomType;
  id: string;
  name: string;
  description: string;
  adultsCapacity: number;
  childrenCapacity: number;
  price: number;
}
