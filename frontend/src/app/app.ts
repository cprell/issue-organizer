import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastHost } from './toast/toast-host/toast-host';

@Component({
  imports: [RouterOutlet, ToastHost],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
