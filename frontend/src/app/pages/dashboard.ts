import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DashboardService, DashboardStats } from '../services/dashboard.service';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard">
      <!-- Stats Cards -->
      <div class="stats-grid">
        <div class="stat-card" *ngIf="isAdmin">
          <div class="stat-icon" style="background: #dbeafe;">
            <span>👥</span>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ stats?.totalEmployes || 0 }}</span>
            <span class="stat-label">Employés</span>
          </div>
          <div class="stat-change up">+12%</div>
        </div>

        <div class="stat-card" *ngIf="isAdmin">
          <div class="stat-icon" style="background: #d1fae5;">
            <span>🏢</span>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ stats?.totalDepartements || 0 }}</span>
            <span class="stat-label">Départements</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon" style="background: #fef3c7;">
            <span>⏳</span>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ stats?.congesEnAttente || 0 }}</span>
            <span class="stat-label">En attente</span>
          </div>
          <div class="stat-change warning">+{{ stats?.congesEnAttente || 0 }} nouveau</div>
        </div>

        <div class="stat-card" *ngIf="isAdmin">
          <div class="stat-icon" style="background: #d1fae5;">
            <span>✅</span>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ stats?.congesApprouves || 0 }}</span>
            <span class="stat-label">Approuvés</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon" style="background: #fee2e2;">
            <span>❌</span>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ stats?.congesRefuses || 0 }}</span>
            <span class="stat-label">Refusés</span>
          </div>
        </div>

        <div class="stat-card" *ngIf="isAdmin">
          <div class="stat-icon" style="background: #fce7f3;">
            <span>🚫</span>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ stats?.totalAbsences || 0 }}</span>
            <span class="stat-label">Absences</span>
          </div>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="charts-row" *ngIf="isAdmin">
        <div class="card chart-card">
          <div class="card-header">
            <h3>📊 Congés par Mois</h3>
          </div>
          <div class="card-body">
            <div class="bar-chart">
              <div class="bar-item" *ngFor="let item of (stats?.congesParMois || [])">
                <div class="bar-label">{{ item.mois }}</div>
                <div class="bar-track">
                  <div class="bar-fill" [style.height.%]="getBarHeight(item.total, 'conges')">
                    <span class="bar-value">{{ item.total }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card chart-card">
          <div class="card-header">
            <h3>📊 Absences par Mois</h3>
          </div>
          <div class="card-body">
            <div class="bar-chart">
              <div class="bar-item" *ngFor="let item of (stats?.absencesParMois || [])">
                <div class="bar-label">{{ item.mois }}</div>
                <div class="bar-track">
                  <div class="bar-fill absences" [style.height.%]="getBarHeight(item.total, 'absences')">
                    <span class="bar-value">{{ item.total }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent Activity -->
      <div class="activity-grid">
        <div class="card">
          <div class="card-header">
            <h3>📝 Dernières Demandes de Congé</h3>
            <a routerLink="/conges" class="btn btn-sm btn-outline">Voir tout</a>
          </div>
          <div class="card-body p-0">
            <div class="table-container" *ngIf="stats?.demandesRecent?.length; else noDemandes">
              <table>
                <thead>
                  <tr>
                    <th>Employé</th>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let d of stats?.demandesRecent?.slice(0, 5)">
                    <td>{{ d.employe_prenom }} {{ d.employe_nom }}</td>
                    <td>{{ d.type_conge_nom }}</td>
                    <td>{{ d.date_debut | date:'shortDate' }}</td>
                    <td>
                      <span class="badge" [ngClass]="{
                        'badge-warning': d.statut === 'en_attente',
                        'badge-success': d.statut === 'accepte',
                        'badge-danger': d.statut === 'refuse'
                      }">{{ d.statut }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #noDemandes>
              <div class="empty-state">
                <p>Aucune demande récente</p>
              </div>
            </ng-template>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3>🚫 Dernières Absences</h3>
            <a routerLink="/absences" class="btn btn-sm btn-outline">Voir tout</a>
          </div>
          <div class="card-body p-0">
            <div class="table-container" *ngIf="stats?.absencesRecent?.length; else noAbsences">
              <table>
                <thead>
                  <tr>
                    <th>Employé</th>
                    <th>Motif</th>
                    <th>Date</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let a of stats?.absencesRecent?.slice(0, 5)">
                    <td>{{ a.employe_prenom }} {{ a.employe_nom }}</td>
                    <td>{{ a.motif | slice:0:20 }}{{ a.motif?.length > 20 ? '...' : '' }}</td>
                    <td>{{ a.date_debut | date:'shortDate' }}</td>
                    <td>
                      <span class="badge" [ngClass]="{
                        'badge-warning': a.type === 'non_justifiee',
                        'badge-info': a.type === 'justifiee'
                      }">{{ a.type === 'justifiee' ? 'Justifiée' : 'Non justifiée' }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #noAbsences>
              <div class="empty-state">
                <p>Aucune absence récente</p>
              </div>
            </ng-template>
          </div>
        </div>
      </div>
    </div>
    <ng-template #employeeView>
      <div class="dashboard">
        <div class="empty-state" style="text-align: center; padding: 4rem 2rem;">
          <span style="font-size: 3rem;">👋</span>
          <h2>Bienvenue sur votre espace</h2>
          <p>Utilisez le menu latéral pour gérer vos congés et absences</p>
        </div>
      </div>
    </ng-template>
  `,
  styles: [`
    .dashboard {
      animation: fadeIn 0.3s ease;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .stat-card {
      background: white;
      border-radius: 12px;
      padding: 1.25rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      box-shadow: 0 1px 3px rgba(0,0,0,0.08);
      border: 1px solid #e5e7eb;
      transition: all 0.3s ease;
    }

    .stat-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 25px rgba(0,0,0,0.1);
    }

    .stat-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.5rem;
      flex-shrink: 0;
    }

    .stat-info {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .stat-value {
      font-size: 1.75rem;
      font-weight: 700;
      color: #1a1a2e;
      line-height: 1;
    }

    .stat-label {
      font-size: 0.813rem;
      color: #6c757d;
      margin-top: 4px;
    }

    .stat-change {
      font-size: 0.75rem;
      padding: 4px 10px;
      border-radius: 50px;
      font-weight: 600;
    }

    .stat-change.up {
      background: #d1fae5;
      color: #065f46;
    }

    .stat-change.warning {
      background: #fef3c7;
      color: #92400e;
    }

    .charts-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .chart-card .card-body {
      min-height: 250px;
    }

    .bar-chart {
      display: flex;
      align-items: flex-end;
      gap: 8px;
      height: 200px;
      padding-top: 1rem;
    }

    .bar-item {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      height: 100%;
    }

    .bar-label {
      font-size: 0.75rem;
      color: #6c757d;
      margin-top: 8px;
      text-align: center;
    }

    .bar-track {
      flex: 1;
      width: 100%;
      background: #f3f4f6;
      border-radius: 6px 6px 0 0;
      position: relative;
      display: flex;
      align-items: flex-end;
    }

    .bar-fill {
      width: 100%;
      background: linear-gradient(180deg, #1a1a2e, #0f3460);
      border-radius: 6px 6px 0 0;
      transition: height 0.5s ease;
      position: relative;
      min-height: 4px;
    }

    .bar-fill.absences {
      background: linear-gradient(180deg, #e94560, #d63851);
    }

    .bar-value {
      position: absolute;
      top: -20px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 0.75rem;
      font-weight: 600;
      color: #1a1a2e;
    }

    .activity-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      gap: 1rem;
    }

    .p-0 {
      padding: 0;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @media (max-width: 768px) {
      .charts-row,
      .activity-grid {
        grid-template-columns: 1fr;
      }
      
      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
  `]
})
export class DashboardComponent implements OnInit {
  stats: DashboardStats | null = null;

  constructor(
    private dashboardService: DashboardService,
    private authService: AuthService
  ) {}

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  ngOnInit(): void {
    if (this.isAdmin) {
      this.loadStats();
    }
  }

  loadStats(): void {
    this.dashboardService.getStats().subscribe({
      next: (data) => this.stats = data,
      error: () => {
        // Use mock data if API not available
        this.stats = {
          totalEmployes: 0,
          totalDepartements: 0,
          employesActifs: 0,
          congesEnAttente: 0,
          congesApprouves: 0,
          congesRefuses: 0,
          totalAbsences: 0,
          congesParMois: [],
          absencesParMois: [],
          congesParType: [],
          demandesRecent: [],
          absencesRecent: []
        };
      }
    });
  }

  getBarHeight(value: number, type: string): number {
    const data = type === 'conges' ? this.stats?.congesParMois : this.stats?.absencesParMois;
    const max = Math.max(...(data?.map(d => d.total) || [1]), 1);
    return (value / max) * 100;
  }
}