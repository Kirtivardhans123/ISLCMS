import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { HttpClient, HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, exhaustMap, filter, fromEvent, merge, tap, timer } from 'rxjs';
import { AuthService } from './services/auth.service';
import { routes } from './app.routes';

export const sessionInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/') || req.url.startsWith('/api/auth/')) return next(req);
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.getToken();
  if (!token) return next(req);
  return next(req.clone({ setHeaders: { Authorization: 'Bearer ' + token } })).pipe(
    tap({ error: err => {
      const revoked = err.status === 401 ||
        (err.status === 403 && err.error?.code === 'ACCOUNT_DISABLED');
      // An older request must never sign out a newer session.
      if (revoked && auth.getToken() === token) {
        auth.logout();
        void router.navigateByUrl('/login', { replaceUrl: true });
      }
    } })
  );
};

function watchSession() {
  const auth = inject(AuthService);
  const http = inject(HttpClient);
  const router = inject(Router);
  fromEvent<StorageEvent>(window, 'storage').pipe(
    filter(event => event.key === 'token' && !!auth.getUser()),
    takeUntilDestroyed()
  ).subscribe(() => {
    if (!auth.getToken()) {
      void router.navigateByUrl('/login', { replaceUrl: true });
    } else {
      window.location.reload();
    }
  });
  merge(timer(0, 30000), fromEvent(document, 'visibilitychange'), fromEvent(window, 'focus')).pipe(
    filter(() => !document.hidden && auth.isAuthenticated()),
    exhaustMap(() => http.get('/api/session', { timeout: 15000 }).pipe(catchError(() => EMPTY))),
    takeUntilDestroyed()
  ).subscribe();
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([sessionInterceptor])),
    provideRouter(routes),
    provideAppInitializer(watchSession)
  ]
};
