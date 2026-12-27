import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { NavbarComponent } from './navbar.component';

describe('NavbarComponent', () => {
  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('shows login and registration actions when unauthenticated', () => {
    const fixture = TestBed.createComponent(NavbarComponent);
    fixture.detectChanges();

    const login = fixture.nativeElement.querySelector(
      '.navbar__auth-button--login',
    ) as HTMLAnchorElement;
    const register = fixture.nativeElement.querySelector(
      '.navbar__auth-button--register',
    ) as HTMLAnchorElement;

    expect(login.textContent?.trim()).toBe('Entrar');
    expect(login.getAttribute('href')).toBe('/login');
    expect(register.textContent?.trim()).toBe('Cadastre-se');
    expect(register.getAttribute('href')).toBe('/register');
    expect(fixture.nativeElement.querySelector('.navbar__user-menu')).toBeNull();
    const hostLink = fixture.nativeElement.querySelector('.navbar__host-link') as HTMLAnchorElement;
    expect(hostLink.textContent?.trim()).toBe('Cadastre seu hotel');
    expect(hostLink.getAttribute('href')).toBe('/host/hotel/new');
  });

  it('shows the account menu instead of guest actions when authenticated', () => {
    const payload = btoa(
      JSON.stringify({ role: 'admin', exp: Math.floor(Date.now() / 1000) + 60 }),
    );
    localStorage.setItem('access_token', `header.${payload}.signature`);

    const fixture = TestBed.createComponent(NavbarComponent);
    fixture.detectChanges();

    const toggle = fixture.nativeElement.querySelector('.navbar__user-menu') as HTMLButtonElement;

    expect(fixture.nativeElement.querySelector('.navbar__guest-actions')).toBeNull();
    expect(fixture.nativeElement.querySelector('.navbar__host-link')).toBeTruthy();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    toggle.click();
    fixture.detectChanges();

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(fixture.nativeElement.querySelector('#navbar-dropdown')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.navbar__dropdown-item--admin')).toBeTruthy();
  });
});
