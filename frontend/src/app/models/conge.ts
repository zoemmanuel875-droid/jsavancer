export interface TypeConge {
  id?: number;
  nom: string;
  description?: string;
  nombre_jours_max: number;
  actif: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface DemandeConge {
  id?: number;
  employe_id: number;
  employe_nom?: string;
  employe_prenom?: string;
  type_conge_id: number;
  type_conge_nom?: string;
  date_debut: string;
  date_fin: string;
  nombre_jours: number;
  motif: string;
  statut: 'en_attente' | 'accepte' | 'refuse' | 'annule';
  commentaire?: string;
  valide_par?: number;
  valide_par_nom?: string;
  created_at?: Date;
  updated_at?: Date;
}