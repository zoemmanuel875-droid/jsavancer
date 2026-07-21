import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { EmployeService } from '../services/employe.service';
import { Departement } from '../models/employe';

@Component({
  selector: 'app-departements',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>🏢 Gestion des Départements</h1>
          <div class="breadcrumb">
            <a routerLink="/dashboard">Dashboard</a> / Départements
          </div>
        </div>
        <button class="btn btn-primary" (click)="openModal()">➕ Ajouter</button>
      </div>

      <div class="card">
        <div class="table-container">
          <table>
            <thead>
              <tr><th>Nom</th><th>Description</th><th>Actions</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let d of departements">
                <td><strong>{{ d.nom }}</strong></td>
                <td>{{ d.description || '-' }}</td>
                <td>
                  <button class="btn btn-sm btn-warning" (click)="edit(d)">✏️</button>
                  <button class="btn btn-sm btn-danger" (click)="delete(d)">🗑️</button>
                </td>
              </tr>
              <tr *ngIf="departements.length === 0">
                <td colspan="3" class="text-center text-muted">Aucun département</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>{{ editing ? '✏️ Modifier' : '➕ Ajouter' }} un département</h3>
          <button class="btn btn-sm btn-outline" (click)="closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Nom</label>
            <input class="form-control" [(ngModel)]="formData.nom" />
          </div>
          <div class="form-group">
            <label class="form-label">Description</label>
            <textarea class="form-control" [(ngModel)]="formData.description"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" (click)="closeModal()">Annuler</button>
          <button class="btn btn-primary" (click)="save()">{{ editing ? 'Modifier' : 'Ajouter' }}</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-container { animation: fadeIn 0.3s ease; }
    .breadcrumb { font-size: 0.875rem; color: #6c757d; }
    .breadcrumb a { color: #6c757d; text-decoration: none; }
    .breadcrumb a:hover { color: #1a1a2e; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  `]
})
export class DepartementsComponent implements OnInit {
  departements: Departement[] = [];
  showModal = false;
  editing: Departement | null = null;
  formData: any = {};

  constructor(private service: EmployeService) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.service.getDepartements().subscribe(d => this.departements = d);
  }

  openModal(): void {
    this.editing = null;
    this.formData = { nom: '', description: '' };
    this.showModal = true;
  }

  edit(d: Departement): void {
    this.editing = d;
    this.formData = { ...d };
    this.showModal = true;
  }

  delete(d: Departement): void {
    if (confirm(`Supprimer ${d.nom} ?`)) {
      this.service.deleteDepartement(d.id!).subscribe(() => this.load());
    }
  }

  save(): void {
    if (!this.formData.nom?.trim()) {
      alert('Veuillez saisir le nom du département.');
      return;
    }

    if (this.editing) {
      this.service.updateDepartement(this.editing.id!, this.formData).subscribe(() => { this.load(); this.closeModal(); });
    } else {
      this.service.createDepartement(this.formData).subscribe(() => { this.load(); this.closeModal(); });
    }
  }

  closeModal(): void { this.showModal = false; this.editing = null; }
}