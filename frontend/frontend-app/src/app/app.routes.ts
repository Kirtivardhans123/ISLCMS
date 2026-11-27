import { StudentAccountsComponent } from './pages/student-accounts.component';
import { Routes } from '@angular/router';
import { ChangePasswordComponent } from './pages/change-password.component';
import { LoginComponent } from './pages/login.component';
import { MainLayoutComponent } from './layout/main-layout.component';
import { DashboardComponent } from './pages/dashboard.component';
import { StudentsComponent } from './pages/students.component';
import { AttendanceComponent } from './pages/attendance.component';
import { MarksComponent } from './pages/marks.component';
import { AlumniComponent } from './pages/alumni.component';
import { ExamScheduleComponent } from './pages/exam-schedule.component';

import { LeadsComponent } from './pages/leads.component';
import { AdmissionsComponent } from './pages/admissions.component';
import { AcademicsComponent } from './pages/academics.component';
import { ExamsComponent } from './pages/exams.component';
import { FinanceComponent } from './pages/finance.component';
import { CampusComponent } from './pages/campus.component';
import { PlacementsComponent } from './pages/placements.component';
import { AnnouncementsComponent } from './pages/announcements.component';
import { AnalyticsComponent } from './pages/analytics.component';

import {
  StudentPortalComponent
} from './pages/student-portal.component';

import {
  authGuard,
  adminGuard,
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
    path: 'student-portal',
    component: StudentPortalComponent,
    canActivate: [authGuard, studentGuard]
  },
  
  {
    path: 'student-portal/change-password',
    component: ChangePasswordComponent,
    canActivate: [authGuard, studentGuard] 
  },

  {
    path: '',
    component: MainLayoutComponent,

    canActivate: [authGuard, adminGuard],
    canActivateChild: [authGuard, adminGuard],

    children: [

      { path: 'dashboard', component: DashboardComponent },

      { path: 'leads', component: LeadsComponent },

      { path: 'admissions', component: AdmissionsComponent },

      { path: 'students', component: StudentsComponent },

      { path: 'attendance', component: AttendanceComponent },

      { path: 'academics', component: AcademicsComponent },

      { path: 'exams', component: ExamsComponent },

      { path: 'marks', component: MarksComponent },

      { path: 'finance', component: FinanceComponent },

      { path: 'campus', component: CampusComponent },

      { path: 'announcements', component: AnnouncementsComponent },

      { path: 'placements', component: PlacementsComponent },

      { path: 'alumni', component: AlumniComponent },

      { path: 'analytics', component: AnalyticsComponent },

      { path: 'students', component: StudentsComponent },
      
      { path: 'student-accounts', component: StudentAccountsComponent },

      { path: 'exam-schedule',component: ExamScheduleComponent },
    ]
  },

  {
    path: '**',
    redirectTo: 'login'
  }

];
