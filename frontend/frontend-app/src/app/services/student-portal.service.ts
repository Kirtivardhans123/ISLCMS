
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth.service';

export interface StudentProfile {
  name: string;
  email: string;
  studentId: string;
  department: string;
  currentSemester: number;
  attendancePercentage: number;
  gpa: number;
  lifecycleStage: string;
  placementEligible: boolean;
}

export interface AcademicDashboard {
  success: boolean;
  student: StudentProfile;

  summary: {
    attendancePercentage: number | null;
    totalClasses: number;
    presentClasses: number;
    gpa: number;
    totalFees: number;
    paidFees: number;
    pendingFees: number;
  };

  subjectAttendance: {
    subject: string;
    total: number;
    present: number;
    percentage: number;
  }[];

  attendance: {
    subject: string;
    date: string;
    status: string;
  }[];

  marks: {
    subject: string;
    marks: number;
  }[];

  exams: {
    courseCode: string;
    semester: number;
    grade: string;
    gradePoints: number;
  }[];

  fees: {
    feeType: string;
    netAmount: number;
    status: string;
    dueDate: string;
  }[];

  announcements: {
    title: string;
    content?: string;
    message?: string;
    type: string;
    createdAt: string;
  }[];

  placements: {
    companyName: string;
    type: string;
    status: string;
    ctc: number;
    stipend: number;
  }[];

  performance: {
    semester: number;
    gpa: number;
  }[];
}

@Injectable({
  providedIn: 'root'
})
export class StudentPortalService {

  private apiUrl =
    `${window.location.protocol}//${window.location.hostname}:3000/api/student-portal`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization:
        `Bearer ${this.authService.getToken()}`
    });
  }

  getProfile() {
    return this.http.get<{
      success: boolean;
      student: StudentProfile;
    }>(
      `${this.apiUrl}/profile`,
      { headers: this.getHeaders() }
    );
  }

  getDashboard() {
    return this.http.get<AcademicDashboard>(
      `${this.apiUrl}/dashboard`,
      { headers: this.getHeaders() }
    );
  }

  changePassword(
    currentPassword: string,
    newPassword: string
  ) {
    return this.http.patch<{ message: string }>(
      `${this.apiUrl}/change-password`,
      { currentPassword, newPassword },
      { headers: this.getHeaders() }
    );
  }
}
