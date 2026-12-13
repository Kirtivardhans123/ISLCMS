
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {

  email = '';
  password = '';
  showPassword = false;
  isLoading = false;
  error = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  onSubmit() {

    if (!this.email.trim() || !this.password) {
      this.error = 'Please enter email and password';
      return;
    }

    this.isLoading = true;
    this.error = '';

    this.authService.login({
      email: this.email.trim(),
      password: this.password
    }).subscribe({

      next: () => {

        this.isLoading = false;

        const role = this.authService.getRole();

        if (role === 'Faculty') {
          this.router.navigate(['/faculty']);
        } else if (role === 'Student') {
          this.router.navigate(['/student-portal']);
        } else if (role === 'Admin') {
          this.router.navigate(['/dashboard']);
        } else {
          this.authService.logout();
          this.error = 'No portal is configured for this role.';
        }

      },

      error: (err) => {
        this.isLoading = false;
        this.error =
          err.error?.message || 'Login failed';
      }

    });
  }
}
