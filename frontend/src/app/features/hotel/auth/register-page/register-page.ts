import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faCompass, faGlobe, faShareNodes } from '@fortawesome/free-solid-svg-icons';
import { RegisterCardComponent } from './components/register-card/register-card';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [CommonModule, FontAwesomeModule, RegisterCardComponent],
  templateUrl: './register-page.html',
  styleUrls: ['./register-page.css'],
})
export class RegisterPageComponent {
  faCompass = faCompass;
  faGlobe = faGlobe;
  faShareNodes = faShareNodes;
}
