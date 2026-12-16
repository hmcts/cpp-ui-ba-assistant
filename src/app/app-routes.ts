import { Routes } from '@angular/router';

export const appRoutes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/chat/chat.routes').then((r) => r.chatRoutes)
  },
  { path: '**', redirectTo: '' }
];
