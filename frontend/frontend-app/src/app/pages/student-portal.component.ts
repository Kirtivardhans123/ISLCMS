
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { AuthService } from '../services/auth.service';

import {
  StudentPortalService,
  StudentProfile,
  AcademicDashboard
} from '../services/student-portal.service';

import {
  ExamSchedule,
  ExamScheduleService
} from '../services/exam-schedule.service';

@Component({
  selector: 'app-student-portal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './student-portal.component.html',
  styleUrls: ['./student-portal.component.css'],
})
export class StudentPortalComponent implements OnInit {

  student: StudentProfile | null = null;
  dashboard: AcademicDashboard | null = null;

  loading = true;
  error = '';
  activePage = 'dashboard';
  sidebarOpen = false;
  examSchedules: ExamSchedule[] = [];

  scheduleLoading = false;

  scheduleError = '';

  menuItems = [
    { id: 'dashboard', icon: '', label: 'Dashboard' },
    { id: 'profile', icon: '', label: 'My Profile' },
    { id: 'attendance', icon: '', label: 'Attendance' },
    { id: 'academics', icon: '', label: 'Results & Grades' },
    { id: 'exams', icon: '', label: 'Examinations' },
    { id: 'fees', icon: '', label: 'Fee Details' },
    { id: 'announcements', icon: '', label: 'Announcements' },
    { id: 'placements', icon: '', label: 'Placements' },
    { id: 'timetable', icon: '', label: 'Exam Timetable' },
    { id: 'timetable',icon: '', label: 'Exam Timetable'},
  ];

  constructor(
    private portalService: StudentPortalService,
    private authService: AuthService,
    private router: Router,
    private examService: ExamScheduleService
  ) { }

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {

    this.loading = true;
    this.error = '';

    this.portalService.getDashboard().subscribe({

      next: response => {
        this.dashboard = response;
        this.student = response.student;
        this.loading = false;
      },

      error: err => {

        this.loading = false;
        this.dashboard = null;
        this.student = null;

        if (err.status === 401 || err.status === 403) {
          this.logout();
          return;
        }

        this.error =
          err.error?.message ||
          'Unable to load academic dashboard';
      }

    });
  }

  navigate(page: string): void {
    this.activePage = page;
    this.sidebarOpen = false;
    if (page === 'timetable') {
      this.loadExamSchedule();
    }
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  get pageTitle(): string {
    return this.menuItems.find(
      item => item.id === this.activePage
    )?.label || 'Dashboard';
  }

  get attendanceWidth(): number {
    return Math.max(
      0,
      Math.min(
        100,
        this.dashboard?.summary.attendancePercentage ?? 0
      )
    );
  }

  get feeProgress(): number {

    const total =
      this.dashboard?.summary.totalFees || 0;

    const paid =
      this.dashboard?.summary.paidFees || 0;

    return total > 0
      ? Math.max(0, Math.min(100, paid / total * 100))
      : 0;
  }

  getGpaHeight(gpa: number): number {
    return Math.max(0, Math.min(100, gpa * 10));
  }

  openChangePassword(): void {
    this.router.navigate([
      '/student-portal/change-password'
    ]);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  loadExamSchedule(): void {
    this.scheduleLoading = true;
    this.scheduleError = '';
    this.examSchedules = [];
    this.examService.getMySchedule().subscribe({
      next: data => {
        this.examSchedules = data;
        this.scheduleLoading = false;
      },
      error: err => {
        this.scheduleLoading = false;

        if (err.status === 401 || err.status === 403) {
          this.logout();
          return;
        }

        this.scheduleError =
          err.error?.message ||
          'Unable to load examination timetable';
      }
    });
  }
}
