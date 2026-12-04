import { Component, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-header">
          <div class="auth-brand">
            <span class="auth-brand-icon">💰</span>
            <h1 class="auth-brand-title">Expense Tracker</h1>
          </div>
          <p class="auth-subtitle">Sign in to manage your expenses</p>
        </div>

        <form (ngSubmit)="signIn()" #loginForm="ngForm" class="auth-form">
          <div class="form-group">
            <label for="email" class="form-label">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              [(ngModel)]="email"
              #emailInput
              (animationstart)="onAutofillAnimation($event)"
              autocomplete="username"
              required
              class="form-control"
              placeholder="Enter your email">
          </div>

          <div class="form-group">
            <label for="password" class="form-label">Password</label>
            <div class="auth-password-wrap">
              <input
                [type]="showPassword ? 'text' : 'password'"
                id="password"
                name="password"
                [(ngModel)]="password"
                #passwordInput
                (animationstart)="onAutofillAnimation($event)"
                autocomplete="current-password"
                required
                class="form-control"
                placeholder="Enter your password">
              <button
                type="button"
                class="auth-password-toggle"
                (click)="togglePasswordVisibility()"
                [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'">
                {{ showPassword ? '🙈' : '👁️' }}
              </button>
            </div>
            <div class="auth-link-row">
              <a (click)="goToForgotPassword()" class="auth-link">Forgot Password?</a>
            </div>
          </div>

          <div class="auth-actions">
            <button
              type="submit"
              class="auth-btn-primary"
              [disabled]="(!loginForm.form.valid && !autofilled) || loading">
              <span *ngIf="loading">⏳</span>
              <span *ngIf="!loading">Sign In</span>
            </button>
          </div>
        </form>

        <div class="auth-footer">
          <p>Don't have an account? <a (click)="goToRegister()" class="auth-link">Sign up</a></p>
        </div>

        <div *ngIf="error" class="auth-error">{{ error }}</div>
      </div>
    </div>
  `,
  styles: [`
    /* Chrome hides autofilled values from JS until the user interacts; these
       no-op animations let us detect the :-webkit-autofill state instead. */
    @keyframes authAutofillStart { from { outline-color: inherit; } to { outline-color: inherit; } }
    @keyframes authAutofillCancel { from { outline-color: inherit; } to { outline-color: inherit; } }
    input:-webkit-autofill { animation-name: authAutofillStart; animation-duration: 1ms; }
    input:not(:-webkit-autofill) { animation-name: authAutofillCancel; animation-duration: 1ms; }
  `]
})
export class LoginComponent {
  @ViewChild('emailInput') emailInput?: ElementRef<HTMLInputElement>;
  @ViewChild('passwordInput') passwordInput?: ElementRef<HTMLInputElement>;

  email: string = '';
  password: string = '';
  loading: boolean = false;
  error: string = '';
  showPassword: boolean = false;
  autofilled: boolean = false;
  private autofilledFields = new Set<string>();

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  onAutofillAnimation(event: AnimationEvent) {
    const field = (event.target as HTMLInputElement).name;
    if (event.animationName.endsWith('authAutofillStart')) {
      this.autofilledFields.add(field);
    } else if (event.animationName.endsWith('authAutofillCancel')) {
      this.autofilledFields.delete(field);
    }
    this.autofilled = this.autofilledFields.has('email') && this.autofilledFields.has('password');
  }

  async signIn() {
    this.email = this.email || this.emailInput?.nativeElement.value || '';
    this.password = this.password || this.passwordInput?.nativeElement.value || '';

    if (!this.email || !this.password) {
      this.error = 'Please enter both email and password';
      return;
    }

    this.loading = true;
    this.error = '';

    try {
      await this.authService.signIn(this.email, this.password);
      this.router.navigate(['/dashboard']);
    } catch (error: any) {
      this.error = this.getErrorMessage(error);
    } finally {
      this.loading = false;
    }
  }

  goToRegister() {
    this.router.navigate(['/register']);
  }

  goToForgotPassword() {
    this.router.navigate(['/forgot-password']);
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  private getErrorMessage(error: any): string {
    if (error.code === 'auth/user-not-found') {
      return 'No account found with this email address. Please check your email or create a new account.';
    } else if (error.code === 'auth/wrong-password') {
      return 'Incorrect password. Please check your password and try again.';
    } else if (error.code === 'auth/invalid-email') {
      return 'Invalid email address. Please enter a valid email format.';
    } else if (error.code === 'auth/too-many-requests') {
      return 'Too many failed attempts. Please wait a few minutes and try again.';
    } else if (error.code === 'auth/network-request-failed') {
      return 'Network error. Please check your internet connection and try again.';
    } else {
      return 'An error occurred during sign-in. Please try again.';
    }
  }
}
