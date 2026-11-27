
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  ExamSchedule,
  ExamScheduleService
} from '../services/exam-schedule.service';

@Component({
  selector: 'app-exam-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './exam-schedule.component.html',
  styleUrls: ['./exam-schedule.component.css']
})
export class ExamScheduleComponent implements OnInit {

  schedules: ExamSchedule[] = [];

  loading = false;
  saving = false;
  showForm = false;

  errorMessage = '';
  successMessage = '';
  searchText = '';

  editingId: string | null = null;

  departments = [
    'Computer Applications',
    'Information Technology',
    'Computer Science',
    'Engineering',
    'Management',
    'Other'
  ];

  semesters = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  examTypes = [
    'Mid Term',
    'End Term',
    'Practical',
    'Internal'
  ];

  form: ExamSchedule = this.emptyForm();

  constructor(
    private examService: ExamScheduleService
  ) {}

  ngOnInit(): void {
    this.loadSchedules();
  }

  emptyForm(): ExamSchedule {
    return {
      courseCode: '',
      subject: '',
      department: 'Computer Applications',
      semester: 1,
      examDate: '',
      startTime: '10:00',
      endTime: '13:00',
      room: '',
      examType: 'End Term',
      instructions: '',
      status: 'Scheduled'
    };
  }

  loadSchedules(): void {

    this.loading = true;

    this.examService.getAllSchedules().subscribe({
      next: data => {
        this.schedules = data;
        this.loading = false;
      },
      error: err => {
        this.errorMessage =
          err.error?.message || 'Failed to load schedules';

        this.loading = false;
      }
    });
  }

  get scheduledCount(): number {
    return this.schedules.filter(
      item => item.status === 'Scheduled'
    ).length;
  }

  get completedCount(): number {
    return this.schedules.filter(
      item => item.status === 'Completed'
    ).length;
  }

  get cancelledCount(): number {
    return this.schedules.filter(
      item => item.status === 'Cancelled'
    ).length;
  }

  get filteredSchedules(): ExamSchedule[] {

    const search = this.searchText.toLowerCase().trim();

    return this.schedules.filter(item =>
      `${item.subject} ${item.courseCode} ${item.department} ${item.room}`
        .toLowerCase()
        .includes(search)
    );
  }

  openForm(): void {

    this.form = this.emptyForm();
    this.editingId = null;
    this.errorMessage = '';
    this.successMessage = '';
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingId = null;
  }

  editSchedule(item: ExamSchedule): void {

    this.editingId = item._id || null;

    this.form = {
      ...item,
      examDate: item.examDate.slice(0, 10)
    };

    this.errorMessage = '';
    this.successMessage = '';
    this.showForm = true;
  }

  saveSchedule(): void {

    this.errorMessage = '';
    this.successMessage = '';

    if (
      !this.form.subject.trim() ||
      !this.form.courseCode.trim() ||
      !this.form.department.trim() ||
      !this.form.examDate ||
      !this.form.room.trim()
    ) {
      this.errorMessage = 'Please complete all required fields';
      return;
    }

    if (this.form.startTime >= this.form.endTime) {
      this.errorMessage =
        'End time must be after start time';
      return;
    }

    this.saving = true;

    const request = this.editingId
      ? this.examService.updateSchedule(
          this.editingId,
          this.form
        )
      : this.examService.createSchedule(this.form);

    request.subscribe({

      next: response => {
        this.saving = false;
        this.successMessage = response.message;
        this.closeForm();
        this.loadSchedules();
      },

      error: err => {
        this.saving = false;
        this.errorMessage =
          err.error?.message || 'Unable to save examination';
      }

    });
  }

  cancelSchedule(item: ExamSchedule): void {

    if (!item._id) return;

    if (!window.confirm(
      `Cancel examination for ${item.subject}?`
    )) return;

    this.errorMessage = '';
    this.successMessage = '';

    this.examService.cancelSchedule(item._id).subscribe({

      next: response => {
        this.successMessage = response.message;
        this.loadSchedules();
      },

      error: err => {
        this.errorMessage =
          err.error?.message || 'Unable to cancel examination';
      }

    });
  }
}
