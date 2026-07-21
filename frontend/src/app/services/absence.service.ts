import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Absence } from '../models/absence';

@Injectable({
  providedIn: 'root'
})
export class AbsenceService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  getAbsences(params?: any): Observable<Absence[]> {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key]) {
          httpParams = httpParams.set(key, params[key]);
        }
      });
    }
    return this.http.get<Absence[]>(`${this.apiUrl}/absences`, { params: httpParams });
  }

  getAbsence(id: number): Observable<Absence> {
    return this.http.get<Absence>(`${this.apiUrl}/absences/${id}`);
  }

  createAbsence(absence: Absence): Observable<Absence> {
    return this.http.post<Absence>(`${this.apiUrl}/absences`, absence);
  }

  updateAbsence(id: number, absence: Partial<Absence>): Observable<Absence> {
    return this.http.put<Absence>(`${this.apiUrl}/absences/${id}`, absence);
  }

  deleteAbsence(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/absences/${id}`);
  }

  uploadJustificatif(id: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('justificatif', file);
    return this.http.post(`${this.apiUrl}/absences/${id}/justificatif`, formData);
  }

  validerAbsence(id: number): Observable<Absence> {
    return this.http.put<Absence>(`${this.apiUrl}/absences/${id}/valider`, {});
  }

  refuserAbsence(id: number): Observable<Absence> {
    return this.http.put<Absence>(`${this.apiUrl}/absences/${id}/refuser`, {});
  }
}