import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

interface Course {
  _id:string; title:string; courseCode:string; semester:number; department:string;
  timetable:{day:string; startTime:string; endTime:string; room:string}[];
}
interface Portal { courses:Course[]; notices:{title:string;body:string;createdAt:string;isPinned:boolean}[]; today:string }
interface Register {
  students:{name:string;studentId:string}[];
  records:{studentId:string;date:string;status:string}[];
}

@Component({
  standalone:true, imports:[CommonModule,FormsModule,RouterLink], styleUrls:['./faculty.css'],
  template:`
  <main>
    <header>
      <div>ISLCMS · Faculty<h1>{{auth.getUser()?.name}}</h1></div>
      <a routerLink="/faculty/change-password">Change password</a>
      <button (click)="logout()">Sign out</button>
    </header>
    <div role="status">{{busy?'Loading…':message}}</div>
    <ng-container *ngIf="portal as p">
      <section>
        <h2>My courses</h2>
        <p *ngIf="!p.courses.length">No courses assigned yet. Contact your administrator.</p>
        <select *ngIf="p.courses.length" aria-label="Select course" [disabled]="busy" [ngModel]="course" (ngModelChange)="load($event)">
          <option *ngFor="let c of p.courses" [ngValue]="c">{{c.courseCode}} · {{c.title}}</option>
        </select>
        <ng-container *ngIf="course as c">
          <p>{{c.department}} · Semester {{c.semester}}</p>
          <div *ngFor="let t of c.timetable">{{t.day}} · {{t.startTime}} – {{t.endTime}} {{t.room}}</div>
        </ng-container>
      </section>
      <section *ngIf="course">
        <h2>Class attendance</h2>
        <label>Class date <input type="date" [max]="p.today" min="2000-01-01" [(ngModel)]="date" [disabled]="busy"></label>
        <small>Each selection saves immediately. Select the other status to correct an entry for this date.</small>
        <p *ngIf="!busy && !register"><button (click)="load(course)">Retry loading class</button></p>
        <ng-container *ngIf="register as r">
          <p *ngIf="!r.students.length">Ask the administrator to assign students to this course.</p>
          <div class="row" *ngFor="let s of r.students">
            <div class="grow"><strong>{{s.name}}</strong><small>{{s.studentId}} · {{summary.get(s.studentId) || 'No records yet'}}</small></div>
            <button *ngFor="let state of ['Present','Absent']" [disabled]="busy || !date || date>p.today"
              [attr.aria-pressed]="current(s.studentId)===state" [class.selected]="current(s.studentId)===state"
              [class.absent]="state==='Absent' && current(s.studentId)===state"
              (click)="mark(s.studentId,state)">{{current(s.studentId)===state?'✓ ':''}}{{state}}</button>
          </div>
        </ng-container>
      </section>
      <section><h2>Announcements</h2>
        <p *ngIf="!p.notices.length">No current notices.</p>
        <article *ngFor="let n of p.notices"><small>{{n.isPinned?'Pinned · ':''}}{{n.createdAt | date:'mediumDate'}}</small>
          <strong>{{n.title}}</strong><p>{{n.body}}</p>
        </article>
      </section>
    </ng-container>
  </main>`
})
export class FacultyComponent {
  auth=inject(AuthService);
  router=inject(Router);
  private readonly view = inject(ChangeDetectorRef);
  http=inject(HttpClient);
  portal?:Portal;
  course?:Course;
  register?:Register;
  busy=false;
  message=''; date='';
  entries=new Map<string,string>();
  summary=new Map<string,string>();
  logout(){this.auth.logout();this.router.navigate(['/login']);}
  async ngOnInit(){
    this.busy=true;
    try {
      this.portal=await firstValueFrom(this.http.get<Portal>('/api/faculty/portal'));
      this.date=this.portal.today;
      if(this.portal.courses.length) await this.load(this.portal.courses[0]);
    }catch(e:any){this.message=e.error?.message || 'Unable to load the portal.';}
    finally {
      this.busy = false;
      this.view.markForCheck();
    }
  }
  async load(c:Course){
    this.course=c;
    this.register=undefined;
    this.busy=true;
    this.message='';
    try{
      this.register=await firstValueFrom(this.http.get<Register>('/api/faculty/courses/'+c._id));
      this.recount();
    }catch(e:any){this.message=e.error?.message || 'Could not load the class.';}
    finally {
      this.busy = false;
      this.view.markForCheck();
    }
  }
  recount(){
    this.entries.clear();
    this.summary.clear();
    const totals=new Map<string,{count:number;present:number}>();
    for(const r of this.register?.records || []){
      this.entries.set(r.studentId+'|'+r.date.slice(0,10),r.status);
      const t=totals.get(r.studentId)||{count:0,present:0};
      t.count++;
      if(r.status==='Present') t.present++;
      totals.set(r.studentId,t);
    }
    totals.forEach((t,id)=>this.summary.set(id,t.present+'/'+t.count+' present · '+Math.round(t.present*100/t.count)+'%'));
  }
  current(id:string){return this.entries.get(id+'|'+this.date);}
  async mark(studentId:string,status:string){
    if(this.busy || !this.register || this.current(studentId)===status)return;
    this.busy=true;
    const date=this.date;
    try{
      await firstValueFrom(this.http.put('/api/faculty/courses/'+this.course?._id,{studentId,date,status}));
      const entry=this.register.records.find(r=>r.studentId===studentId && r.date.slice(0,10)===date);
      if(entry) entry.status=status;
      else this.register.records.push({studentId,date,status});
      this.recount();
      this.message=studentId+' · '+status+' saved';
    }catch(e:any){this.message=e.error?.message || 'Save failed. Refresh to check attendance.';if(this.auth.isAuthenticated()) window.alert(this.message);}
    finally {
      this.busy = false;
      this.view.markForCheck();
    }
  }
}
