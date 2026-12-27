import { Component, OnInit, inject, signal } from '@angular/core';

import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';

import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faGoogle, faFacebook, faApple } from '@fortawesome/free-brands-svg-icons';

import { faEye } from '@fortawesome/free-solid-svg-icons';
import { finalize } from 'rxjs';

import { AuthService, RegisterData } from '../../../../../../core/services/auth.service';

@Component({
  selector: 'app-register-card',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FontAwesomeModule, RouterModule],
  templateUrl: './register-card.html',
  styleUrls: ['./register-card.css'],
})
export class RegisterCardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  registerForm!: FormGroup;

  readonly isSubmitting = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly faGoogle = faGoogle;
  readonly faFacebook = faFacebook;
  readonly faApple = faApple;
  readonly faEye = faEye;

  get returnUrl(): string {
    return this.route.snapshot.queryParamMap.get('returnUrl') ?? '/home';
  }

  ngOnInit(): void {
    this.initForm();
  }

  private initForm(): void {
    this.registerForm = this.fb.group({
      firstName: ['', Validators.required],

      lastName: ['', Validators.required],

      email: ['', [Validators.required, Validators.email]],

      password: ['', [Validators.required, Validators.minLength(6)]],

      marketingConsent: [false],
    });
  }

  onRegister(): void {
    this.serverError.set(null);

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { firstName, lastName, email, password } = this.registerForm.getRawValue() as {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
    };

    const data: RegisterData = {
      name: `${firstName.trim()} ${lastName.trim()}`.trim(),
      email: email.trim().toLowerCase(),
      password,
    };

    this.isSubmitting.set(true);

    this.authService
      .register(data)
      .pipe(
        finalize(() => {
          this.isSubmitting.set(false);
        }),
      )
      .subscribe({
        next: () => {
          void this.router.navigate(['/login'], {
            queryParams: {
              registered: 'true',
              returnUrl: this.returnUrl,
            },
          });
        },

        error: (error: unknown) => {
          const message = this.authService.getErrorMessage(error, 'register');

          this.serverError.set(message);
        },
      });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.registerForm.get(fieldName);

    return !!field && field.invalid && (field.dirty || field.touched);
  }

  hasFieldError(fieldName: string, errorName: string): boolean {
    return (
      this.isFieldInvalid(fieldName) && !!this.registerForm.get(fieldName)?.hasError(errorName)
    );
  }
}
