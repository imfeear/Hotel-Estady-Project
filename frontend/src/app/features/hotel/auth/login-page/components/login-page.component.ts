import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faCompass } from '@fortawesome/free-solid-svg-icons';
import { LoginCardComponent } from './login-card/login-card.component';

@Component({
  selector: 'app-login-page',
  standalone: true, // Adicione standalone
  imports: [CommonModule, FontAwesomeModule, LoginCardComponent],
  templateUrl: './login-page.component.html',
  styleUrls: ['./login-page.component.scss'],
})
export class LoginPageComponent {
  readonly faCompass = faCompass;

  constructor() {
    // Como este é o componente pai de layout (Container),
    // a classe pode permanecer limpa. Toda a lógica de estado
    // do formulário de login está encapsulada no LoginCardComponent.
  }
}
