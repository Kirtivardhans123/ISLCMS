import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([(req, next) => {
      if (!req.url.startsWith('/api/') || req.url.startsWith('/api/auth/')) return next(req);
      const token = localStorage.getItem('token');
      return next(token ? req.clone({ setHeaders: { Authorization: 'Bearer ' + token } }) : req);
    }])),
    provideRouter(routes)
  ]
};
