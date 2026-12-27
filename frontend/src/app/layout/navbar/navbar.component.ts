import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  inject,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faBars,
  faClipboardList,
  faCompass,
  faCreditCard,
  faGaugeHigh,
  faHeart,
  faHome,
  faHouseUser,
  faLock,
  faRightFromBracket,
  faSearch,
  faSuitcaseRolling,
  faUser,
  faUserCircle,
} from '@fortawesome/free-solid-svg-icons';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, FontAwesomeModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly locationControl = new FormControl('', { nonNullable: true });
  readonly isAuthenticated = this.authService.isAuthenticated;
  readonly isAdmin = this.authService.isAdmin;
  readonly faClipboardList = faClipboardList;
  readonly faCompass = faCompass;
  readonly faSearch = faSearch;
  readonly faBars = faBars;
  readonly faUserCircle = faUserCircle;
  readonly faHome = faHome;
  readonly faHeart = faHeart;
  readonly faHouseUser = faHouseUser;
  readonly faUser = faUser;
  readonly faLock = faLock;
  readonly faCreditCard = faCreditCard;
  readonly faSuitcaseRolling = faSuitcaseRolling;
  readonly faGaugeHigh = faGaugeHigh;
  readonly faRightFromBracket = faRightFromBracket;
  isMenuOpen = false;

  ngOnInit(): void {
    if (this.authService.getAccessToken() && !this.authService.hasValidAccessToken()) {
      this.authService
        .refreshAccessToken()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          error: () => this.authService.clearSession(),
        });
    }
    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const city = params['city'] ?? params['location'] ?? '';
      if (city !== this.locationControl.value) {
        this.locationControl.setValue(city, { emitEvent: false });
      }
    });
  }

  @HostListener('document:keydown.escape')
  closeMenuFromKeyboard(): void {
    this.closeMenu();
  }

  search(): void {
    const city = this.locationControl.value.trim();
    void this.router.navigate(['/search'], { queryParams: city ? { city } : {} });
  }

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }

  closeMenu(): void {
    this.isMenuOpen = false;
  }

  navigateTo(path: string): void {
    this.closeMenu();
    void this.router.navigateByUrl(path);
  }

  logout(): void {
    this.authService
      .logout()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.finishLogout(),
        error: () => this.finishLogout(),
      });
  }

  private finishLogout(): void {
    this.closeMenu();
    void this.router.navigateByUrl('/home');
  }
}
