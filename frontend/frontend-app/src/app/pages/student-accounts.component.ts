
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  StudentAccountService,
  StudentAccount,
  NewStudentAccount
} from '../services/student-account.service';

@Component({
  selector: 'app-student-accounts',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-accounts.component.html',
  styleUrls: ['./student-accounts.component.css']
})
export class StudentAccountsComponent implements OnInit {

  accounts: StudentAccount[] = [];

  activeTab = 'create';
  searchText = '';

  successMessage = '';
  errorMessage = '';

  loading = false;
  busy = false;
  showPassword = false;

  form: NewStudentAccount = this.emptyForm();

  confirmPassword = '';

  linkStudentId = '';
  linkPassword = '';
  linkConfirmPassword = '';

  selectedAccount: StudentAccount | null = null;

  resetPasswordValue = '';
  resetConfirmPassword = '';

  departments = [
    'Computer Applications',
    'Information Technology',
    'Computer Science',
    'Engineering',
    'Management',
    'Other'
  ];

  semesters = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  constructor(
    private accountService: StudentAccountService
  ) {}

  ngOnInit(): void {
    this.loadAccounts();
  }

  emptyForm(): NewStudentAccount {
    return {
      studentId: '',
      name: '',
      email: '',
      department: 'Computer Applications',
      currentSemester: 1,
      lifecycleStage: 'ENROLLED',
      password: ''
    };
  }

  get filteredAccounts(): StudentAccount[] {
    const search = this.searchText.toLowerCase().trim();

    return this.accounts.filter(account =>
      account.name.toLowerCase().includes(search) ||
      account.email.toLowerCase().includes(search) ||
      (account.studentId || '').toLowerCase().includes(search)
    );
  }

  get activeCount(): number {
    return this.accounts.filter(
      account => account.isActive !== false
    ).length;
  }

  get inactiveCount(): number {
    return this.accounts.length - this.activeCount;
  }

  clearMessages(): void {
    this.successMessage = '';
    this.errorMessage = '';
  }

  changeTab(tab: string): void {
    this.activeTab = tab;
    this.clearMessages();
    this.showPassword = false;

    this.form.password = '';
    this.confirmPassword = '';
    this.linkPassword = '';
    this.linkConfirmPassword = '';
  }

  loadAccounts(): void {
    this.loading = true;

    this.accountService.getAccounts().subscribe({
      next: accounts => {
        this.accounts = accounts;
        this.loading = false;
      },
      error: err => {
        this.errorMessage =
          err.error?.message || 'Failed to load accounts';
        this.loading = false;
      }
    });
  }

  validatePassword(password: string, confirm: string): boolean {
    if (
      password.length < 12 ||
      new TextEncoder().encode(password).length > 72
    ) {
      this.errorMessage =
        'Password requires at least 12 characters and at most 72 bytes';
      return false;
    }

    if (password !== confirm) {
      this.errorMessage = 'Passwords do not match';
      return false;
    }

    return true;
  }

  createStudent(): void {
    if (this.busy) return;

    this.clearMessages();

    if (
      !this.form.studentId.trim() ||
      !this.form.name.trim() ||
      !this.form.email.trim()
    ) {
      this.errorMessage = 'Please fill all required fields';
      return;
    }

    if (!this.validatePassword(
      this.form.password,
      this.confirmPassword
    )) return;

    this.busy = true;

    this.accountService.createAccount(this.form).subscribe({
      next: response => {
        this.successMessage = response.message;
        this.form = this.emptyForm();
        this.confirmPassword = '';
        this.showPassword = false;
        this.busy = false;
        this.loadAccounts();
      },
      error: err => {
        this.errorMessage =
          err.error?.message || 'Student creation failed';
        this.busy = false;
      }
    });
  }

  linkExistingStudent(): void {
    if (this.busy) return;

    this.clearMessages();

    if (!this.linkStudentId.trim()) {
      this.errorMessage = 'Student ID is required';
      return;
    }

    if (!this.validatePassword(
      this.linkPassword,
      this.linkConfirmPassword
    )) return;

    this.busy = true;

    this.accountService.linkAccount(
      this.linkStudentId,
      this.linkPassword
    ).subscribe({
      next: response => {
        this.successMessage = response.message;
        this.linkStudentId = '';
        this.linkPassword = '';
        this.linkConfirmPassword = '';
        this.busy = false;
        this.loadAccounts();
      },
      error: err => {
        this.errorMessage =
          err.error?.message || 'Account linking failed';
        this.busy = false;
      }
    });
  }

  openReset(account: StudentAccount): void {
    this.clearMessages();
    this.selectedAccount = account;
    this.resetPasswordValue = '';
    this.resetConfirmPassword = '';
  }

  closeReset(): void {
    this.selectedAccount = null;
    this.resetPasswordValue = '';
    this.resetConfirmPassword = '';
  }

  savePassword(): void {
    if (!this.selectedAccount || this.busy) return;

    this.clearMessages();

    if (!this.validatePassword(
      this.resetPasswordValue,
      this.resetConfirmPassword
    )) return;

    this.busy = true;

    this.accountService.resetPassword(
      this.selectedAccount._id,
      this.resetPasswordValue
    ).subscribe({
      next: response => {
        this.successMessage = response.message;
        this.busy = false;
        this.closeReset();
      },
      error: err => {
        this.errorMessage =
          err.error?.message || 'Password reset failed';
        this.busy = false;
      }
    });
  }

  toggleStatus(account: StudentAccount): void {
    if (this.busy) return;

    const newStatus = account.isActive === false;

    const action = newStatus
      ? 'activate'
      : 'deactivate';

    if (!window.confirm(
      `Do you want to ${action} ${account.name}'s account?`
    )) return;

    this.clearMessages();
    this.busy = true;

    this.accountService.updateStatus(
      account._id,
      newStatus
    ).subscribe({
      next: response => {
        this.successMessage = response.message;
        this.busy = false;
        this.loadAccounts();
      },
      error: err => {
        this.errorMessage =
          err.error?.message || 'Status update failed';
        this.busy = false;
      }
    });
  }
}
