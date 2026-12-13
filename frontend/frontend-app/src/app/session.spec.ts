import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { sessionInterceptor } from './app.config';
import { AuthService } from './services/auth.service';

describe('Session revocation', () => {
  for (const [status, code, shouldLogout, changed] of [
    [403, 'ACCOUNT_DISABLED', true, false],
    [403, 'ACCESS_DENIED', false, false],
    [401, '', true, false],
    [401, '', false, true],
    [500, '', false, false]
  ] as const) {
    it('handles ' + status + ' ' + code + ' changed token ' + changed, () => {
      let token = 'first';
      let redirect = '';
      TestBed.configureTestingModule({ providers: [
        provideHttpClient(withInterceptors([sessionInterceptor])), provideHttpClientTesting(),
        { provide: AuthService, useValue: { getToken: () => token, logout: () => token = '' } },
        { provide: Router, useValue: { navigateByUrl: (url: string) => redirect = url } }
      ] });
      TestBed.inject(HttpClient).get('/api/session').subscribe({error: () => {}});
      const request = TestBed.inject(HttpTestingController).expectOne('/api/session');
      if (changed) token = 'second';
      request.flush({code}, {status, statusText: 'Error'});
      expect(redirect).toBe(shouldLogout ? '/login' : '');
      expect(token).toBe(shouldLogout ? '' : changed ? 'second' : 'first');
    });
  }
});
