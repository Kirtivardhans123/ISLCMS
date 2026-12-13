import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login.component';

import {
  authGuard,
  adminGuard, facultyGuard,
  studentGuard
} from './guards/auth.guard';

export const routes: Routes = [

  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  {
    path: 'login',
    component: LoginComponent
  },

  {
    path: 'faculty',
    loadComponent: () => import('./pages/faculty.component').then(m => m.FacultyComponent),
    canActivate: [authGuard, facultyGuard]
  },
  {
    path: 'faculty/change-password',
    loadComponent: () => import('./pages/change-password.component').then(m => m.ChangePasswordComponent),
    canActivate: [authGuard, facultyGuard]
  },
  {
    path: 'student-portal',
    loadComponent: () => import('./pages/student-portal.component').then(m => m.StudentPortalComponent),
    canActivate: [authGuard, studentGuard]
  },

  {
    path: 'student-portal/change-password',
    loadComponent: () => import('./pages/change-password.component').then(m => m.ChangePasswordComponent),
    canActivate: [authGuard, studentGuard]
  },

  {
    path: '',
    loadComponent: () => import('./layout/main-layout.component').then(m => m.MainLayoutComponent),

    canActivate: [authGuard, adminGuard],
    canActivateChild: [authGuard, adminGuard],

    children: [

      { path: 'dashboard', loadComponent: () => import('./pages/dashboard.component').then(m => m.DashboardComponent) },

      { path: 'leads', loadComponent: () => import('./pages/leads.component').then(m => m.LeadsComponent) },

      { path: 'admissions', loadComponent: () => import('./pages/admissions.component').then(m => m.AdmissionsComponent) },

      { path: 'attendance', loadComponent: () => import('./pages/attendance.component').then(m => m.AttendanceComponent) },

      { path: 'academics', loadComponent: () => import('./pages/academics.component').then(m => m.AcademicsComponent) },

      { path: 'exams', loadComponent: () => import('./pages/exams.component').then(m => m.ExamsComponent) },

      { path: 'marks', loadComponent: () => import('./pages/marks.component').then(m => m.MarksComponent) },

      { path: 'finance', loadComponent: () => import('./pages/finance.component').then(m => m.FinanceComponent) },

      { path: 'campus', loadComponent: () => import('./pages/campus.component').then(m => m.CampusComponent) },

      { path: 'announcements', loadComponent: () => import('./pages/announcements.component').then(m => m.AnnouncementsComponent) },

      { path: 'placements', loadComponent: () => import('./pages/placements.component').then(m => m.PlacementsComponent) },

      { path: 'alumni', loadComponent: () => import('./pages/alumni.component').then(m => m.AlumniComponent) },

      { path: 'analytics', loadComponent: () => import('./pages/analytics.component').then(m => m.AnalyticsComponent) },

      { path: 'students', loadComponent: () => import('./pages/students.component').then(m => m.StudentsComponent) },

      { path: 'faculty-accounts', loadComponent: () => import('./pages/faculty-accounts.component').then(m => m.FacultyAccountsComponent) },
      { path: 'student-accounts', loadComponent: () => import('./pages/student-accounts.component').then(m => m.StudentAccountsComponent) },

      { path: 'exam-schedule',loadComponent: () => import('./pages/exam-schedule.component').then(m => m.ExamScheduleComponent) },
    ]
  },

  {
    path: '**',
    redirectTo: 'login'
  }

];
