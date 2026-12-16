import { Routes } from '@angular/router';

export const chatRoutes: Routes = [
  {
    path: '',
    title: 'Ask a question | Crime AI-Assisted Business Analyst',
    loadComponent: () => import('./containers/chat/chat.container').then((c) => c.ChatContainer)
  }
];
