import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoginCardComponent } from './login-card.component';
import { ReactiveFormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';

describe('LoginCardComponent', () => {
  let component: LoginCardComponent;
  let fixture: ComponentFixture<LoginCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        LoginCardComponent, // Importamos aqui por ser standalone
        ReactiveFormsModule,
        FontAwesomeModule,
      ],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize form as invalid', () => {
    expect(component.loginForm.valid).toBeFalsy();
  });

  it('should validate email field', () => {
    const emailControl = component.loginForm.get('email');

    // Inicia inválido
    expect(emailControl?.valid).toBeFalsy();

    // Email incorreto
    emailControl?.setValue('testesemarroba.com');
    expect(emailControl?.valid).toBeFalsy();

    // Email correto
    emailControl?.setValue('name@example.com');
    expect(emailControl?.valid).toBeTruthy();
  });

  it('should validate password minimum length', () => {
    const passwordControl = component.loginForm.get('password');

    // Menor que 6 caracteres
    passwordControl?.setValue('12345');
    expect(passwordControl?.valid).toBeFalsy();

    // 6 caracteres ou mais
    passwordControl?.setValue('123456');
    expect(passwordControl?.valid).toBeTruthy();
  });
});
