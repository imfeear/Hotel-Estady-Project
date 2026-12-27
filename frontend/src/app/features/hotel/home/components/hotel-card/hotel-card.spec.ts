import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Hotel } from '../../models/hotel.model';

import { HotelCardComponent } from './hotel-card';

describe('HotelCard', () => {
  let component: HotelCardComponent;
  let fixture: ComponentFixture<HotelCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HotelCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HotelCardComponent);
    component = fixture.componentInstance;
    component.hotel = {
      id: 'hotel-1',
      imageUrl: 'hotel.jpg',
      location: 'Recife, PE',
      city: 'Recife',
      country: 'Brasil',
      latitude: -8.05,
      longitude: -34.9,
      title: 'Hotel de teste',
      dateRange: 'Ano inteiro',
      price: 300,
      rating: 4.8,
    } satisfies Hotel;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
