import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';

import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';

import { CommonModule } from '@angular/common';

import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faGoogle } from '@fortawesome/free-brands-svg-icons';
import { faEye, faCompass } from '@fortawesome/free-solid-svg-icons';

import { finalize } from 'rxjs';

import { AuthService, LoginCredentials } from '../../../../../../core/services/auth.service';

@Component({
  selector: 'app-login-card',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FontAwesomeModule, RouterLink],
  templateUrl: './login-card.component.html',
  styleUrls: ['./login-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginCardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  loginForm!: FormGroup;

  readonly isSubmitting = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly faGoogle = faGoogle;
  readonly faEye = faEye;
  readonly faCompass = faCompass;

  get returnUrl(): string {
    return this.route.snapshot.queryParamMap.get('returnUrl') ?? '/home';
  }

  ngOnInit(): void {
    this.initForm();

    const registered = this.route.snapshot.queryParamMap.get('registered');

    if (registered === 'true') {
      this.successMessage.set('Cadastro realizado com sucesso. Agora você já pode entrar.');
    }
  }

  private initForm(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  onLogin(): void {
    this.serverError.set(null);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const formValue = this.loginForm.getRawValue() as LoginCredentials;

    const credentials: LoginCredentials = {
      email: formValue.email.trim().toLowerCase(),
      password: formValue.password,
    };

    this.isSubmitting.set(true);

    this.authService
      .login(credentials)
      .pipe(
        finalize(() => {
          this.isSubmitting.set(false);
        }),
      )
      .subscribe({
        next: () => {
          void this.router.navigateByUrl(this.returnUrl);
        },

        error: (error: unknown) => {
          const message = this.authService.getErrorMessage(error, 'login');

          this.serverError.set(message);
        },
      });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.loginForm.get(fieldName);

    return !!field && field.invalid && (field.dirty || field.touched);
  }

  hasFieldError(fieldName: string, errorName: string): boolean {
    return this.isFieldInvalid(fieldName) && !!this.loginForm.get(fieldName)?.hasError(errorName);
  }
}
