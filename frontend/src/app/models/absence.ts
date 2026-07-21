export interface Absence {
  id?: number;
  employe_id: number;
  employe_nom?: string;
  employe_prenom?: string;
  date_debut: string;
  date_fin: string;
  motif: string;
  type: 'justifiee' | 'non_justifiee';
  justificatif?: string;
  statut: 'en_attente' | 'validee' | 'refusee';
  commentaire?: string;
  created_at?: Date;
  updated_at?: Date;
}