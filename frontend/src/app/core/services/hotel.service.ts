import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  Hotel,
  PromotionScope,
  Room,
  RoomType,
} from '../../features/hotel/home/models/hotel.model';

interface HotelApiResponse {
  data: HotelApiModel;
}
interface HotelsApiResponse {
  data: HotelApiModel[];
}
interface HotelApiModel {
  _id: string;
  name: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  imageUrl: string;
  dateRange: string;
  price: number;
  rating: number;
  description?: string;
  host?: HotelHostApiModel;
  badge?: string;
  categories?: string[];
  cancellationPolicy?: string;
  activePromotions?: PromotionApiModel[];
  rooms?: RoomApiModel[];
}
interface HotelHostApiModel {
  name: string;
  avatarUrl?: string;
  bio?: string;
  isSuperhost?: boolean;
}
interface PromotionApiModel {
  name: string;
  scope: PromotionScope;
  startDate: string;
  endDate: string;
}
interface RoomApiModel {
  type?: RoomType;
  _id?: string;
  id?: string;
  name: string;
  description: string;
  adultsCapacity: number;
  childrenCapacity: number;
  price: number;
}
export interface HotelApplication {
  id: string;
  status: 'pending' | 'approved' | 'rejected';
  hotel: {
    name: string;
    description: string;
    city: string;
    country: string;
    imageUrl: string;
    price: number;
    categories?: string[];
    rooms?: Array<{ name: string; price: number }>;
  };
  createdAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
  hotelId?: string;
  applicantId?: string;
  applicantEmail?: string;
}

interface HotelApplicationsApiResponse {
  data: HotelApplication[];
}

interface HotelApplicationApiResponse {
  data: HotelApplication;
}

export interface HotelFilters {
  city?: string;
  category?: string;
  location?: string;
  checkIn?: string;
  checkOut?: string;
  price?: string | number;
  minPrice?: string | number;
  maxPrice?: string | number;
  guests?: string | number;
}

const LEGACY_CITY_COORDINATES: Record<string, [number, number]> = {
  Recife: [-8.0631, -34.8711],
  Ipojuca: [-8.5011, -35.0058],
  Salvador: [-12.9714, -38.5014],
  'Rio de Janeiro': [-22.9711, -43.1822],
  Gramado: [-29.3788, -50.8738],
  'São Paulo': [-23.5614, -46.6559],
};

@Injectable()
export class HotelService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = '/api/hotels';

  findOne(id: string): Observable<Hotel> {
    return this.http
      .get<HotelApiResponse>(`${this.API_URL}/${id}`)
      .pipe(map((response) => this.mapHotel(response.data)));
  }

  getHotels(filters: HotelFilters = {}): Observable<Hotel[]> {
    let params = new HttpParams();
    if (filters.city) params = params.set('city', filters.city);
    if (filters.category) params = params.set('category', filters.category);
    if (filters.location) params = params.set('location', filters.location);
    if (filters.checkIn) params = params.set('checkIn', filters.checkIn);
    if (filters.checkOut) params = params.set('checkOut', filters.checkOut);
    if (filters.price) params = params.set('price', filters.price);
    if (filters.minPrice !== undefined && filters.minPrice !== '')
      params = params.set('minPrice', filters.minPrice);
    if (filters.maxPrice !== undefined && filters.maxPrice !== '')
      params = params.set('maxPrice', filters.maxPrice);
    if (filters.guests) params = params.set('guests', filters.guests);
    return this.http
      .get<HotelsApiResponse>(this.API_URL, { params })
      .pipe(map((response) => response.data.map((hotel) => this.mapHotel(hotel))));
  }

  private mapHotel(hotel: HotelApiModel): Hotel {
    const [fallbackLatitude, fallbackLongitude] = LEGACY_CITY_COORDINATES[hotel.city] ?? [0, 0];
    return {
      id: hotel._id,
      title: hotel.name,
      location: `${hotel.city}, ${hotel.country}`,
      city: hotel.city,
      country: hotel.country,
      latitude: hotel.latitude ?? fallbackLatitude,
      longitude: hotel.longitude ?? fallbackLongitude,
      description: hotel.description,
      host: hotel.host
        ? {
            name: hotel.host.name,
            avatarUrl: hotel.host.avatarUrl,
            bio: hotel.host.bio,
            isSuperhost: hotel.host.isSuperhost ?? false,
          }
        : undefined,
      imageUrl: hotel.imageUrl,
      dateRange: hotel.dateRange,
      price: hotel.price,
      rating: hotel.rating,
      badge: hotel.badge,
      categories: hotel.categories ?? [],
      cancellationPolicy: hotel.cancellationPolicy,
      promotions: (hotel.activePromotions ?? []).map((promotion) => ({ ...promotion })),
      rooms: (hotel.rooms ?? []).map((room, index) => this.mapRoom(room, index)),
    };
  }

  private mapRoom(room: RoomApiModel, index: number): Room {
    return {
      type: room.type ?? 'standard',
      id: room._id ?? room.id ?? `room-fallback-${index}`,
      name: room.name,
      description: room.description,
      adultsCapacity: room.adultsCapacity,
      childrenCapacity: room.childrenCapacity,
      price: room.price,
    };
  }

  createHotel(hotelData: unknown): Observable<Hotel> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : '';
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http
      .post<{ data: HotelApiModel }>(this.API_URL, hotelData, { headers })
      .pipe(map((response) => this.mapHotel(response.data)));
  }

  getMyHotelApplications(): Observable<HotelApplication[]> {
    return this.http
      .get<HotelApplicationsApiResponse>('/api/hotel-applications/mine')
      .pipe(map((response) => response.data));
  }

  getHotelApplications(): Observable<HotelApplication[]> {
    return this.http
      .get<HotelApplicationsApiResponse>('/api/hotel-applications')
      .pipe(map((response) => response.data));
  }

  approveHotelApplication(id: string): Observable<HotelApplication> {
    return this.http
      .patch<HotelApplicationApiResponse>('/api/hotel-applications/' + id + '/approve', {})
      .pipe(map((response) => response.data));
  }

  rejectHotelApplication(id: string, reason: string): Observable<HotelApplication> {
    return this.http
      .patch<HotelApplicationApiResponse>('/api/hotel-applications/' + id + '/reject', { reason })
      .pipe(map((response) => response.data));
  }

  uploadHotelImage(file: File): Observable<string> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http
      .post<{ data: { url: string } }>('/api/uploads/hotel-images', formData)
      .pipe(map((response) => response.data.url));
  }

  submitHotelApplication(hotelData: unknown): Observable<{ id: string; status: string }> {
    return this.http
      .post<{ data: { id: string; status: string } }>('/api/hotel-applications', hotelData)
      .pipe(map((response) => response.data));
  }

  updateHotel(id: string, hotelData: unknown): Observable<Hotel> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : '';
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http
      .put<{ data: HotelApiModel }>(`${this.API_URL}/${id}`, hotelData, { headers })
      .pipe(map((response) => this.mapHotel(response.data)));
  }

  deleteHotel(id: string): Observable<void> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : '';
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http.delete<void>(`${this.API_URL}/${id}`, { headers });
  }
}
