export interface Employe {
  id?: number;
  matricule: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  date_naissance: string;
  adresse: string;
  poste_id?: number;
  poste_nom?: string;
  departement_id?: number;
  departement_nom?: string;
  date_embauche: string;
  photo?: string;
  salaire?: number;
  statut: 'actif' | 'inactif' | 'suspendu';
  created_at?: Date;
  updated_at?: Date;
}

export interface Departement {
  id?: number;
  nom: string;
  description?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface Poste {
  id?: number;
  nom: string;
  description?: string;
  departement_id?: number;
  created_at?: Date;
  updated_at?: Date;
}