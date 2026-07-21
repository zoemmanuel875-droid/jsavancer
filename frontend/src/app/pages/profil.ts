import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>👤 Mon Profil</h1>
          <div class="breadcrumb">
            <a routerLink="/dashboard">Dashboard</a> / Profil
          </div>
        </div>
      </div>

      <div class="profile-grid">
        <div class="card profile-card">
          <div class="card-body text-center">
            <div class="profile-avatar">
              {{ getUserInitials() }}
            </div>
            <h2>{{ user?.prenom }} {{ user?.nom }}</h2>
            <span class="badge" [ngClass]="user?.role === 'admin' ? 'badge-danger' : 'badge-info'" style="margin-top:8px;">
              {{ user?.role === 'admin' ? 'Administrateur' : 'Employé' }}
            </span>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3>Informations du compte</h3>
          </div>
          <div class="card-body">
            <div class="info-row">
              <span class="info-label">Email</span>
              <span class="info-value">{{ user?.email }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Rôle</span>
              <span class="info-value">{{ user?.role === 'admin' ? 'Administrateur' : 'Employé' }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Statut</span>
              <span class="info-value">
                <span class="badge badge-success">Actif</span>
              </span>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3>Changer le mot de passe</h3>
          </div>
          <div class="card-body">
            <div class="alert alert-success" *ngIf="successMessage">{{ successMessage }}</div>
            <div class="alert alert-danger" *ngIf="errorMessage">{{ errorMessage }}</div>

            <div class="form-group">
              <label class="form-label">Mot de passe actuel</label>
              <input class="form-control" type="password" [(ngModel)]="passwordData.currentPassword" />
            </div>
            <div class="form-group">
              <label class="form-label">Nouveau mot de passe</label>
              <input class="form-control" type="password" [(ngModel)]="passwordData.newPassword" />
            </div>
            <div class="form-group">
              <label class="form-label">Confirmer le mot de passe</label>
              <input class="form-control" type="password" [(ngModel)]="passwordData.confirmPassword" />
            </div>
            <button class="btn btn-primary" (click)="changePassword()">Modifier le mot de passe</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-container { animation: fadeIn 0.3s ease; }
    .breadcrumb { font-size: 0.875rem; color: #6c757d; }
    .breadcrumb a { color: #6c757d; text-decoration: none; }
    .breadcrumb a:hover { color: #1a1a2e; }

    .profile-grid {
      display: grid;
      grid-template-columns: 300px 1fr;
      gap: 1.5rem;
    }

    .profile-card {
      text-align: center;
    }

    .profile-avatar {
      width: 80px;
      height: 80px;
      background: linear-gradient(135deg, #1a1a2e, #0f3460);
      border-radius: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: 700;
      font-size: 1.5rem;
      margin: 0 auto 1rem;
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem 0;
      border-bottom: 1px solid #e5e7eb;
    }

    .info-row:last-child {
      border-bottom: none;
    }

    .info-label {
      font-size: 0.875rem;
      color: #6c757d;
    }

    .info-value {
      font-weight: 500;
      font-size: 0.875rem;
    }

    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

    @media (max-width: 768px) {
      .profile-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class ProfilComponent implements OnInit {
  passwordData = { currentPassword: '', newPassword: '', confirmPassword: '' };
  successMessage = '';
  errorMessage = '';

  constructor(private authService: AuthService) {}

  get user() { return this.authService.getCurrentUser(); }

  ngOnInit(): void {}

  getUserInitials(): string {
    const u = this.user;
    if (!u) return '?';
    return `${u.prenom?.charAt(0) || ''}${u.nom?.charAt(0) || ''}`.toUpperCase();
  }

  changePassword(): void {
    this.successMessage = '';
    this.errorMessage = '';

    if (this.passwordData.newPassword !== this.passwordData.confirmPassword) {
      this.errorMessage = 'Les mots de passe ne correspondent pas';
      return;
    }

    if (this.passwordData.newPassword.length < 6) {
      this.errorMessage = 'Le mot de passe doit contenir au moins 6 caractères';
      return;
    }

    this.authService.changePassword({
      currentPassword: this.passwordData.currentPassword,
      newPassword: this.passwordData.newPassword
    }).subscribe({
      next: () => {
        this.successMessage = 'Mot de passe modifié avec succès';
        this.passwordData = { currentPassword: '', newPassword: '', confirmPassword: '' };
      },
      error: () => this.errorMessage = 'Erreur lors du changement de mot de passe'
    });
  }
}