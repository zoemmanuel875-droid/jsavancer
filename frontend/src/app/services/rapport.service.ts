import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface RapportJournalier {
  date: string;
  totalEmployes: number;
  absencesAujourdhui: number;
  congesAujourdhui: number;
  presentsAujourdhui: number;
  absences: any[];
  conges: any[];
}

export interface RapportMensuel {
  mois: string;
  nomMois: string;
  totalAbsences: number;
  totalConges: number;
  absencesParStatut: { [key: string]: number };
  congesParStatut: { [key: string]: number };
  absences: any[];
  conges: any[];
}

export interface RapportAnnuel {
  annee: number;
  totalAbsences: number;
  totalConges: number;
  absencesParMois: { mois: number; total: number }[];
  congesParMois: { mois: number; total: number }[];
  absencesParDepartement: { departement: string; total: number }[];
  congesParDepartement: { departement: string; total: number }[];
  absences: any[];
  conges: any[];
}

export interface RapportEmploye {
  employe: any;
  totalAbsences: number;
  totalConges: number;
  totalJoursConge: number;
  absencesParStatut: { [key: string]: number };
  congesParStatut: { [key: string]: number };
  absences: any[];
  conges: any[];
}

export interface RapportDepartement {
  departement: any;
  totalEmployes: number;
  totalAbsences: number;
  totalConges: number;
  absencesParStatut: { [key: string]: number };
  congesParStatut: { [key: string]: number };
  employes: any[];
  absences: any[];
  conges: any[];
}

export interface RapportConges {
  total: number;
  enAttente: number;
  approuves: number;
  refuses: number;
  totalJours: number;
  parType: { type: string; total: number }[];
  parDepartement: { departement: string; total: number }[];
  conges: any[];
}

export interface RapportAbsences {
  total: number;
  enAttente: number;
  validees: number;
  refusees: number;
  parDepartement: { departement: string; total: number }[];
  parMois: { mois: string; total: number }[];
  topEmployes: { nom: string; prenom: string; total: number }[];
  absences: any[];
}

export interface RapportTout {
  absences: any[];
  conges: any[];
  employes: any[];
}

@Injectable({
  providedIn: 'root'
})
export class RapportService {
  private apiUrl = 'http://localhost:3000/api/rapports';

  constructor(private http: HttpClient) {}

  getJournalier(): Observable<RapportJournalier> {
    return this.http.get<RapportJournalier>(`${this.apiUrl}/journalier`);
  }

  getMensuel(): Observable<RapportMensuel> {
    return this.http.get<RapportMensuel>(`${this.apiUrl}/mensuel`);
  }

  getAnnuel(): Observable<RapportAnnuel> {
    return this.http.get<RapportAnnuel>(`${this.apiUrl}/annuel`);
  }

  getEmploye(employeId: number): Observable<RapportEmploye> {
    return this.http.get<RapportEmploye>(`${this.apiUrl}/employe/${employeId}`);
  }

  getDepartement(departementId: number): Observable<RapportDepartement> {
    return this.http.get<RapportDepartement>(`${this.apiUrl}/departement/${departementId}`);
  }

  getConges(): Observable<RapportConges> {
    return this.http.get<RapportConges>(`${this.apiUrl}/conges`);
  }

  getAbsences(): Observable<RapportAbsences> {
    return this.http.get<RapportAbsences>(`${this.apiUrl}/absences`);
  }

  getTout(): Observable<RapportTout> {
    return this.http.get<RapportTout>(`${this.apiUrl}/tout`);
  }
}
