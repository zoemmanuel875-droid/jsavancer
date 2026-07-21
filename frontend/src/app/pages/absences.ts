import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AbsenceService } from '../services/absence.service';
import { EmployeService } from '../services/employe.service';
import { CongeService } from '../services/conge.service';
import { AuthService } from '../services/auth.service';
import { Absence } from '../models/absence';
import { Employe } from '../models/employe';
import { DemandeConge } from '../models/conge';

@Component({
  selector: 'app-absences',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>{{ isAdmin ? 'Gestion des Absences' : 'Mes Absences' }}</h1>
          <div class="breadcrumb">
            <a routerLink="/dashboard">Dashboard</a> / Absences
          </div>
        </div>
        <button class="btn btn-primary" (click)="openModal()">{{ isAdmin ? '+ Ajouter une absence' : '+ Declarer une absence' }}</button>
      </div>

      <div class="alert alert-success" *ngIf="successMsg">{{ successMsg }}</div>
      <div class="alert alert-danger" *ngIf="errorMsg">{{ errorMsg }}</div>

      <div class="card">
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th *ngIf="isAdmin">Employé</th>
                <th>Debut</th>
                <th>Fin</th>
                <th>Motif</th>
                <th>Type</th>
                <th>Statut</th>
                <th *ngIf="isAdmin">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let a of absences">
                <td *ngIf="isAdmin">{{ a.employe_prenom }} {{ a.employe_nom }}</td>
                <td>{{ a.date_debut | date:'dd/MM/yyyy' }}</td>
                <td>{{ a.date_fin | date:'dd/MM/yyyy' }}</td>
                <td>{{ (a.motif || '') | slice:0:30 }}{{ (a.motif || '').length > 30 ? '...' : '' }}</td>
                <td>
                  <span class="badge" [ngClass]="{
                    'badge-info': a.type === 'justifiee',
                    'badge-warning': a.type === 'non_justifiee'
                  }">{{ a.type === 'justifiee' ? 'Justifiee' : 'Non justifiee' }}</span>
                </td>
                <td>
                  <span class="badge" [ngClass]="{
                    'badge-warning': a.statut === 'en_attente',
                    'badge-success': a.statut === 'validee',
                    'badge-danger': a.statut === 'refusee'
                  }">{{ a.statut === 'en_attente' ? 'En attente' : a.statut === 'validee' ? 'Validee' : 'Refusee' }}</span>
                </td>
                <td *ngIf="isAdmin">
                  <button class="btn btn-sm btn-success" *ngIf="a.statut === 'en_attente'" (click)="valider(a)">Valider</button>
                  <button class="btn btn-sm btn-danger" *ngIf="a.statut === 'en_attente'" (click)="refuser(a)">Refuser</button>
                  <button class="btn btn-sm btn-warning" (click)="edit(a)">Modifier</button>
                  <button class="btn btn-sm btn-danger" (click)="delete(a)">Supprimer</button>
                </td>
              </tr>
              <tr *ngIf="absences.length === 0">
                <td [attr.colspan]="isAdmin ? 7 : 6" class="text-center text-muted">Aucune absence</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>{{ editing ? 'Modifier' : (isAdmin ? 'Ajouter' : 'Declarer') }} une absence</h3>
          <button class="btn btn-sm btn-outline" (click)="closeModal()">X</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-danger" *ngIf="modalError">{{ modalError }}</div>
          <div class="form-group" *ngIf="isAdmin">
            <label class="form-label">Employé</label>
            <select class="form-control" [(ngModel)]="formData.employe_id">
              <option [value]="null">Sélectionner un employé</option>
              <option *ngFor="let e of employes" [value]="e.id">{{ e.prenom }} {{ e.nom }} ({{ e.matricule }})</option>
            </select>
          </div>
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label">Date de debut</label>
              <input class="form-control" type="date" [(ngModel)]="formData.date_debut" />
            </div>
            <div class="form-group">
              <label class="form-label">Date de fin</label>
              <input class="form-control" type="date" [(ngModel)]="formData.date_fin" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Type d'absence</label>
            <select class="form-control" [(ngModel)]="formData.type">
              <option value="justifiee">Justifiee</option>
              <option value="non_justifiee">Non justifiee</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Motif</label>
            <textarea class="form-control" [(ngModel)]="formData.motif"></textarea>
          </div>
          <div class="form-group" *ngIf="isAdmin">
            <label class="form-label">Statut</label>
            <select class="form-control" [(ngModel)]="formData.statut">
              <option value="en_attente">En attente</option>
              <option value="validee">Validée</option>
              <option value="refusee">Refusée</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" (click)="closeModal()">Annuler</button>
          <button class="btn btn-primary" (click)="save()" [disabled]="saving">
            <span class="spinner-sm" *ngIf="saving"></span>
            {{ saving ? 'Envoi...' : (editing ? 'Modifier' : (isAdmin ? 'Ajouter' : 'Declarer')) }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-container { animation: fadeIn 0.3s ease; }
    .breadcrumb { font-size: 0.875rem; color: #6c757d; }
    .breadcrumb a { color: #6c757d; text-decoration: none; }
    .breadcrumb a:hover { color: #1a1a2e; }
    .alert { padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; font-size: 0.875rem; }
    .alert-success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
    .alert-danger { background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
    .spinner-sm { display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%; animation: spin 0.6s linear infinite; margin-right: 6px; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class AbsencesComponent implements OnInit {
  absences: Absence[] = [];
  employes: Employe[] = [];
  demandesConges: DemandeConge[] = [];
  showModal = false;
  editing: Absence | null = null;
  formData: any = { type: 'non_justifiee' };
  saving = false;
  successMsg = '';
  errorMsg = '';
  modalError = '';

  constructor(
    private service: AbsenceService,
    private employeService: EmployeService,
    private congeService: CongeService,
    private authService: AuthService
  ) {}

  get isAdmin(): boolean { return this.authService.isAdmin(); }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.service.getAbsences({}).subscribe({
      next: d => this.absences = d,
      error: () => this.errorMsg = 'Erreur lors du chargement des absences'
    });
    this.congeService.getDemandes({}).subscribe({
      next: d => this.demandesConges = d,
      error: () => {}
    });
    if (this.isAdmin) {
      this.employeService.getEmployes().subscribe(data => this.employes = data);
    }
  }

  openModal(): void {
    this.editing = null;
    this.modalError = '';
    this.formData = { type: 'non_justifiee', date_debut: '', date_fin: '', motif: '', statut: 'en_attente' };
    if (this.isAdmin) {
      this.formData.employe_id = null;
    }
    this.showModal = true;
  }

  edit(a: Absence): void {
    this.editing = a;
    this.formData = {
      employe_id: a.employe_id,
      date_debut: a.date_debut,
      date_fin: a.date_fin,
      motif: a.motif,
      type: a.type,
      statut: a.statut
    };
    this.modalError = '';
    this.showModal = true;
  }

  valider(a: Absence): void {
    this.service.validerAbsence(a.id!).subscribe({
      next: () => {
        this.successMsg = 'Absence validee avec succes.';
        this.load();
      },
      error: () => this.errorMsg = 'Erreur lors de la validation'
    });
  }

  refuser(a: Absence): void {
    this.service.refuserAbsence(a.id!).subscribe({
      next: () => {
        this.successMsg = 'Absence refusee.';
        this.load();
      },
      error: () => this.errorMsg = 'Erreur lors du refus'
    });
  }

  delete(a: Absence): void {
    if (confirm('Supprimer cette absence ?')) {
      this.service.deleteAbsence(a.id!).subscribe({
        next: () => {
          this.successMsg = 'Absence supprimee avec succes.';
          this.load();
        },
        error: () => this.errorMsg = 'Erreur lors de la suppression'
      });
    }
  }

  save(): void {
    this.modalError = '';
    if (this.isAdmin && !this.formData.employe_id) { this.modalError = 'Veuillez sélectionner un employé.'; return; }
    if (!this.formData.date_debut) { this.modalError = 'Veuillez sélectionner une date de début.'; return; }
    if (!this.formData.date_fin) { this.modalError = 'Veuillez sélectionner une date de fin.'; return; }
    if (!this.formData.motif?.trim()) { this.modalError = 'Veuillez saisir le motif de l\'absence.'; return; }
    if (this.formData.date_fin < this.formData.date_debut) { this.modalError = 'La date de fin ne peut pas être antérieure à la date de début.'; return; }

    const targetId = this.formData.employe_id || this.authService.getEmployeId();
    const validationError = this.validateLocally(targetId, this.formData.date_debut, this.formData.date_fin, this.editing?.id || null);
    if (validationError) { this.modalError = validationError; return; }

    this.saving = true;
    const payload = {
      ...this.formData,
      employe_id: targetId,
      statut: this.formData.statut || 'en_attente'
    };

    if (this.editing) {
      this.service.updateAbsence(this.editing.id!, payload).subscribe({
        next: () => {
          this.successMsg = 'Absence modifiée avec succès.';
          this.load();
          this.closeModal();
          this.saving = false;
        },
        error: (err) => {
          this.modalError = err.error?.message || 'Erreur lors de la modification';
          this.saving = false;
        }
      });
    } else {
      this.service.createAbsence(payload).subscribe({
        next: () => {
          this.successMsg = this.isAdmin ? 'Absence ajoutée avec succès.' : 'Absence déclarée avec succès. En attente de validation.';
          this.load();
          this.closeModal();
          this.saving = false;
        },
        error: (err) => {
          this.modalError = err.error?.message || 'Erreur lors de la déclaration';
          this.saving = false;
        }
      });
    }
  }

  private validateLocally(employeId: number, dateDebut: string, dateFin: string, excludeId: number | null): string {
    const today = new Date().toISOString().split('T')[0];
    const empId = Number(employeId);

    const otherAbsences = this.absences.filter(a =>
      Number(a.employe_id) === empId && (excludeId == null || a.id !== excludeId)
    );

    const hasPending = otherAbsences.some(a => a.statut === 'en_attente');
    if (hasPending) {
      return 'Impossible d\'enregistrer cette absence : l\'employé a déjà une absence en attente de traitement.';
    }

    const hasActiveApproved = otherAbsences.some(a =>
      a.statut === 'validee' && (a.date_debut || '') >= today
    );
    if (hasActiveApproved) {
      return 'Impossible d\'enregistrer cette absence : l\'employé a déjà une absence approuvée en cours.';
    }

    const absencesOverlap = otherAbsences.some(a =>
      a.statut !== 'refusee' && a.date_debut <= dateFin && (a.date_fin || a.date_debut) >= dateDebut
    );
    if (absencesOverlap) {
      return 'Impossible d\'enregistrer cette absence : l\'employé a déjà une absence qui chevauche cette période.';
    }

    const congesConflict = this.demandesConges.filter(c =>
      Number(c.employe_id) === empId &&
      ['en_attente', 'accepte'].includes(c.statut) &&
      c.date_debut <= dateFin && c.date_fin >= dateDebut
    );
    if (congesConflict.length > 0) {
      return 'Impossible d\'enregistrer cette absence : l\'employé est déjà en congé sur cette période.';
    }

    return '';
  }

  closeModal(): void { this.showModal = false; this.editing = null; }
}
