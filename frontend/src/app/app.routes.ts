import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'projects' },
  {
    path: 'projects',
    title: 'Projekte',
    // Lazy loading: the page code is downloaded only when its route is opened.
    loadComponent: () =>
      import('./projects/projects-page/projects-page').then((m) => m.ProjectsPage),
  },
  {
    // :boardId reaches BoardPage as its input boardId (withComponentInputBinding).
    path: 'projects/:boardId',
    title: 'Board',
    loadComponent: () => import('./board/board-page/board-page').then((m) => m.BoardPage),
  },
  // The old address /board and every unknown one lead to the overview.
  { path: '**', redirectTo: 'projects' },
];
