
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth.service';

export interface ExamSchedule {
  _id?: string;
  courseCode: string;
  subject: string;
  department: string;
  semester: number;
  examDate: string;
  startTime: string;
  endTime: string;
  room: string;
  examType: string;
  instructions: string;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class ExamScheduleService {

  private apiUrl =
    `${window.location.protocol}//${window.location.hostname}:3000/api/exam-schedules`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`
    });
  }

  getAllSchedules() {
    return this.http.get<ExamSchedule[]>(
      this.apiUrl,
      { headers: this.getHeaders() }
    );
  }

  getMySchedule() {
    return this.http.get<ExamSchedule[]>(
      `${this.apiUrl}/my-schedule`,
      { headers: this.getHeaders() }
    );
  }

  createSchedule(data: ExamSchedule) {
    return this.http.post<{ message: string }>(
      this.apiUrl,
      data,
      { headers: this.getHeaders() }
    );
  }

  updateSchedule(id: string, data: ExamSchedule) {
    return this.http.put<{ message: string }>(
      `${this.apiUrl}/${id}`,
      data,
      { headers: this.getHeaders() }
    );
  }

  cancelSchedule(id: string) {
    return this.http.patch<{ message: string }>(
      `${this.apiUrl}/${id}/cancel`,
      {},
      { headers: this.getHeaders() }
    );
  }
}
