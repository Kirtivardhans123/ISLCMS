import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private apiUrl =
    `${window.location.protocol}//${window.location.hostname}:3000/api/auth`;

  private userSubject =
    new BehaviorSubject<any>(null);

  user$ = this.userSubject.asObservable();

  constructor(private http: HttpClient) {
    const user = localStorage.getItem('user');

    if (user) {
      try {
        this.userSubject.next(JSON.parse(user));
      } catch {
        this.logout();
      }
    }
  }

  register(user: any) {
    return this.http.post(
      `${this.apiUrl}/register`,
      user
    );
  }

  login(credentials: any) {
    return this.http.post(
      `${this.apiUrl}/login`,
      credentials
    ).pipe(
      tap((response: any) => {
        if (response.token && response.user) {

          localStorage.setItem(
            'token',
            response.token
          );

          localStorage.setItem(
            'user',
            JSON.stringify(response.user)
          );

          this.userSubject.next(response.user);
        }
      })
    );
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.userSubject.next(null);
  }

  getToken() {
    return localStorage.getItem('token');
  }

  getUser() {
    return this.userSubject.value;
  }

  getRole(): string | null {
    return this.getUser()?.role || null;
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }
}
