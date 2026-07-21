import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DemandeConge, TypeConge } from '../models/conge';

@Injectable({
  providedIn: 'root'
})
export class CongeService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  private normalizeTypeConge(type: any): TypeConge {
    return {
      ...type,
      nom: type.nom || type.libelle || '',
      nombre_jours_max: type.nombre_jours_max ?? type.duree_max ?? 30,
      description: type.description || '',
      actif: type.actif !== undefined ? type.actif : true
    };
  }

  private normalizeTypeCongePayload(type: Partial<TypeConge> | any): any {
    return {
      libelle: type.libelle || type.nom || '',
      duree_max: type.duree_max ?? type.nombre_jours_max ?? 30,
      nom: type.nom || type.libelle || '',
      nombre_jours_max: type.nombre_jours_max ?? type.duree_max ?? 30,
      description: type.description || '',
      actif: type.actif !== undefined ? type.actif : true
    };
  }

  // Types de congés
  getTypesConge(): Observable<TypeConge[]> {
    return this.http.get<TypeConge[]>(`${this.apiUrl}/types-conges`);
  }

  getTypeConge(id: number): Observable<TypeConge> {
    return this.http.get<TypeConge>(`${this.apiUrl}/types-conges/${id}`);
  }

  createTypeConge(type: TypeConge): Observable<TypeConge> {
    return this.http.post<TypeConge>(`${this.apiUrl}/types-conges`, this.normalizeTypeCongePayload(type));
  }

  updateTypeConge(id: number, type: Partial<TypeConge>): Observable<TypeConge> {
    return this.http.put<TypeConge>(`${this.apiUrl}/types-conges/${id}`, this.normalizeTypeCongePayload(type));
  }

  deleteTypeConge(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/types-conges/${id}`);
  }

  // Demandes de congé
  getDemandes(params?: any): Observable<DemandeConge[]> {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key]) {
          httpParams = httpParams.set(key, params[key]);
        }
      });
    }
    return this.http.get<DemandeConge[]>(`${this.apiUrl}/conges`, { params: httpParams });
  }

  getDemande(id: number): Observable<DemandeConge> {
    return this.http.get<DemandeConge>(`${this.apiUrl}/conges/${id}`);
  }

  createDemande(demande: DemandeConge): Observable<DemandeConge> {
    return this.http.post<DemandeConge>(`${this.apiUrl}/conges`, demande);
  }

  updateDemande(id: number, demande: Partial<DemandeConge>): Observable<DemandeConge> {
    return this.http.put<DemandeConge>(`${this.apiUrl}/conges/${id}`, demande);
  }

  deleteDemande(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/conges/${id}`);
  }

  approuverDemande(id: number, commentaire?: string): Observable<DemandeConge> {
    return this.http.put<DemandeConge>(`${this.apiUrl}/conges/${id}/approuver`, { commentaire });
  }

  refuserDemande(id: number, commentaire?: string): Observable<DemandeConge> {
    return this.http.put<DemandeConge>(`${this.apiUrl}/conges/${id}/refuser`, { commentaire });
  }

  annulerDemande(id: number): Observable<DemandeConge> {
    return this.http.put<DemandeConge>(`${this.apiUrl}/conges/${id}/annuler`, {});
  }
}