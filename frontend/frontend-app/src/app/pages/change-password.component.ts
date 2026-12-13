
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  StudentPortalService
} from '../services/student-portal.service';

import {
  AuthService
} from '../services/auth.service';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.css']
})
export class ChangePasswordComponent {

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';

  showPassword = false;
  loading = false;
  errorMessage = '';

  constructor(
    private portalService: StudentPortalService,
    private authService: AuthService,
    private router: Router
  ) {}

  get passwordsMatch(): boolean {
    return (
      this.newPassword.length > 0 &&
      this.newPassword === this.confirmPassword
    );
  }

  get validLength(): boolean {
    return (
      this.newPassword.length >= 12 &&
      new TextEncoder().encode(this.newPassword).length <= 72
    );
  }

  changePassword(): void {
    if (this.loading) return;

    this.errorMessage = '';

    if (!this.currentPassword) {
      this.errorMessage = 'Enter your current password';
      return;
    }

    if (!this.validLength) {
      this.errorMessage = 'Password requires at least 12 characters and at most 72 bytes';
      return;
    }

    if (!this.passwordsMatch) {
      this.errorMessage = 'Passwords do not match';
      return;
    }

    this.loading = true;

    this.portalService.changePassword(
      this.currentPassword,
      this.newPassword
    ).subscribe({
      next: response => {
        this.loading = false;

        this.currentPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';

        this.authService.logout();

        window.alert(response.message);

        this.router.navigate(['/login']);
      },

      error: err => {
        this.loading = false;

        this.errorMessage =
          err.error?.message || 'Password change failed';
      }
    });
  }

  goBack(): void {
    this.router.navigate([this.authService.getRole() === 'Faculty' ? '/faculty' : '/student-portal']);
  }
}
