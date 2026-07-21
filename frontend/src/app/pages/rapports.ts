import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { RapportService } from '../services/rapport.service';
import { EmployeService } from '../services/employe.service';
import { Employe, Departement } from '../models/employe';

@Component({
  selector: 'app-rapports',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Rapports</h1>
          <div class="breadcrumb">
            <a routerLink="/dashboard">Dashboard</a> / Rapports
          </div>
        </div>
      </div>

      <div class="rapports-grid">
        <div class="card rapport-card"
             *ngFor="let r of rapports"
             [class.active]="activeReport === r.key"
             (click)="selectReport(r)">
          <div class="card-body text-center">
            <div class="rapport-icon">{{ r.icon }}</div>
            <h3>{{ r.nom }}</h3>
            <p>{{ r.description }}</p>
          </div>
        </div>
      </div>

      <div class="report-section" *ngIf="activeReport">
        <div class="card">
          <div class="card-header d-flex justify-content-between align-items-center">
            <h3>{{ getReportTitle() }}</h3>
            <div class="d-flex gap-2" *ngIf="reportData && !loading">
              <button class="btn btn-sm btn-success" (click)="exportExcel()">Exporter Excel</button>
              <button class="btn btn-sm btn-danger" (click)="exportPdf()">Exporter PDF</button>
            </div>
          </div>
          <div class="card-body">

            <div class="select-row" *ngIf="activeReport === 'employe'">
              <label>Sélectionner un employé :</label>
              <select class="form-select" [(ngModel)]="selectedEmployeId" (change)="onEmployeChange()">
                <option [ngValue]="null">-- Choisir un employé --</option>
                <option *ngFor="let e of employes" [ngValue]="e.id">{{ e.prenom }} {{ e.nom }} ({{ e.matricule }})</option>
              </select>
            </div>

            <div class="select-row" *ngIf="activeReport === 'departement'">
              <label>Sélectionner un département :</label>
              <select class="form-select" [(ngModel)]="selectedDepartementId" (change)="onDepartementChange()">
                <option [ngValue]="null">-- Choisir un département --</option>
                <option *ngFor="let d of departements" [ngValue]="d.id">{{ d.nom }}</option>
              </select>
            </div>

            <div class="text-center py-5" *ngIf="loading">
              <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Chargement...</span>
              </div>
              <p class="mt-2 text-muted">Chargement des données...</p>
            </div>

            <div class="empty-state" *ngIf="!loading && emptyMessage">
              <div class="empty-icon">📭</div>
              <h4>Aucune donnée disponible</h4>
              <p>{{ emptyMessage }}</p>
            </div>

            <div *ngIf="!loading && reportData && !emptyMessage">

              <div class="stats-row" *ngIf="activeReport === 'journalier'">
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.totalEmployes }}</div>
                  <div class="stat-label">Total employés</div>
                </div>
                <div class="stat-box green">
                  <div class="stat-value">{{ reportData.presentsAujourdhui }}</div>
                  <div class="stat-label">Présents</div>
                </div>
                <div class="stat-box red">
                  <div class="stat-value">{{ reportData.absencesAujourdhui }}</div>
                  <div class="stat-label">Absents</div>
                </div>
                <div class="stat-box blue">
                  <div class="stat-value">{{ reportData.congesAujourdhui }}</div>
                  <div class="stat-label">En congé</div>
                </div>
              </div>

              <div class="stats-row" *ngIf="activeReport === 'mensuel'">
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.totalAbsences }}</div>
                  <div class="stat-label">Absences du mois</div>
                </div>
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.totalConges }}</div>
                  <div class="stat-label">Congés du mois</div>
                </div>
                <div class="stat-box red" *ngIf="reportData.absencesParStatut">
                  <div class="stat-value">{{ getStatutCount(reportData.absencesParStatut, 'en_attente') }}</div>
                  <div class="stat-label">Absences en attente</div>
                </div>
                <div class="stat-box blue" *ngIf="reportData.congesParStatut">
                  <div class="stat-value">{{ getStatutCount(reportData.congesParStatut, 'en_attente') }}</div>
                  <div class="stat-label">Congés en attente</div>
                </div>
              </div>

              <div class="stats-row" *ngIf="activeReport === 'annuel'">
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.totalAbsences }}</div>
                  <div class="stat-label">Absences de l'année</div>
                </div>
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.totalConges }}</div>
                  <div class="stat-label">Congés de l'année</div>
                </div>
              </div>

              <div class="stats-row" *ngIf="activeReport === 'employe' && reportData.employe">
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.totalAbsences }}</div>
                  <div class="stat-label">Absences</div>
                </div>
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.totalConges }}</div>
                  <div class="stat-label">Congés</div>
                </div>
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.totalJoursConge }}</div>
                  <div class="stat-label">Jours de congé</div>
                </div>
              </div>

              <div class="stats-row" *ngIf="activeReport === 'departement' && reportData.departement">
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.totalEmployes }}</div>
                  <div class="stat-label">Employés</div>
                </div>
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.totalAbsences }}</div>
                  <div class="stat-label">Absences</div>
                </div>
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.totalConges }}</div>
                  <div class="stat-label">Congés</div>
                </div>
              </div>

              <div class="stats-row" *ngIf="activeReport === 'conges'">
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.total }}</div>
                  <div class="stat-label">Total demandes</div>
                </div>
                <div class="stat-box blue">
                  <div class="stat-value">{{ reportData.enAttente }}</div>
                  <div class="stat-label">En attente</div>
                </div>
                <div class="stat-box green">
                  <div class="stat-value">{{ reportData.approuves }}</div>
                  <div class="stat-label">Approuvés</div>
                </div>
                <div class="stat-box red">
                  <div class="stat-value">{{ reportData.refuses }}</div>
                  <div class="stat-label">Refusés</div>
                </div>
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.totalJours }}</div>
                  <div class="stat-label">Jours totaux</div>
                </div>
              </div>

              <div class="stats-row" *ngIf="activeReport === 'absences'">
                <div class="stat-box">
                  <div class="stat-value">{{ reportData.total }}</div>
                  <div class="stat-label">Total absences</div>
                </div>
                <div class="stat-box blue">
                  <div class="stat-value">{{ reportData.enAttente }}</div>
                  <div class="stat-label">En attente</div>
                </div>
                <div class="stat-box green">
                  <div class="stat-value">{{ reportData.validees }}</div>
                  <div class="stat-label">Validées</div>
                </div>
                <div class="stat-box red">
                  <div class="stat-value">{{ reportData.refusees }}</div>
                  <div class="stat-label">Refusées</div>
                </div>
              </div>

              <div class="breakdown-section" *ngIf="activeReport === 'annuel'">
                <div class="breakdown-grid">
                  <div class="breakdown-card" *ngIf="reportData.absencesParMois?.length">
                    <h5>Absences par mois</h5>
                    <div class="bar-chart">
                      <div class="bar-item" *ngFor="let item of reportData.absencesParMois">
                        <span class="bar-label">{{ getMonthName(item.mois) }}</span>
                        <div class="bar-track">
                          <div class="bar-fill red" [style.width.%]="getBarPercent(item.total, getMaxVal(reportData.absencesParMois))"></div>
                        </div>
                        <span class="bar-value">{{ item.total }}</span>
                      </div>
                    </div>
                  </div>
                  <div class="breakdown-card" *ngIf="reportData.congesParMois?.length">
                    <h5>Congés par mois</h5>
                    <div class="bar-chart">
                      <div class="bar-item" *ngFor="let item of reportData.congesParMois">
                        <span class="bar-label">{{ getMonthName(item.mois) }}</span>
                        <div class="bar-track">
                          <div class="bar-fill blue" [style.width.%]="getBarPercent(item.total, getMaxVal(reportData.congesParMois))"></div>
                        </div>
                        <span class="bar-value">{{ item.total }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="breakdown-section" *ngIf="activeReport === 'conges' && reportData.parType?.length">
                <h5>Répartition par type de congé</h5>
                <div class="bar-chart">
                  <div class="bar-item" *ngFor="let item of reportData.parType">
                    <span class="bar-label">{{ item.type || 'Non défini' }}</span>
                    <div class="bar-track">
                      <div class="bar-fill blue" [style.width.%]="getBarPercent(item.total, getMaxVal(reportData.parType))"></div>
                    </div>
                    <span class="bar-value">{{ item.total }}</span>
                  </div>
                </div>
              </div>

              <div class="breakdown-section" *ngIf="activeReport === 'absences' && reportData.topEmployes?.length">
                <h5>Top employés avec le plus d'absences</h5>
                <div class="bar-chart">
                  <div class="bar-item" *ngFor="let item of reportData.topEmployes">
                    <span class="bar-label">{{ item.prenom }} {{ item.nom }}</span>
                    <div class="bar-track">
                      <div class="bar-fill red" [style.width.%]="getBarPercent(item.total, getMaxVal(reportData.topEmployes))"></div>
                    </div>
                    <span class="bar-value">{{ item.total }}</span>
                  </div>
                </div>
              </div>

              <div class="table-responsive" *ngIf="getTableData().length > 0">
                <table class="table table-hover">
                  <thead>
                    <tr>
                      <th *ngFor="let h of getTableHeaders()">{{ h }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let row of getTableData()">
                      <td *ngFor="let cell of row">{{ cell }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

            </div>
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

    .rapports-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 1rem;
      margin-bottom: 2rem;
    }

    .rapport-card {
      cursor: pointer;
      transition: all 0.3s ease;
    }
    .rapport-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 30px rgba(0,0,0,0.1);
    }
    .rapport-card.active {
      border: 2px solid #0d6efd;
      box-shadow: 0 0 15px rgba(13,110,253,0.2);
    }
    .rapport-icon { font-size: 2.5rem; margin-bottom: 0.5rem; }
    .rapport-card h3 { font-size: 1rem; margin-bottom: 0.25rem; }
    .rapport-card p { font-size: 0.8rem; color: #6c757d; margin: 0; }

    .report-section { margin-top: 1rem; animation: fadeIn 0.3s ease; }
    .report-section .card-header h3 { margin: 0; font-size: 1.25rem; }

    .select-row {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .select-row label { font-weight: 600; white-space: nowrap; }
    .select-row select { max-width: 400px; }

    .stats-row {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .stat-box {
      background: #f8f9fa;
      border-radius: 10px;
      padding: 1rem;
      text-align: center;
    }
    .stat-box.green { background: #d4edda; }
    .stat-box.red { background: #f8d7da; }
    .stat-box.blue { background: #d1ecf1; }
    .stat-value { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; }
    .stat-label { font-size: 0.8rem; color: #6c757d; margin-top: 0.25rem; }

    .empty-state {
      text-align: center;
      padding: 3rem;
    }
    .empty-icon { font-size: 4rem; margin-bottom: 1rem; }
    .empty-state h4 { color: #6c757d; }
    .empty-state p { color: #adb5bd; }

    .breakdown-section { margin-bottom: 1.5rem; }
    .breakdown-section h5 { font-weight: 600; margin-bottom: 0.75rem; }
    .breakdown-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }
    .breakdown-card h5 { font-weight: 600; margin-bottom: 0.75rem; }

    .bar-chart { display: flex; flex-direction: column; gap: 0.5rem; }
    .bar-item { display: flex; align-items: center; gap: 0.5rem; }
    .bar-label { min-width: 120px; font-size: 0.85rem; text-align: right; }
    .bar-track {
      flex: 1;
      height: 22px;
      background: #e9ecef;
      border-radius: 4px;
      overflow: hidden;
    }
    .bar-fill {
      height: 100%;
      border-radius: 4px;
      min-width: 2px;
      transition: width 0.4s ease;
    }
    .bar-fill.red { background: #dc3545; }
    .bar-fill.blue { background: #0d6efd; }
    .bar-fill.green { background: #198754; }
    .bar-value { min-width: 30px; font-size: 0.85rem; font-weight: 600; }

    .table-responsive { margin-top: 1rem; }
    .table th { font-size: 0.85rem; white-space: nowrap; }
    .table td { font-size: 0.85rem; }

    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

    @media (max-width: 768px) {
      .breakdown-grid { grid-template-columns: 1fr; }
      .stats-row { grid-template-columns: 1fr 1fr; }
      .rapports-grid { grid-template-columns: 1fr 1fr; }
    }
  `]
})
export class RapportsComponent {
  rapports = [
    { key: 'journalier', icon: '📋', nom: 'Rapport Journalier', description: 'Récapitulatif des présences et absences du jour' },
    { key: 'mensuel', icon: '📊', nom: 'Rapport Mensuel', description: 'Statistiques complètes du mois en cours' },
    { key: 'annuel', icon: '📈', nom: 'Rapport Annuel', description: 'Bilan annuel des congés et absences' },
    { key: 'employe', icon: '👤', nom: 'Rapport par Employé', description: 'Historique détaillé d\'un employé' },
    { key: 'departement', icon: '🏢', nom: 'Rapport par Département', description: 'Statistiques par département' },
    { key: 'conges', icon: '🏖️', nom: 'Rapport des Congés', description: 'Analyse des demandes de congés' },
    { key: 'absences', icon: '🚫', nom: 'Rapport des Absences', description: 'Analyse des absences' },
    { key: 'export-excel', icon: '📤', nom: 'Export Excel', description: 'Exporter toutes les données en Excel' },
    { key: 'export-pdf', icon: '📄', nom: 'Export PDF', description: 'Exporter toutes les données en PDF' }
  ];

  activeReport: string | null = null;
  reportData: any = null;
  loading = false;
  emptyMessage = '';

  employes: Employe[] = [];
  departements: Departement[] = [];
  selectedEmployeId: number | null = null;
  selectedDepartementId: number | null = null;

  private readonly MONTH_NAMES = [
    '', 'Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin',
    'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'
  ];

  constructor(
    private rapportService: RapportService,
    private employeService: EmployeService
  ) {
    this.loadSelectionData();
  }

  private loadSelectionData(): void {
    this.employeService.getEmployes().subscribe({
      next: (data) => this.employes = data,
      error: () => this.employes = []
    });
    this.employeService.getDepartements().subscribe({
      next: (data) => this.departements = data,
      error: () => this.departements = []
    });
  }

  selectReport(r: any): void {
    if (r.key === 'export-excel') {
      this.exportAllExcel();
      return;
    }
    if (r.key === 'export-pdf') {
      this.exportAllPdf();
      return;
    }
    this.activeReport = r.key;
    this.reportData = null;
    this.emptyMessage = '';
    this.selectedEmployeId = null;
    this.selectedDepartementId = null;
    this.loadReportData();
  }

  getReportTitle(): string {
    const r = this.rapports.find(x => x.key === this.activeReport);
    return r ? r.nom : '';
  }

  loadReportData(): void {
    this.loading = true;
    this.emptyMessage = '';

    const handleNext = (data: any) => {
      this.reportData = data;
      this.emptyMessage = this.checkEmpty(data);
      this.loading = false;
    };
    const handleError = () => {
      this.reportData = null;
      this.emptyMessage = 'Erreur lors du chargement des données.';
      this.loading = false;
    };

    switch (this.activeReport) {
      case 'journalier':
        this.rapportService.getJournalier().subscribe({ next: handleNext, error: handleError });
        break;
      case 'mensuel':
        this.rapportService.getMensuel().subscribe({ next: handleNext, error: handleError });
        break;
      case 'annuel':
        this.rapportService.getAnnuel().subscribe({ next: handleNext, error: handleError });
        break;
      case 'conges':
        this.rapportService.getConges().subscribe({ next: handleNext, error: handleError });
        break;
      case 'absences':
        this.rapportService.getAbsences().subscribe({ next: handleNext, error: handleError });
        break;
      default:
        this.loading = false;
        break;
    }
  }

  onEmployeChange(): void {
    if (!this.selectedEmployeId) {
      this.reportData = null;
      this.emptyMessage = 'Veuillez sélectionner un employé.';
      return;
    }
    this.loading = true;
    this.emptyMessage = '';
    this.rapportService.getEmploye(this.selectedEmployeId).subscribe({
      next: (data) => {
        this.reportData = data;
        this.emptyMessage = this.checkEmpty(data);
        this.loading = false;
      },
      error: () => {
        this.reportData = null;
        this.emptyMessage = 'Erreur lors du chargement.';
        this.loading = false;
      }
    });
  }

  onDepartementChange(): void {
    if (!this.selectedDepartementId) {
      this.reportData = null;
      this.emptyMessage = 'Veuillez sélectionner un département.';
      return;
    }
    this.loading = true;
    this.emptyMessage = '';
    this.rapportService.getDepartement(this.selectedDepartementId).subscribe({
      next: (data) => {
        this.reportData = data;
        this.emptyMessage = this.checkEmpty(data);
        this.loading = false;
      },
      error: () => {
        this.reportData = null;
        this.emptyMessage = 'Erreur lors du chargement.';
        this.loading = false;
      }
    });
  }

  private checkEmpty(data: any): string {
    if (!data) return 'Aucune donnée disponible.';
    if (this.activeReport === 'journalier') {
      if (data.totalEmployes === 0) return 'Aucun employé enregistré dans le système.';
      if (data.absencesAujourdhui === 0 && data.congesAujourdhui === 0) return 'Aucune absence ni congé enregistré pour aujourd\'hui.';
    }
    if (this.activeReport === 'mensuel') {
      if (data.totalAbsences === 0 && data.totalConges === 0) return 'Aucune absence ni congé pour ce mois.';
    }
    if (this.activeReport === 'annuel') {
      if (data.totalAbsences === 0 && data.totalConges === 0) return 'Aucune absence ni congé pour cette année.';
    }
    if (this.activeReport === 'employe') {
      if (!data.employe) return 'Employé non trouvé.';
      if (data.totalAbsences === 0 && data.totalConges === 0) return 'Cet employé n\'a aucune absence ni congé enregistré.';
    }
    if (this.activeReport === 'departement') {
      if (!data.departement) return 'Département non trouvé.';
      if (data.totalEmployes === 0) return 'Aucun employé dans ce département.';
    }
    if (this.activeReport === 'conges') {
      if (data.total === 0) return 'Aucune demande de congé enregistrée.';
    }
    if (this.activeReport === 'absences') {
      if (data.total === 0) return 'Aucune absence enregistrée.';
    }
    return '';
  }

  getStatutCount(statuts: { [key: string]: number }, key: string): number {
    return statuts?.[key] || 0;
  }

  getMonthName(monthNumber: number): string {
    return this.MONTH_NAMES[monthNumber] || `Mois ${monthNumber}`;
  }

  getBarPercent(value: number, max: number): number {
    if (!max || max === 0) return 0;
    return (value / max) * 100;
  }

  getMaxVal(items: any[]): number {
    if (!items || items.length === 0) return 0;
    return Math.max(...items.map(i => i.total || 0));
  }

  getTableHeaders(): string[] {
    switch (this.activeReport) {
      case 'journalier':
        return ['Nom', 'Prénom', 'Matricule', 'Type', 'Date', 'Statut'];
      case 'mensuel':
        return ['Nom', 'Prénom', 'Matricule', 'Type', 'Date', 'Statut'];
      case 'annuel':
        return ['Nom', 'Prénom', 'Matricule', 'Type', 'Date/Début', 'Fin', 'Statut'];
      case 'employe':
        return ['Type', 'Date/Début', 'Fin', 'Motif', 'Statut'];
      case 'departement':
        return ['Nom', 'Prénom', 'Type', 'Date', 'Statut'];
      case 'conges':
        return ['Employé', 'Matricule', 'Département', 'Type', 'Date début', 'Date fin', 'Statut'];
      case 'absences':
        return ['Employé', 'Matricule', 'Département', 'Date', 'Motif', 'Statut'];
      default:
        return [];
    }
  }

  getTableData(): any[][] {
    if (!this.reportData) return [];

    switch (this.activeReport) {
      case 'journalier': {
        const rows: any[][] = [];
        (this.reportData.absences || []).forEach((a: any) => {
          rows.push([a.nom || '', a.prenom || '', a.matricule || '', 'Absence', a.date_absence || '', this.formatStatutAbsence(a.statut)]);
        });
        (this.reportData.conges || []).forEach((c: any) => {
          rows.push([c.nom || '', c.prenom || '', c.matricule || '', 'Congé', c.date_debut || '', this.formatStatutConge(c.statut)]);
        });
        return rows;
      }
      case 'mensuel': {
        const rows: any[][] = [];
        (this.reportData.absences || []).forEach((a: any) => {
          rows.push([a.nom || '', a.prenom || '', a.matricule || '', 'Absence', a.date_absence || '', this.formatStatutAbsence(a.statut)]);
        });
        (this.reportData.conges || []).forEach((c: any) => {
          rows.push([c.nom || '', c.prenom || '', c.matricule || '', 'Congé', c.date_debut || '', this.formatStatutConge(c.statut)]);
        });
        return rows;
      }
      case 'annuel': {
        const rows: any[][] = [];
        (this.reportData.absences || []).forEach((a: any) => {
          rows.push([a.nom || '', a.prenom || '', a.matricule || '', 'Absence', a.date_absence || '', '', this.formatStatutAbsence(a.statut)]);
        });
        (this.reportData.conges || []).forEach((c: any) => {
          rows.push([c.nom || '', c.prenom || '', c.matricule || '', 'Congé', c.date_debut || '', c.date_fin || '', this.formatStatutConge(c.statut)]);
        });
        return rows;
      }
      case 'employe': {
        const rows: any[][] = [];
        (this.reportData.absences || []).forEach((a: any) => {
          rows.push(['Absence', a.date_absence || '', '', a.motif || '', this.formatStatutAbsence(a.statut)]);
        });
        (this.reportData.conges || []).forEach((c: any) => {
          rows.push(['Congé', c.date_debut || '', c.date_fin || '', c.motif || '', this.formatStatutConge(c.statut)]);
        });
        return rows;
      }
      case 'departement': {
        const rows: any[][] = [];
        (this.reportData.absences || []).forEach((a: any) => {
          rows.push([a.nom || '', a.prenom || '', 'Absence', a.date_absence || '', this.formatStatutAbsence(a.statut)]);
        });
        (this.reportData.conges || []).forEach((c: any) => {
          rows.push([c.nom || '', c.prenom || '', 'Congé', c.date_debut || '', this.formatStatutConge(c.statut)]);
        });
        return rows;
      }
      case 'conges': {
        return (this.reportData.conges || []).map((c: any) => [
          `${c.prenom || ''} ${c.nom || ''}`,
          c.matricule || '',
          c.departement || '',
          c.type_conge || '',
          c.date_debut || '',
          c.date_fin || '',
          this.formatStatutConge(c.statut)
        ]);
      }
      case 'absences': {
        return (this.reportData.absences || []).map((a: any) => [
          `${a.prenom || ''} ${a.nom || ''}`,
          a.matricule || '',
          a.departement || '',
          a.date_absence || '',
          a.motif || '',
          this.formatStatutAbsence(a.statut)
        ]);
      }
      default:
        return [];
    }
  }

  private formatStatutConge(statut: string): string {
    const s = (statut || '').toLowerCase().trim();
    if (['approuvé', 'approuve', 'approved', 'accepte', 'accepté', 'accepted'].includes(s)) return 'Approuvé';
    if (['refusé', 'refuse', 'rejected', 'refused'].includes(s)) return 'Refusé';
    return 'En attente';
  }

  private formatStatutAbsence(statut: string): string {
    const s = (statut || '').toLowerCase().trim();
    if (['validé', 'validee', 'validated', 'approved'].includes(s)) return 'Validée';
    if (['refusé', 'refusee', 'refused', 'rejected'].includes(s)) return 'Refusée';
    return 'En attente';
  }

  exportExcel(): void {
    if (!confirm(`Voulez-vous vraiment exporter le rapport "${this.getReportTitle()}" au format Excel ?`)) return;
    const title = `Rapport - ${this.getReportTitle()}`;
    const headers = this.getTableHeaders();
    const data = this.getTableData();
    this.generateExcel(headers, data, title);
  }

  exportPdf(): void {
    if (!confirm(`Voulez-vous vraiment exporter le rapport "${this.getReportTitle()}" au format PDF ?`)) return;
    const title = `Rapport - ${this.getReportTitle()}`;
    const headers = this.getTableHeaders();
    const data = this.getTableData();
    this.generatePdf(headers, data, title);
  }

  exportAllExcel(): void {
    if (!confirm('Voulez-vous vraiment exporter toutes les données au format Excel ?')) return;
    this.loading = true;
    this.rapportService.getTout().subscribe({
      next: (data) => {
        const wb = XLSX.utils.book_new();

        if (data.absences?.length) {
          const ws = XLSX.utils.json_to_sheet(data.absences.map((a: any) => ({
            'Employé': `${a.prenom || ''} ${a.nom || ''}`,
            'Matricule': a.matricule || '',
            'Département': a.departement || '',
            'Date': a.date_absence || '',
            'Motif': a.motif || '',
            'Statut': this.formatStatutAbsence(a.statut)
          })));
          XLSX.utils.book_append_sheet(wb, ws, 'Absences');
        }

        if (data.conges?.length) {
          const ws = XLSX.utils.json_to_sheet(data.conges.map((c: any) => ({
            'Employé': `${c.prenom || ''} ${c.nom || ''}`,
            'Matricule': c.matricule || '',
            'Département': c.departement || '',
            'Type': c.type_conge || '',
            'Date début': c.date_debut || '',
            'Date fin': c.date_fin || '',
            'Motif': c.motif || '',
            'Statut': this.formatStatutConge(c.statut)
          })));
          XLSX.utils.book_append_sheet(wb, ws, 'Congés');
        }

        if (data.employes?.length) {
          const ws = XLSX.utils.json_to_sheet(data.employes.map((e: any) => ({
            'Matricule': e.matricule || '',
            'Nom': e.nom || '',
            'Prénom': e.prenom || '',
            'Poste': e.poste || '',
            'Département': e.departement || '',
            'Email': e.email || '',
            'Téléphone': e.telephone || ''
          })));
          XLSX.utils.book_append_sheet(wb, ws, 'Employés');
        }

        const hasData = (data.absences?.length || 0) + (data.conges?.length || 0) + (data.employes?.length || 0);
        if (hasData === 0) {
          const ws = XLSX.utils.aoa_to_sheet([['Aucune donnée disponible']]);
          XLSX.utils.book_append_sheet(wb, ws, 'Vide');
        }

        XLSX.writeFile(wb, 'Export_Complet.xlsx');
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        alert('Erreur lors de l\'export.');
      }
    });
  }

  exportAllPdf(): void {
    if (!confirm('Voulez-vous vraiment exporter toutes les données au format PDF ?')) return;
    this.loading = true;
    this.rapportService.getTout().subscribe({
      next: (data) => {
        const doc = new jsPDF();
        let y = 16;

        doc.setFontSize(16);
        doc.text('Export Complet - Gestion des Absences et Congés', 14, y);
        y += 10;
        doc.setFontSize(10);
        doc.text(`Généré le ${new Date().toLocaleDateString('fr-FR')}`, 14, y);
        y += 10;

        if (data.employes?.length) {
          doc.setFontSize(13);
          doc.text('Employés', 14, y);
          y += 2;
          autoTable(doc, {
            head: [['Matricule', 'Nom', 'Prénom', 'Poste', 'Département']],
            body: data.employes.map((e: any) => [e.matricule || '', e.nom || '', e.prenom || '', e.poste || '', e.departement || '']),
            startY: y,
            styles: { fontSize: 8 }
          });
          y = (doc as any).lastAutoTable.finalY + 10;
        }

        if (data.absences?.length) {
          if (y > 250) { doc.addPage(); y = 16; }
          doc.setFontSize(13);
          doc.text('Absences', 14, y);
          y += 2;
          autoTable(doc, {
            head: [['Employé', 'Date', 'Motif', 'Statut']],
            body: data.absences.map((a: any) => [`${a.prenom || ''} ${a.nom || ''}`, a.date_absence || '', a.motif || '', this.formatStatutAbsence(a.statut)]),
            startY: y,
            styles: { fontSize: 8 }
          });
          y = (doc as any).lastAutoTable.finalY + 10;
        }

        if (data.conges?.length) {
          if (y > 250) { doc.addPage(); y = 16; }
          doc.setFontSize(13);
          doc.text('Congés', 14, y);
          y += 2;
          autoTable(doc, {
            head: [['Employé', 'Type', 'Date début', 'Date fin', 'Statut']],
            body: data.conges.map((c: any) => [`${c.prenom || ''} ${c.nom || ''}`, c.type_conge || '', c.date_debut || '', c.date_fin || '', this.formatStatutConge(c.statut)]),
            startY: y,
            styles: { fontSize: 8 }
          });
        }

        const hasData = (data.absences?.length || 0) + (data.conges?.length || 0) + (data.employes?.length || 0);
        if (hasData === 0) {
          doc.setFontSize(12);
          doc.text('Aucune donnée disponible.', 14, y);
        }

        doc.save('Export_Complet.pdf');
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        alert('Erreur lors de l\'export.');
      }
    });
  }

  private generateExcel(headers: string[], data: any[][], title: string): void {
    if (data.length === 0) {
      alert('Aucune donnée à exporter.');
      return;
    }
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...data]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Rapport');
    XLSX.writeFile(workbook, `${title.replace(/[^a-z0-9]/gi, '_')}.xlsx`);
  }

  private generatePdf(headers: string[], data: any[][], title: string): void {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(title, 14, 16);
    doc.setFontSize(10);
    doc.text(`Généré le ${new Date().toLocaleDateString('fr-FR')}`, 14, 22);

    if (data.length === 0) {
      doc.setFontSize(12);
      doc.text('Aucune donnée disponible.', 14, 32);
    } else {
      autoTable(doc, {
        head: [headers],
        body: data,
        startY: 28,
        styles: { fontSize: 8 }
      });
    }
    doc.save(`${title.replace(/[^a-z0-9]/gi, '_')}.pdf`);
  }
}
