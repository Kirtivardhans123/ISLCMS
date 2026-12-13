import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FacultyAccountsComponent } from './faculty-accounts.component';

describe('Faculty directory', () => {
  it('only submits deletion after confirming an unassigned disabled account', async () => {
    TestBed.configureTestingModule({
      imports: [FacultyAccountsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(FacultyAccountsComponent);
    const root: HTMLElement = fixture.nativeElement;
    const buttons = (text: string) => Array.from(root.querySelectorAll('button'))
      .filter(b => b.textContent?.trim() === text);
    const target = { _id: 'test', name: 'Test', email: 'teacher@example.org', isActive: false };
    const active = { ...target, _id: 'active', email: 'active@example.org', isActive: true };
    const directory = '/api/faculty/manage';
    fixture.detectChanges();
    http.expectOne(directory).flush({ accounts: [active, target], students: [], courses: [] });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(buttons('Delete permanently')).toHaveLength(1);
    buttons('Delete permanently')[0].click();
    fixture.detectChanges();
    const field = root.querySelector<HTMLInputElement>('.confirmation input')!;
    for (const email of ['wrong@example.org', target.email]) {
      field.value = email;
      field.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(buttons('Confirm deletion')[0].disabled).toBe(email !== target.email);
    }
    buttons('Confirm deletion')[0].click();
    const deletion = http.expectOne({ method: 'DELETE', url: '/api/faculty/accounts/test' });
    expect(deletion.request.body).toEqual({ email: target.email });
    deletion.flush({ message: 'Deleted' });
    await Promise.resolve();
    http.expectOne(directory).flush({ accounts: [active], students: [], courses: [] });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.textContent).not.toContain(target.email);
    expect(root.textContent).toContain(active.email);
    http.verify();
  });
});
