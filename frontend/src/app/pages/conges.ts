import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CongeService } from '../services/conge.service';
import { EmployeService } from '../services/employe.service';
import { AbsenceService } from '../services/absence.service';
import { AuthService } from '../services/auth.service';
import { DemandeConge, TypeConge } from '../models/conge';
import { Employe } from '../models/employe';
import { Absence } from '../models/absence';

@Component({
  selector: 'app-conges',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>{{ isAdmin ? 'Gestion des Congés' : 'Mes Congés' }}</h1>
          <div class="breadcrumb">
            <a routerLink="/dashboard">Dashboard</a> / Congés
          </div>
        </div>
        <button class="btn btn-primary" (click)="openModal()">{{ isAdmin ? '+ Ajouter un congé' : '+ Nouvelle demande' }}</button>
      </div>

      <div class="alert alert-success" *ngIf="successMsg">{{ successMsg }}</div>
      <div class="alert alert-danger" *ngIf="errorMsg">{{ errorMsg }}</div>

      <div class="card">
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th *ngIf="isAdmin">Employé</th>
                <th>Type</th>
                <th>Début</th>
                <th>Fin</th>
                <th>Jours</th>
                <th>Statut</th>
                <th *ngIf="isAdmin">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let d of demandes">
                <td *ngIf="isAdmin">{{ d.employe_prenom }} {{ d.employe_nom }}</td>
                <td>{{ d.type_conge_nom }}</td>
                <td>{{ d.date_debut | date:'dd/MM/yyyy' }}</td>
                <td>{{ d.date_fin | date:'dd/MM/yyyy' }}</td>
                <td><strong>{{ d.nombre_jours }}</strong></td>
                <td>
                  <span class="badge" [ngClass]="{
                    'badge-warning': d.statut === 'en_attente',
                    'badge-success': d.statut === 'accepte',
                    'badge-danger': d.statut === 'refuse',
                    'badge-gray': d.statut === 'annule'
                  }">{{ d.statut === 'en_attente' ? 'En attente' : d.statut === 'accepte' ? 'Approuvé' : d.statut === 'refuse' ? 'Refusé' : d.statut }}</span>
                </td>
                <td *ngIf="isAdmin">
                  <button class="btn btn-sm btn-success" *ngIf="d.statut === 'en_attente'" (click)="approuver(d)">Approuver</button>
                  <button class="btn btn-sm btn-danger" *ngIf="d.statut === 'en_attente'" (click)="refuser(d)">Refuser</button>
                  <button class="btn btn-sm btn-warning" (click)="editConge(d)">Modifier</button>
                  <button class="btn btn-sm btn-danger" (click)="deleteConge(d)">Supprimer</button>
                </td>
              </tr>
              <tr *ngIf="demandes.length === 0">
                <td [attr.colspan]="isAdmin ? 7 : 6" class="text-center text-muted">Aucune demande</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>{{ editingConge ? 'Modifier le congé' : isAdmin ? 'Ajouter un congé' : 'Nouvelle demande de congé' }}</h3>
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
          <div class="form-group">
            <label class="form-label">Type de congé</label>
            <select class="form-control" [(ngModel)]="formData.type_conge_id">
              <option [value]="null">Sélectionner</option>
              <option *ngFor="let t of typesConge" [value]="t.id">{{ t.nom }} (max {{ t.nombre_jours_max }} jours)</option>
            </select>
          </div>
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label">Date de début</label>
              <input class="form-control" type="date" [(ngModel)]="formData.date_debut" (change)="calcJours()" />
            </div>
            <div class="form-group">
              <label class="form-label">Date de fin</label>
              <input class="form-control" type="date" [(ngModel)]="formData.date_fin" (change)="calcJours()" />
            </div>
          </div>
          <div class="form-group" *ngIf="formData.date_debut && formData.date_fin">
            <p style="font-size:0.875rem;color:#6c757d;">
              Nombre de jours : <strong>{{ formData.nombre_jours || 0 }}</strong>
            </p>
          </div>
          <div class="form-group">
            <label class="form-label">Motif</label>
            <textarea class="form-control" [(ngModel)]="formData.motif"></textarea>
          </div>
          <div class="form-group" *ngIf="isAdmin">
            <label class="form-label">Statut</label>
            <select class="form-control" [(ngModel)]="formData.statut">
              <option value="en_attente">En attente</option>
              <option value="accepte">Approuvé</option>
              <option value="refuse">Refusé</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" (click)="closeModal()">Annuler</button>
          <button class="btn btn-primary" (click)="save()" [disabled]="saving">
            <span class="spinner-sm" *ngIf="saving"></span>
            {{ saving ? 'Envoi...' : (editingConge ? 'Modifier' : (isAdmin ? 'Ajouter' : 'Envoyer la demande')) }}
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
export class CongesComponent implements OnInit {
  demandes: DemandeConge[] = [];
  typesConge: TypeConge[] = [];
  employes: Employe[] = [];
  absences: Absence[] = [];
  showModal = false;
  editingConge: DemandeConge | null = null;
  formData: any = {};
  saving = false;
  successMsg = '';
  errorMsg = '';
  modalError = '';

  constructor(
    private service: CongeService,
    private employeService: EmployeService,
    private absenceService: AbsenceService,
    private authService: AuthService
  ) {}

  get isAdmin(): boolean { return this.authService.isAdmin(); }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.service.getDemandes({}).subscribe({
      next: d => this.demandes = d,
      error: () => this.errorMsg = 'Erreur lors du chargement des demandes'
    });
    this.service.getTypesConge().subscribe(t => this.typesConge = t.filter(t => t.actif));
    this.absenceService.getAbsences({}).subscribe({
      next: d => this.absences = d,
      error: () => {}
    });
    if (this.isAdmin) {
      this.employeService.getEmployes().subscribe(data => this.employes = data);
    }
  }

  openModal(): void {
    this.editingConge = null;
    this.modalError = '';
    this.formData = {
      type_conge_id: '',
      date_debut: '',
      date_fin: '',
      nombre_jours: 1,
      motif: '',
      statut: 'en_attente'
    };
    if (this.isAdmin) {
      this.formData.employe_id = null;
    }
    this.showModal = true;
  }

  editConge(d: DemandeConge): void {
    this.editingConge = d;
    this.modalError = '';
    this.formData = {
      employe_id: d.employe_id,
      type_conge_id: d.type_conge_id,
      date_debut: d.date_debut,
      date_fin: d.date_fin,
      nombre_jours: d.nombre_jours,
      motif: d.motif,
      statut: d.statut
    };
    this.showModal = true;
  }

  deleteConge(d: DemandeConge): void {
    if (confirm('Supprimer la demande de congé de ' + d.employe_prenom + ' ' + d.employe_nom + ' ?')) {
      this.service.deleteDemande(d.id!).subscribe({
        next: () => {
          this.successMsg = 'Demande de congé supprimée avec succès.';
          this.load();
        },
        error: () => this.errorMsg = 'Erreur lors de la suppression'
      });
    }
  }

  calcJours(): void {
    if (this.formData.date_debut && this.formData.date_fin) {
      const start = new Date(this.formData.date_debut);
      const end = new Date(this.formData.date_fin);
      this.formData.nombre_jours = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
    }
  }

  save(): void {
    this.modalError = '';
    if (this.isAdmin && !this.formData.employe_id) { this.modalError = 'Veuillez sélectionner un employé.'; return; }
    if (!this.formData.type_conge_id) { this.modalError = 'Veuillez sélectionner un type de congé.'; return; }
    if (!this.formData.date_debut) { this.modalError = 'Veuillez sélectionner une date de début.'; return; }
    if (!this.formData.date_fin) { this.modalError = 'Veuillez sélectionner une date de fin.'; return; }
    if (!this.formData.motif?.trim()) { this.modalError = 'Veuillez saisir le motif de la demande.'; return; }
    if (this.formData.date_fin < this.formData.date_debut) { this.modalError = 'La date de fin ne peut pas être antérieure à la date de début.'; return; }

    const targetId = this.formData.employe_id || this.authService.getEmployeId();
    const validationError = this.validateLocally(targetId, this.formData.date_debut, this.formData.date_fin, this.editingConge?.id || null);
    if (validationError) { this.modalError = validationError; return; }

    this.saving = true;
    const payload = {
      ...this.formData,
      employe_id: targetId,
      statut: this.formData.statut || 'en_attente'
    };

    if (this.editingConge) {
      this.service.updateDemande(this.editingConge.id!, payload).subscribe({
        next: () => {
          this.successMsg = 'Congé modifié avec succès.';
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
      this.service.createDemande(payload).subscribe({
        next: () => {
          this.successMsg = this.isAdmin ? 'Congé ajouté avec succès.' : 'Demande de congé envoyée avec succès. En attente de validation.';
          this.load();
          this.closeModal();
          this.saving = false;
        },
        error: (err) => {
          this.modalError = err.error?.message || 'Erreur lors de l\'envoi de la demande';
          this.saving = false;
        }
      });
    }
  }

  private validateLocally(employeId: number, dateDebut: string, dateFin: string, excludeId: number | null): string {
    const today = new Date().toISOString().split('T')[0];
    const empId = Number(employeId);

    const otherConges = this.demandes.filter(c =>
      Number(c.employe_id) === empId && (excludeId == null || c.id !== excludeId)
    );

    const hasPending = otherConges.some(c => c.statut === 'en_attente');
    if (hasPending) {
      return 'Impossible d\'enregistrer cette demande : l\'employé a déjà une demande de congé en attente de traitement.';
    }

    const hasActiveApproved = otherConges.some(c =>
      ['accepte', 'approuve'].includes(c.statut) && c.date_fin >= today
    );
    if (hasActiveApproved) {
      return 'Impossible d\'enregistrer cette demande : l\'employé a déjà un congé approuvé en cours.';
    }

    const congesOverlap = otherConges.some(c =>
      ['en_attente', 'accepte', 'approuve'].includes(c.statut) &&
      c.date_debut <= dateFin && c.date_fin >= dateDebut
    );
    if (congesOverlap) {
      return 'Impossible d\'enregistrer ce congé : l\'employé a déjà un congé qui chevauche cette période.';
    }

    const absencesConflict = this.absences.filter(a =>
      Number(a.employe_id) === empId &&
      ['en_attente', 'validee'].includes(a.statut) &&
      (a.date_debut || '') <= dateFin && (a.date_fin || a.date_debut || '') >= dateDebut
    );
    if (absencesConflict.length > 0) {
      return 'Impossible d\'enregistrer ce congé : l\'employé a déjà une absence déclarée sur cette période.';
    }

    return '';
  }

  approuver(d: DemandeConge): void {
    this.service.approuverDemande(d.id!, undefined).subscribe({
      next: () => {
        this.successMsg = 'Demande de congé approuvée avec succès.';
        this.load();
      },
      error: () => this.errorMsg = 'Erreur lors de l\'approbation'
    });
  }

  refuser(d: DemandeConge): void {
    this.service.refuserDemande(d.id!, 'Refusé').subscribe({
      next: () => {
        this.successMsg = 'Demande de congé refusée.';
        this.load();
      },
      error: () => this.errorMsg = 'Erreur lors du refus'
    });
  }

  closeModal(): void { this.showModal = false; this.editingConge = null; }
}
