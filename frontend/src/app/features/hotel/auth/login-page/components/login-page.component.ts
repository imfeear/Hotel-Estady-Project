import { Component } from '@angular/core';
import { LoginCardComponent } from './login-card/login-card.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [LoginCardComponent],
  templateUrl: './login-page.component.html',
  styleUrl: '../../auth-page.css',
})
export class LoginPageComponent {}
