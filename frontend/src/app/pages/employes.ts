import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmployeService } from '../services/employe.service';
import { Employe, Departement, Poste } from '../models/employe';

@Component({
  selector: 'app-employes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Gestion des Employes</h1>
          <div class="breadcrumb">
            <a routerLink="/dashboard">Dashboard</a> / Employes
          </div>
        </div>
        <button class="btn btn-primary" (click)="openModal()">
          + Ajouter un employe
        </button>
      </div>

      <div class="alert alert-success" *ngIf="successMsg">{{ successMsg }}</div>
      <div class="alert alert-danger" *ngIf="errorMsg">{{ errorMsg }}</div>

      <div class="search-bar">
        <div class="search-input">
          <span class="search-icon">&#x1F50D;</span>
          <input type="text" [(ngModel)]="searchTerm" placeholder="Rechercher un employe..." (input)="filterEmployes()" />
        </div>
        <select class="form-control" style="width:200px" [(ngModel)]="filterDepartement" (change)="filterEmployes()">
          <option value="">Tous les departements</option>
          <option *ngFor="let d of departements" [value]="d.id">{{ d.nom }}</option>
        </select>
      </div>

      <div class="card">
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>Matricule</th>
                <th>Nom & Prenom</th>
                <th>Email</th>
                <th>Departement</th>
                <th>Poste</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let e of filteredEmployes">
                <td><strong>{{ e.matricule }}</strong></td>
                <td>{{ e.prenom }} {{ e.nom }}</td>
                <td>{{ e.email }}</td>
                <td>{{ e.departement_nom || '-' }}</td>
                <td>{{ e.poste_nom || '-' }}</td>
                <td>
                  <span class="badge" [ngClass]="{
                    'badge-success': e.statut === 'actif',
                    'badge-danger': e.statut === 'inactif',
                    'badge-warning': e.statut === 'suspendu'
                  }">{{ e.statut }}</span>
                </td>
                <td>
                  <div class="actions">
                    <button class="btn btn-sm btn-info" (click)="viewEmploye(e)">Voir</button>
                    <button class="btn btn-sm btn-warning" (click)="editEmploye(e)">Modifier</button>
                    <button class="btn btn-sm btn-danger" (click)="deleteEmploye(e)">Supprimer</button>
                  </div>
                </td>
              </tr>
              <tr *ngIf="filteredEmployes.length === 0">
                <td colspan="7" class="text-center text-muted">Aucun employé trouvé</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>{{ editingEmploye ? 'Modifier' : 'Ajouter' }} un employe</h3>
          <button class="btn btn-sm btn-outline" (click)="closeModal()">X</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-danger" *ngIf="modalError">{{ modalError }}</div>
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label">Matricule</label>
              <input class="form-control" [(ngModel)]="formData.matricule" required />
            </div>
            <div class="form-group">
              <label class="form-label">Nom</label>
              <input class="form-control" [(ngModel)]="formData.nom" required />
            </div>
            <div class="form-group">
              <label class="form-label">Prenom</label>
              <input class="form-control" [(ngModel)]="formData.prenom" required />
            </div>
            <div class="form-group">
              <label class="form-label">Email</label>
              <input class="form-control" type="email" [(ngModel)]="formData.email" required />
            </div>
            <div class="form-group">
              <label class="form-label">Telephone</label>
              <input class="form-control" [(ngModel)]="formData.telephone" />
            </div>
            <div class="form-group">
              <label class="form-label">Date de naissance</label>
              <input class="form-control" type="date" [(ngModel)]="formData.date_naissance" />
            </div>
            <div class="form-group">
              <label class="form-label">Departement</label>
              <select class="form-control" [(ngModel)]="formData.departement_id">
                <option [value]="null">Selectionner</option>
                <option *ngFor="let d of departements" [value]="d.id">{{ d.nom }}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Poste</label>
              <select class="form-control" [(ngModel)]="formData.poste_id">
                <option [value]="null">Selectionner</option>
                <option *ngFor="let p of postes" [value]="p.id">{{ p.nom }}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Date d'embauche</label>
              <input class="form-control" type="date" [(ngModel)]="formData.date_embauche" />
            </div>
            <div class="form-group">
              <label class="form-label">Statut</label>
              <select class="form-control" [(ngModel)]="formData.statut">
                <option value="actif">Actif</option>
                <option value="inactif">Inactif</option>
                <option value="suspendu">Suspendu</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Adresse</label>
            <textarea class="form-control" [(ngModel)]="formData.adresse"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" (click)="closeModal()">Annuler</button>
          <button class="btn btn-primary" (click)="saveEmploye()" [disabled]="saving">
            <span class="spinner-sm" *ngIf="saving"></span>
            {{ saving ? 'Enregistrement...' : (editingEmploye ? 'Modifier' : 'Ajouter') }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-container { animation: fadeIn 0.3s ease; }
    .actions { display: flex; gap: 4px; }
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
export class EmployesComponent implements OnInit {
  employes: Employe[] = [];
  filteredEmployes: Employe[] = [];
  departements: Departement[] = [];
  postes: Poste[] = [];
  searchTerm = '';
  filterDepartement = '';
  showModal = false;
  editingEmploye: Employe | null = null;
  formData: any = {};
  saving = false;
  successMsg = '';
  errorMsg = '';
  modalError = '';

  constructor(private employeService: EmployeService) {}

  ngOnInit(): void { this.loadData(); }

  loadData(): void {
    this.employeService.getEmployes().subscribe({
      next: data => { this.employes = data; this.filterEmployes(); },
      error: () => this.errorMsg = 'Erreur lors du chargement des employes'
    });
    this.employeService.getDepartements().subscribe(data => this.departements = data);
    this.employeService.getPostes().subscribe(data => this.postes = data);
  }

  filterEmployes(): void {
    let filtered = this.employes;
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(e =>
        e.nom.toLowerCase().includes(term) ||
        e.prenom.toLowerCase().includes(term) ||
        e.matricule.toLowerCase().includes(term) ||
        e.email.toLowerCase().includes(term)
      );
    }
    if (this.filterDepartement) {
      filtered = filtered.filter(e => e.departement_id === Number(this.filterDepartement));
    }
    this.filteredEmployes = filtered;
  }

  openModal(): void {
    this.editingEmploye = null;
    this.modalError = '';
    this.formData = {
      statut: 'actif', matricule: '', nom: '', prenom: '', email: '',
      telephone: '', adresse: '', poste: '', departement_id: null, date_embauche: ''
    };
    this.showModal = true;
  }

  viewEmploye(e: Employe): void {
    alert('Employe: ' + e.prenom + ' ' + e.nom + '\nMatricule: ' + e.matricule + '\nEmail: ' + e.email + '\nTel: ' + e.telephone);
  }

  editEmploye(e: Employe): void {
    this.editingEmploye = e;
    this.formData = { ...e };
    this.modalError = '';
    this.showModal = true;
  }

  deleteEmploye(e: Employe): void {
    if (confirm('Supprimer ' + e.prenom + ' ' + e.nom + ' ?')) {
      this.employeService.deleteEmploye(e.id!).subscribe({
        next: () => {
          this.successMsg = 'Employe supprime avec succes.';
          this.loadData();
        },
        error: () => this.errorMsg = 'Erreur lors de la suppression'
      });
    }
  }

  saveEmploye(): void {
    this.modalError = '';
    if (!this.formData.nom?.trim()) { this.modalError = 'Veuillez saisir le nom.'; return; }
    if (!this.formData.prenom?.trim()) { this.modalError = 'Veuillez saisir le prénom.'; return; }
    if (!this.formData.email?.trim()) { this.modalError = 'Veuillez saisir l\'email.'; return; }

    this.saving = true;
    const payload = {
      ...this.formData,
      poste: this.formData.poste || this.formData.poste_nom || '',
      departement_id: this.formData.departement_id ? Number(this.formData.departement_id) : null,
      statut: this.formData.statut || 'actif'
    };

    if (this.editingEmploye) {
      this.employeService.updateEmploye(this.editingEmploye.id!, payload).subscribe({
        next: () => {
          this.successMsg = 'Employe modifie avec succes.';
          this.loadData();
          this.closeModal();
          this.saving = false;
        },
        error: (err) => {
          this.modalError = err.error?.message || 'Erreur lors de la modification';
          this.saving = false;
        }
      });
    } else {
      this.employeService.createEmploye(payload).subscribe({
        next: () => {
          this.successMsg = 'Employe ajoute avec succes.';
          this.loadData();
          this.closeModal();
          this.saving = false;
        },
        error: (err) => {
          this.modalError = err.error?.message || 'Erreur lors de l\'ajout';
          this.saving = false;
        }
      });
    }
  }

  closeModal(): void { this.showModal = false; this.editingEmploye = null; }
}
