
import { inject } from '@angular/core';
import {
  CanActivateFn,
  Router
} from '@angular/router';

import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {

  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated() && auth.getUser()) {
    return true;
  }

  return router.createUrlTree(['/login']);
};

export const adminGuard: CanActivateFn = () => {

  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  if (auth.getRole() === 'Admin') {
    return true;
  }

  if (auth.getRole() === 'Faculty') return router.createUrlTree(['/faculty']);

  if (auth.getRole() === 'Student') {
    return router.createUrlTree(['/student-portal']);
  }

  return router.createUrlTree(['/login']);
};

export const studentGuard: CanActivateFn = () => {

  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  if (auth.getRole() === 'Student') {
    return true;
  }

  if (auth.getRole() === 'Admin') {
    return router.createUrlTree(['/dashboard']);
  }

  return router.createUrlTree(['/login']);
};

export const facultyGuard: CanActivateFn = () => inject(AuthService).getRole() === 'Faculty' || inject(Router).createUrlTree(['/login']);
