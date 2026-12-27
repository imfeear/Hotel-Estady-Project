import { Component } from '@angular/core';
import { RegisterCardComponent } from './components/register-card/register-card';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [RegisterCardComponent],
  templateUrl: './register-page.html',
  styleUrl: '../auth-page.css',
})
export class RegisterPageComponent {}
