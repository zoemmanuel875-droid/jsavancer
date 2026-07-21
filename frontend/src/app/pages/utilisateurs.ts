import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../services/auth.service';
import { EmployeService } from '../services/employe.service';
import { User } from '../models/user';
import { Employe } from '../models/employe';

@Component({
  selector: 'app-utilisateurs',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Gestion des Utilisateurs</h1>
          <div class="breadcrumb">
            <a routerLink="/dashboard">Dashboard</a> / Utilisateurs
          </div>
        </div>
        <button class="btn btn-primary" (click)="openModal()">+ Ajouter</button>
      </div>

      <div class="alert alert-success" *ngIf="successMsg">{{ successMsg }}</div>
      <div class="alert alert-danger" *ngIf="errorMsg">{{ errorMsg }}</div>

      <div class="card">
        <div class="table-container">
          <table>
            <thead>
              <tr><th>Nom</th><th>Email</th><th>Role</th><th>Statut</th><th>Actions</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let u of utilisateurs">
                <td>{{ u.prenom }} {{ u.nom }}</td>
                <td>{{ u.email }}</td>
                <td>
                  <span class="badge" [ngClass]="u.role === 'admin' ? 'badge-danger' : 'badge-info'">
                    {{ u.role === 'admin' ? 'Admin' : 'Employe' }}
                  </span>
                </td>
                <td>
                  <span class="badge" [ngClass]="u.actif ? 'badge-success' : 'badge-danger'">
                    {{ u.actif ? 'Actif' : 'Inactif' }}
                  </span>
                </td>
                <td>
                  <button class="btn btn-sm btn-warning" (click)="edit(u)">Modifier</button>
                  <button class="btn btn-sm btn-danger" (click)="delete(u)">Supprimer</button>
                </td>
              </tr>
              <tr *ngIf="utilisateurs.length === 0">
                <td colspan="5" class="text-center text-muted">Aucun utilisateur</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>{{ editing ? 'Modifier' : 'Ajouter' }} un utilisateur</h3>
          <button class="btn btn-sm btn-outline" (click)="closeModal()">X</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-danger" *ngIf="modalError">{{ modalError }}</div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input class="form-control" type="email" [(ngModel)]="formData.email" required />
          </div>
          <div class="form-group" *ngIf="!editing">
            <label class="form-label">Mot de passe</label>
            <input class="form-control" type="password" [(ngModel)]="formData.password" required />
          </div>
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label">Role</label>
              <select class="form-control" [(ngModel)]="formData.role" (change)="onRoleChange()">
                <option value="employe">Employe</option>
                <option value="admin">Administrateur</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Statut</label>
              <select class="form-control" [(ngModel)]="formData.actif">
                <option [value]="true">Actif</option>
                <option [value]="false">Inactif</option>
              </select>
            </div>
          </div>
          <div class="form-group" *ngIf="formData.role === 'employe'">
            <label class="form-label">Employe</label>
            <select class="form-control" [(ngModel)]="formData.employe_id" required>
              <option [value]="null" disabled>Selectionnez un employe</option>
              <option *ngFor="let e of employes" [value]="e.id">
                {{ e.prenom }} {{ e.nom }}
              </option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" (click)="closeModal()">Annuler</button>
          <button class="btn btn-primary" (click)="save()" [disabled]="saving">
            <span class="spinner-sm" *ngIf="saving"></span>
            {{ saving ? 'Enregistrement...' : (editing ? 'Modifier' : 'Ajouter') }}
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
export class UtilisateursComponent implements OnInit {
  utilisateurs: User[] = [];
  employes: Employe[] = [];
  showModal = false;
  editing: User | null = null;
  formData: any = { role: 'employe', actif: true };
  saving = false;
  successMsg = '';
  errorMsg = '';
  modalError = '';

  constructor(
    private authService: AuthService,
    private employeService: EmployeService,
    private http: HttpClient
  ) {}

  get isAdmin(): boolean { return this.authService.isAdmin(); }

  ngOnInit(): void {
    this.loadUsers();
    this.loadEmployes();
  }

  loadEmployes(): void {
    this.employeService.getEmployes().subscribe({
      next: (data) => this.employes = data,
      error: () => this.employes = []
    });
  }

  loadUsers(): void {
    this.authService.getUsers().subscribe({
      next: (users) => {
        this.utilisateurs = users.map(user => ({
          ...user,
          email: user.email || user.username || '',
          nom: user.nom || '',
          prenom: user.prenom || ''
        }));
      },
      error: () => {
        this.utilisateurs = [];
        this.errorMsg = 'Erreur lors du chargement des utilisateurs';
      }
    });
  }

  onRoleChange(): void {
    if (this.formData.role === 'employe') {
      // pre-select first employee if available
      if (this.employes.length > 0 && !this.formData.employe_id) {
        this.formData.employe_id = this.employes[0].id;
      }
    } else {
      this.formData.employe_id = null;
    }
  }

  openModal(): void {
    this.editing = null;
    this.modalError = '';
    this.formData = { role: 'employe', actif: true };
    this.onRoleChange();
    this.showModal = true;
  }

  edit(u: User): void {
    this.editing = u;
    this.formData = { ...u };
    this.modalError = '';
    this.showModal = true;
  }

  delete(u: User): void {
    if (confirm('Supprimer ' + u.prenom + ' ' + u.nom + ' ?')) {
      this.authService.deleteUser(u.id!).subscribe({
        next: () => {
          this.successMsg = 'Utilisateur supprime avec succes.';
          this.loadUsers();
        },
        error: () => this.errorMsg = 'Erreur lors de la suppression'
      });
    }
  }

  save(): void {
    this.modalError = '';
    if (!this.formData.email?.trim()) { this.modalError = 'Veuillez saisir l\'email.'; return; }
    if (!this.editing && !this.formData.password) { this.modalError = 'Veuillez saisir un mot de passe.'; return; }
    if (this.formData.role === 'employe' && !this.formData.employe_id) {
      this.modalError = 'Veuillez selectionner un employe.';
      return;
    }

    this.saving = true;
    const payload: any = {
      username: this.formData.email || this.formData.username,
      email: this.formData.email,
      password: this.formData.password,
      role: this.formData.role
    };

    if (this.formData.role === 'employe') {
      payload.employe_id = this.formData.employe_id;
    }

    if (this.editing) {
      this.authService.updateUser(this.editing.id!, payload).subscribe({
        next: () => {
          this.successMsg = 'Utilisateur modifie avec succes.';
          this.loadUsers();
          this.closeModal();
          this.saving = false;
        },
        error: (err) => {
          this.modalError = err.error?.message || 'Erreur lors de la modification';
          this.saving = false;
        }
      });
    } else {
      this.authService.createUser(payload).subscribe({
        next: () => {
          this.successMsg = 'Utilisateur ajoute avec succes.';
          this.loadUsers();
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

  closeModal(): void { this.showModal = false; this.editing = null; }
}
