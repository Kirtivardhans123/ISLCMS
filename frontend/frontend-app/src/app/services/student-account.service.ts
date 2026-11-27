
import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpHeaders
} from '@angular/common/http';

import { AuthService } from './auth.service';

export interface StudentAccount {
  _id: string;
  name: string;
  email: string;
  studentId?: string;
  isActive?: boolean;
}

export interface NewStudentAccount {
  studentId: string;
  name: string;
  email: string;
  department: string;
  currentSemester: number;
  lifecycleStage: string;
  password: string;
}

@Injectable({
  providedIn: 'root'
})
export class StudentAccountService {

  private apiUrl =
    `${window.location.protocol}//${window.location.hostname}:3000/api/student-accounts`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private headers(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`
    });
  }

  getAccounts() {
    return this.http.get<StudentAccount[]>(
      this.apiUrl,
      { headers: this.headers() }
    );
  }

  createAccount(data: NewStudentAccount) {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/create`,
      data,
      { headers: this.headers() }
    );
  }

  linkAccount(studentId: string, password: string) {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/link`,
      { studentId, password },
      { headers: this.headers() }
    );
  }

  resetPassword(id: string, password: string) {
    return this.http.patch<{ message: string }>(
      `${this.apiUrl}/${id}/password`,
      { password },
      { headers: this.headers() }
    );
  }

  updateStatus(id: string, isActive: boolean) {
    return this.http.patch<{ message: string }>(
      `${this.apiUrl}/${id}/status`,
      { isActive },
      { headers: this.headers() }
    );
  }
}

