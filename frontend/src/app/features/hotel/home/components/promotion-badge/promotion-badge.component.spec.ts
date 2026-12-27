import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PromotionBadgeComponent } from './promotion-badge.component';

describe('PromotionBadgeComponent', () => {
  let component: PromotionBadgeComponent;
  let fixture: ComponentFixture<PromotionBadgeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PromotionBadgeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PromotionBadgeComponent);
    component = fixture.componentInstance;
    component.promotion = {
      name: 'Holiday',
      scope: 'global',
      startDate: '2026-12-20',
      endDate: '2026-12-31',
    };
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
