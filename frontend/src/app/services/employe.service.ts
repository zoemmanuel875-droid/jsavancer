import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Employe, Departement, Poste } from '../models/employe';

@Injectable({
  providedIn: 'root'
})
export class EmployeService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  // Employés
  getEmployes(params?: any): Observable<Employe[]> {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key]) {
          httpParams = httpParams.set(key, params[key]);
        }
      });
    }
    return this.http.get<Employe[]>(`${this.apiUrl}/employes`, { params: httpParams });
  }

  getEmploye(id: number): Observable<Employe> {
    return this.http.get<Employe>(`${this.apiUrl}/employes/${id}`);
  }

  createEmploye(employe: Employe): Observable<Employe> {
    return this.http.post<Employe>(`${this.apiUrl}/employes`, employe);
  }

  updateEmploye(id: number, employe: Partial<Employe>): Observable<Employe> {
    return this.http.put<Employe>(`${this.apiUrl}/employes/${id}`, employe);
  }

  deleteEmploye(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/employes/${id}`);
  }

  uploadPhoto(id: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('photo', file);
    return this.http.post(`${this.apiUrl}/employes/${id}/photo`, formData);
  }

  // Départements
  getDepartements(): Observable<Departement[]> {
    return this.http.get<Departement[]>(`${this.apiUrl}/departements`);
  }

  getDepartement(id: number): Observable<Departement> {
    return this.http.get<Departement>(`${this.apiUrl}/departements/${id}`);
  }

  createDepartement(departement: Departement): Observable<Departement> {
    return this.http.post<Departement>(`${this.apiUrl}/departements`, departement);
  }

  updateDepartement(id: number, departement: Partial<Departement>): Observable<Departement> {
    return this.http.put<Departement>(`${this.apiUrl}/departements/${id}`, departement);
  }

  deleteDepartement(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/departements/${id}`);
  }

  // Postes
  getPostes(): Observable<Poste[]> {
    return this.http.get<Poste[]>(`${this.apiUrl}/postes`);
  }

  getPoste(id: number): Observable<Poste> {
    return this.http.get<Poste>(`${this.apiUrl}/postes/${id}`);
  }

  createPoste(poste: Poste): Observable<Poste> {
    return this.http.post<Poste>(`${this.apiUrl}/postes`, poste);
  }

  updatePoste(id: number, poste: Partial<Poste>): Observable<Poste> {
    return this.http.put<Poste>(`${this.apiUrl}/postes/${id}`, poste);
  }

  deletePoste(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/postes/${id}`);
  }
}