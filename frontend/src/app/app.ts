import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { GlobalNotificationComponent } from './layout/global-notification/global-notification.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, GlobalNotificationComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
