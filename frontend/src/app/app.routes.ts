import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'board' },
  {
    path: 'board',
    title: 'Board',
    // Lazy loading: the board code is downloaded only when this route is opened.
    loadComponent: () => import('./board/board-page/board-page').then((m) => m.BoardPage),
  },
];
