import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <aside class="sidebar" [class.collapsed]="isCollapsed">
      <div class="sidebar-header">
        <div class="logo">
          <span class="logo-icon">CFT</span>
          <span class="logo-text" *ngIf="!isCollapsed">Gestion RH</span>
        </div>
      </div>

      <nav class="sidebar-nav">
        <a routerLink="/dashboard" class="nav-item" routerLinkActive="active" *ngIf="isAdmin">
          <span class="nav-icon">📊</span>
          <span class="nav-text" *ngIf="!isCollapsed">Dashboard</span>
        </a>

        <ng-container *ngIf="isAdmin">
          <div class="nav-section" *ngIf="!isCollapsed">Gestion</div>

          <a routerLink="/employes" class="nav-item" routerLinkActive="active">
            <span class="nav-icon">👨‍💼</span>
            <span class="nav-text" *ngIf="!isCollapsed">Employés</span>
          </a>

          <a routerLink="/departements" class="nav-item" routerLinkActive="active">
            <span class="nav-icon">🏢</span>
            <span class="nav-text" *ngIf="!isCollapsed">Départements</span>
          </a>

          <a routerLink="/types-conge" class="nav-item" routerLinkActive="active">
            <span class="nav-icon">🏖️</span>
            <span class="nav-text" *ngIf="!isCollapsed">Types de Congés</span>
          </a>

          <a routerLink="/conges" class="nav-item" routerLinkActive="active">
            <span class="nav-icon">📝</span>
            <span class="nav-text" *ngIf="!isCollapsed">Congés</span>
          </a>

          <a routerLink="/absences" class="nav-item" routerLinkActive="active">
            <span class="nav-icon">🚫</span>
            <span class="nav-text" *ngIf="!isCollapsed">Absences</span>
          </a>

          <a routerLink="/utilisateurs" class="nav-item" routerLinkActive="active">
            <span class="nav-icon">👥</span>
            <span class="nav-text" *ngIf="!isCollapsed">Utilisateurs</span>
          </a>

          <a routerLink="/rapports" class="nav-item" routerLinkActive="active">
            <span class="nav-icon">📈</span>
            <span class="nav-text" *ngIf="!isCollapsed">Rapports</span>
          </a>
        </ng-container>

        <ng-container *ngIf="!isAdmin">
          <div class="nav-section" *ngIf="!isCollapsed">Mon Espace</div>

          <a routerLink="/conges" class="nav-item" routerLinkActive="active">
            <span class="nav-icon">📝</span>
            <span class="nav-text" *ngIf="!isCollapsed">Mes Congés</span>
          </a>

          <a routerLink="/absences" class="nav-item" routerLinkActive="active">
            <span class="nav-icon">🚫</span>
            <span class="nav-text" *ngIf="!isCollapsed">Mes Absences</span>
          </a>
        </ng-container>

        <div class="nav-section" *ngIf="!isCollapsed">Compte</div>

        <a routerLink="/profil" class="nav-item" routerLinkActive="active">
          <span class="nav-icon">👤</span>
          <span class="nav-text" *ngIf="!isCollapsed">Mon Profil</span>
        </a>
      </nav>

      <div class="sidebar-footer">
        <button class="nav-item logout-btn" (click)="logout()">
          <span class="nav-icon">🚪</span>
          <span class="nav-text" *ngIf="!isCollapsed">Déconnexion</span>
        </button>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar {
      position: fixed;
      top: 0;
      left: 0;
      width: 260px;
      height: 100vh;
      background: linear-gradient(180deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
      color: white;
      z-index: 1000;
      transition: width 0.3s ease;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .sidebar.collapsed {
      width: 70px;
    }

    .sidebar-header {
      padding: 1rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      flex-shrink: 0;
    }

    .logo {
      display: flex;
      align-items: center;
      gap: 12px;
      white-space: nowrap;
    }

    .logo-icon {
      width: 42px;
      height: 42px;
      background: linear-gradient(135deg, #e94560, #0f3460);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 0.875rem;
      flex-shrink: 0;
      letter-spacing: 1px;
    }

    .logo-text {
      font-weight: 700;
      font-size: 1.125rem;
      white-space: nowrap;
    }

    .sidebar-nav {
      flex: 1;
      padding: 0.75rem 0;
      overflow-y: auto;
      overflow-x: hidden;
    }

    .nav-section {
      padding: 1rem 1.25rem 0.5rem;
      font-size: 0.688rem;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: rgba(255, 255, 255, 0.4);
      font-weight: 600;
      white-space: nowrap;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 0.75rem 1.25rem;
      color: rgba(255, 255, 255, 0.7);
      text-decoration: none;
      transition: all 0.2s ease;
      cursor: pointer;
      border: none;
      background: none;
      width: 100%;
      text-align: left;
      font-family: inherit;
      font-size: 0.875rem;
      white-space: nowrap;
      position: relative;
    }

    .nav-item:hover {
      background: rgba(255, 255, 255, 0.1);
      color: white;
    }

    .nav-item.active {
      background: rgba(233, 69, 96, 0.15);
      color: white;
    }

    .nav-item.active::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      transform: translateY(-50%);
      width: 3px;
      height: 24px;
      background: #e94560;
      border-radius: 0 3px 3px 0;
    }

    .nav-icon {
      font-size: 1.25rem;
      width: 28px;
      text-align: center;
      flex-shrink: 0;
    }

    .nav-text {
      font-weight: 500;
    }

    .sidebar-footer {
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      padding: 0.5rem 0;
      flex-shrink: 0;
    }

    .logout-btn:hover {
      background: rgba(233, 69, 96, 0.2) !important;
      color: #e94560 !important;
    }

    @media (max-width: 768px) {
      .sidebar {
        transform: translateX(-100%);
        width: 260px !important;
      }

      .sidebar.mobile-open {
        transform: translateX(0);
      }
    }
  `]
})
export class SidebarComponent {
  @Input() isCollapsed = false;
  @Output() toggle = new EventEmitter<void>();

  constructor(private authService: AuthService, private router: Router) {}

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  logout(): void {
    this.authService.logout();
  }
}