import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

interface Account { _id:string; name:string; email:string; isActive:boolean }
interface Course { _id:string; courseCode:string; title:string; facultyId?:string; roster:string[] }
interface Student { _id:string; name:string; department:string; currentSemester:number; studentId:string }
interface Directory { accounts:Account[]; courses:Course[]; students:Student[] }

@Component({
  standalone:true, imports:[CommonModule,FormsModule], styleUrls:['./faculty.css'],
  template:`
  <main>
    <h1>Faculty accounts</h1>
    <p>Assign a course and its students to give a teacher attendance access. A course email alone does not grant access.</p>
    <div role="status">{{message}}</div>
    <section>
      <h2>Create a faculty login</h2>
      <form (ngSubmit)="create()" #form="ngForm">
        <input required name="name" aria-label="Full name" placeholder="Full name" [(ngModel)]="name">
        <input required email type="email" name="email" aria-label="Faculty email" placeholder="Faculty email" [(ngModel)]="email">
        <input required minlength="12" type="password" autocomplete="new-password" name="password" aria-label="Initial password" placeholder="Password (12+ characters)" [(ngModel)]="password">
        <button [disabled]="busy || form.invalid">Create account</button>
      </form>
      <small>Share the initial password privately and ask the teacher to change it after signing in.</small>
    </section>
    <section>
      <h2>Course access</h2>
      <p *ngIf="!data.courses.length">Add a course in Academics first.</p>
      <label>Course
        <select [disabled]="busy" [ngModel]="course" (ngModelChange)="choose($event)">
          <option [ngValue]="null">Choose a course</option>
          <option *ngFor="let c of data.courses" [ngValue]="c">{{c.courseCode}} · {{c.title}}</option>
        </select>
      </label>
      <ng-container *ngIf="course">
        <label>Teacher
          <select [(ngModel)]="teacher" [disabled]="busy">
            <option value="">Unassigned</option>
            <option *ngFor="let a of data.accounts" [value]="a._id" [disabled]="!a.isActive">{{a.name}} · {{a.email}} {{a.isActive?'':'(disabled)'}}</option>
          </select>
        </label>
        <strong>Class list · {{selected.size}} selected</strong>
        <label><input placeholder="Search name, ID or department" aria-label="Search students" [(ngModel)]="search"></label>
        <div class="list">
          <label *ngFor="let s of filtered">
            <input type="checkbox" [disabled]="busy" [checked]="selected.has(s._id)" (change)="toggle(s._id)">
            {{s.name}} · {{s.studentId}} · {{s.department}} · Sem {{s.currentSemester}}
          </label>
        </div>
        <button [disabled]="busy" (click)="save()">Save course access</button>
      </ng-container>
    </section>
    <section><h2>Faculty directory</h2>
      <p *ngIf="!data.accounts.length">No faculty accounts yet.</p>
      <div class="row" *ngFor="let a of data.accounts">
        <div class="grow">{{a.name}}<small>{{a.email}} · {{a.isActive?'Active':'Disabled'}}</small></div>
        <button [disabled]="busy" (click)="change(a)">{{a.isActive?'Disable':'Enable'}}</button>
      </div>
    </section>
  </main>`
})
export class FacultyAccountsComponent {
  private readonly view = inject(ChangeDetectorRef);
  http=inject(HttpClient);
  data:Directory={accounts:[],courses:[],students:[]};
  course:Course|null=null;
  selected=new Set<string>();
  busy=false;
  name=''; email=''; password=''; teacher=''; search=''; message='';
  ngOnInit(){ this.run(); }
  get filtered(){
    const term=this.search.trim().toLowerCase();
    return this.data.students.filter(s=>[s.name,s.studentId,s.department].join(' ').toLowerCase().includes(term));
  }
  choose(c:Course|null){
    this.course=c;
    this.teacher=c?.facultyId || '';
    this.search='';
    this.selected=new Set(this.data.students.filter(s=>c?.roster?.includes(s._id)).map(s=>s._id));
  }
  toggle(id:string){ if(this.selected.has(id)) this.selected.delete(id); else this.selected.add(id); }
  create(){ this.run('POST','accounts',{name:this.name,email:this.email,password:this.password}); }
  change(a:Account){ this.run('PATCH','accounts/'+a._id,{isActive:!a.isActive}); }
  save(){ this.run('PUT','assignment/'+this.course?._id,{facultyId:this.teacher,roster:[...this.selected]}); }
  async run(method='',path='',body?:object){
    if(this.busy)return;
    this.busy=true;
    this.message='';
    try{
      if(method){
        const r=await firstValueFrom(this.http.request<{message:string}>(method,'/api/faculty/'+path,{body}));
        this.message=r.message;
        if(method==='POST') this.name=this.email=this.password='';
      }
      this.data=await firstValueFrom(this.http.get<Directory>('/api/faculty/manage'));
      if(!method || method==='PUT') this.choose(this.data.courses.find(c=>c._id===this.course?._id)||null);
    }catch(e:any){this.message=e.error?.message || 'Cannot load account data. Please refresh.';}
    finally {
      this.busy = false;
      this.view.markForCheck();
    }
  }
}
