import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent {
  credentials = { email: '', password: '' };
  loading = false;
  error = '';
  submitted = false;

  constructor(private authService: AuthService, private router: Router) {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    }
  }

  async onSubmit() {
    this.submitted = true;
    this.error = '';

    if (!this.credentials.email?.trim() || !this.credentials.password) {
      this.error = 'Veuillez saisir votre email et votre mot de passe.';
      return;
    }

    this.loading = true;
    try {
      await this.authService.login({
        email: this.credentials.email.trim(),
        password: this.credentials.password
      }).toPromise();
      this.router.navigate(['/dashboard']);
    } catch (err: any) {
      this.error = err?.error?.message || 'Identifiants incorrects. Veuillez réessayer.';
    } finally {
      this.loading = false;
    }
  }
}