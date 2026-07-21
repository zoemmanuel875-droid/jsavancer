import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CongeService } from '../services/conge.service';
import { TypeConge } from '../models/conge';

@Component({
  selector: 'app-types-conge',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>🏖️ Types de Congés</h1>
          <div class="breadcrumb">
            <a routerLink="/dashboard">Dashboard</a> / Types de Congés
          </div>
        </div>
        <button class="btn btn-primary" (click)="openModal()">➕ Ajouter</button>
      </div>

      <div class="row" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:1rem;">
        <div class="card" *ngFor="let t of types">
          <div class="card-body">
            <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:0.75rem;">
              <h3 style="margin:0;">{{ t.nom }}</h3>
              <span class="badge" [ngClass]="t.actif ? 'badge-success' : 'badge-danger'">
                {{ t.actif ? 'Actif' : 'Inactif' }}
              </span>
            </div>
            <p style="color:#6c757d;font-size:0.875rem;margin-bottom:0.75rem;">{{ t.description || 'Aucune description' }}</p>
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-size:1.5rem;font-weight:700;color:#1a1a2e;">{{ t.nombre_jours_max }}</span>
              <span style="color:#6c757d;font-size:0.875rem;">jours max</span>
            </div>
            <div style="margin-top:1rem;display:flex;gap:4px;">
              <button class="btn btn-sm btn-warning" (click)="edit(t)">✏️</button>
              <button class="btn btn-sm btn-danger" (click)="delete(t)">🗑️</button>
            </div>
          </div>
        </div>
        <div class="card" *ngIf="types.length === 0">
          <div class="card-body text-center text-muted">Aucun type de congé</div>
        </div>
      </div>
    </div>

    <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>{{ editing ? '✏️ Modifier' : '➕ Ajouter' }} un type de congé</h3>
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
          <div class="form-group">
            <label class="form-label">Nombre de jours maximum</label>
            <input class="form-control" type="number" [(ngModel)]="formData.nombre_jours_max" />
          </div>
          <div class="form-group">
            <label class="form-label">
              <input type="checkbox" [(ngModel)]="formData.actif" style="margin-right:8px;" />
              Actif
            </label>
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
export class TypesCongeComponent implements OnInit {
  types: TypeConge[] = [];
  showModal = false;
  editing: TypeConge | null = null;
  formData: any = { actif: true, nombre_jours_max: 30 };

  constructor(private service: CongeService) {}

  ngOnInit(): void { this.load(); }

  load(): void { this.service.getTypesConge().subscribe(d => this.types = d); }

  openModal(): void { this.editing = null; this.formData = { actif: true, nombre_jours_max: 30 }; this.showModal = true; }

  edit(t: TypeConge): void { this.editing = t; this.formData = { ...t }; this.showModal = true; }

  delete(t: TypeConge): void { if (confirm(`Supprimer ${t.nom} ?`)) this.service.deleteTypeConge(t.id!).subscribe(() => this.load()); }

  save(): void {
    if (this.editing) this.service.updateTypeConge(this.editing.id!, this.formData).subscribe(() => { this.load(); this.closeModal(); });
    else this.service.createTypeConge(this.formData).subscribe(() => { this.load(); this.closeModal(); });
  }

  closeModal(): void { this.showModal = false; this.editing = null; }
}