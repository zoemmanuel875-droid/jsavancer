import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DashboardStats {
  totalEmployes: number;
  totalDepartements: number;
  employesActifs: number;
  congesEnAttente: number;
  congesApprouves: number;
  congesRefuses: number;
  totalAbsences: number;
  congesParMois: { mois: string; total: number }[];
  absencesParMois: { mois: string; total: number }[];
  congesParType: { type: string; total: number }[];
  demandesRecent: any[];
  absencesRecent: any[];
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  getStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.apiUrl}/dashboard/stats`);
  }
}