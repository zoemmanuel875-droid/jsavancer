import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <header class="navbar">
      <div class="navbar-left">
        <button class="menu-toggle" (click)="toggleSidebar.emit()">
          <span class="hamburger">
            <span></span><span></span><span></span>
          </span>
        </button>
        <h2 class="page-title">{{ getPageTitle() }}</h2>
      </div>

      <div class="navbar-right">
        <div class="user-info">
          <div class="user-avatar">
            {{ getUserInitials() }}
          </div>
          <div class="user-details" *ngIf="user">
            <span class="user-name">{{ user.prenom }} {{ user.nom }}</span>
            <span class="user-role">{{ user.role === 'admin' ? 'Administrateur' : 'Employé' }}</span>
          </div>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .navbar {
      position: fixed;
      top: 0;
      right: 0;
      left: 260px;
      height: 64px;
      background: white;
      border-bottom: 1px solid #e5e7eb;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 1.5rem;
      z-index: 999;
      transition: left 0.3s ease;
    }

    .navbar-left {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .menu-toggle {
      display: none;
      background: none;
      border: none;
      cursor: pointer;
      padding: 8px;
      border-radius: 8px;
      transition: background 0.2s;
    }

    .menu-toggle:hover {
      background: #f3f4f6;
    }

    .hamburger {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: 20px;
    }

    .hamburger span {
      display: block;
      height: 2px;
      background: #1a1a2e;
      border-radius: 2px;
      transition: all 0.3s ease;
    }

    .page-title {
      font-size: 1.25rem;
      font-weight: 600;
      color: #1a1a2e;
    }

    .navbar-right {
      display: flex;
      align-items: center;
      gap: 1.5rem;
    }

    .user-info {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .user-avatar {
      width: 38px;
      height: 38px;
      background: linear-gradient(135deg, #1a1a2e, #0f3460);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: 600;
      font-size: 0.813rem;
    }

    .user-details {
      display: flex;
      flex-direction: column;
    }

    .user-name {
      font-weight: 600;
      font-size: 0.875rem;
      color: #1a1a2e;
    }

    .user-role {
      font-size: 0.75rem;
      color: #6c757d;
    }

    @media (max-width: 768px) {
      .navbar {
        left: 0;
      }

      .menu-toggle {
        display: flex;
      }

      .user-details {
        display: none;
      }
    }
  `]
})
export class NavbarComponent {
  @Output() toggleSidebar = new EventEmitter<void>();

  constructor(private authService: AuthService) {}

  get user() {
    return this.authService.getCurrentUser();
  }

  getUserInitials(): string {
    const u = this.user;
    if (!u) return '?';
    return `${u.prenom?.charAt(0) || ''}${u.nom?.charAt(0) || ''}`.toUpperCase();
  }

  getPageTitle(): string {
    const path = window.location.pathname;
    const titles: { [key: string]: string } = {
      '/dashboard': 'Tableau de Bord',
      '/employes': 'Gestion des Employés',
      '/departements': 'Gestion des Départements',
      '/types-conge': 'Types de Congés',
      '/conges': 'Gestion des Congés',
      '/absences': 'Gestion des Absences',
      '/utilisateurs': 'Gestion des Utilisateurs',
      '/rapports': 'Rapports',
      '/profil': 'Mon Profil'
    };
    return titles[path] || 'Gestion RH';
  }
}