const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const normalizeCongeStatus = (status) => {
  const value = (status || '').toString().trim().toLowerCase();
  if (['approuvé', 'approuve', 'approved', 'accepte', 'accepté', 'accepted'].includes(value)) return 'accepte';
  if (['refusé', 'refuse', 'rejected', 'refused'].includes(value)) return 'refuse';
  return 'en_attente';
};

const normalizeConge = (row) => {
  const start = row.date_debut || null;
  const end = row.date_fin || null;
  const days = start && end
    ? Math.max(1, Math.ceil((new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24)) + 1)
    : row.nombre_jours || 1;

  return {
    ...row,
    employe_nom: row.employe_nom || '',
    employe_prenom: row.employe_prenom || '',
    type_conge_nom: row.type_conge_nom || row.type_conge_libelle || '',
    nombre_jours: days,
    statut: normalizeCongeStatus(row.statut)
  };
};

async function validateConge(employeId, dateDebut, dateFin, excludeId) {
  const today = new Date().toISOString().split('T')[0];
  const excludeClause = excludeId ? `AND id != ${parseInt(excludeId)}` : '';

  const pending = await pool.query(
    `SELECT id FROM conges WHERE employe_id = $1 ${excludeClause} AND statut = 'en_attente' LIMIT 1`,
    [employeId]
  );
  if (pending.rows.length > 0) {
    return "Impossible d'enregistrer cette demande : l'employé a déjà une demande de congé en attente de traitement. Veuillez patienter jusqu'à ce qu'elle soit traitée.";
  }

  const activeApproved = await pool.query(
    `SELECT id FROM conges WHERE employe_id = $1 ${excludeClause}
     AND statut IN ('accepte', 'approuve', 'approuvé')
     AND date_fin >= $2 LIMIT 1`,
    [employeId, today]
  );
  if (activeApproved.rows.length > 0) {
    return "Impossible d'enregistrer cette demande : l'employé a déjà un congé approuvé en cours. Vous devez attendre la fin du congé actuel avant d'en créer un nouveau.";
  }

  const absenceOverlap = await pool.query(
    `SELECT id FROM absences WHERE employe_id = $1
     AND statut IN ('en_attente', 'validee', 'validée')
     AND date_absence >= $2 AND date_absence <= $3 LIMIT 1`,
    [employeId, dateDebut, dateFin]
  );
  if (absenceOverlap.rows.length > 0) {
    return "Impossible d'enregistrer ce congé : l'employé a déjà une absence déclarée sur cette période. Un employé ne peut pas être en congé et absent en même temps.";
  }

  const congeOverlap = await pool.query(
    `SELECT id FROM conges WHERE employe_id = $1 ${excludeClause}
     AND statut IN ('en_attente', 'accepte', 'approuve', 'approuvé')
     AND date_debut <= $3 AND date_fin >= $2 LIMIT 1`,
    [employeId, dateDebut, dateFin]
  );
  if (congeOverlap.rows.length > 0) {
    return "Impossible d'enregistrer ce congé : l'employé a déjà un congé (en attente ou approuvé) qui chevauche cette période. Deux congés ne peuvent pas se chevaucher.";
  }

  return null;
}

router.get('/', authenticateToken, async (req, res) => {
  try {
    let query = `SELECT c.*, e.nom AS employe_nom, e.prenom AS employe_prenom, tc.libelle AS type_conge_libelle, tc.libelle AS type_conge_nom
                 FROM conges c
                 LEFT JOIN employes e ON c.employe_id = e.id
                 LEFT JOIN types_conges tc ON c.type_conge_id = tc.id`;
    const params = [];
    if (req.user.role !== 'admin') {
      query += ' WHERE c.employe_id = $1';
      params.push(req.user.employe_id);
    }
    query += ' ORDER BY c.date_demande DESC';
    const result = await pool.query(query, params);
    res.json(result.rows.map(normalizeConge));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { employe_id, type_conge_id, date_debut, date_fin, motif, statut } = req.body;
  if (req.user.role !== 'admin' && employe_id && employe_id !== req.user.employe_id) {
    return res.status(403).json({ message: 'Vous ne pouvez créer une demande que pour vous-même.' });
  }
  const finalStatut = req.user.role === 'admin' && statut ? statut : 'en_attente';
  const targetEmployeId = req.user.role === 'admin' && employe_id ? employe_id : req.user.employe_id;
  if (!targetEmployeId) {
    return res.status(400).json({ message: 'Employé non spécifié.' });
  }
  if (!date_debut || !date_fin) {
    return res.status(400).json({ message: 'Veuillez spécifier les dates de début et de fin du congé.' });
  }
  if (date_fin < date_debut) {
    return res.status(400).json({ message: 'La date de fin ne peut pas être antérieure à la date de début.' });
  }
  if (!type_conge_id) {
    return res.status(400).json({ message: 'Veuillez sélectionner un type de congé.' });
  }

  const validationError = await validateConge(targetEmployeId, date_debut, date_fin, null);
  if (validationError) {
    return res.status(409).json({ message: validationError });
  }

  try {
    const result = await pool.query(
      'INSERT INTO conges (employe_id, type_conge_id, date_debut, date_fin, motif, statut) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [targetEmployeId, type_conge_id, date_debut, date_fin, motif || '', finalStatut]
    );
    res.status(201).json(normalizeConge(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { employe_id, type_conge_id, date_debut, date_fin, motif, statut } = req.body;
  let finalStatut;
  let targetEmployeId;
  if (req.user.role !== 'admin') {
    const existing = await pool.query('SELECT * FROM conges WHERE id = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Demande de congé non trouvée.' });
    if (existing.rows[0].employe_id !== req.user.employe_id) {
      return res.status(403).json({ message: 'Vous ne pouvez modifier que vos propres demandes.' });
    }
    finalStatut = existing.rows[0].statut;
    targetEmployeId = existing.rows[0].employe_id;
  } else {
    const existing = await pool.query('SELECT * FROM conges WHERE id = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Demande de congé non trouvée.' });
    finalStatut = statut || existing.rows[0].statut;
    targetEmployeId = employe_id || existing.rows[0].employe_id;
  }
  if (!targetEmployeId) {
    return res.status(400).json({ message: 'Employé non spécifié.' });
  }
  const newDateDebut = date_debut || (existing && existing.rows ? existing.rows[0].date_debut : undefined);
  const newDateFin = date_fin || (existing && existing.rows ? existing.rows[0].date_fin : undefined);
  if (!newDateDebut || !newDateFin) {
    return res.status(400).json({ message: 'Veuillez spécifier les dates de début et de fin du congé.' });
  }
  if (newDateFin < newDateDebut) {
    return res.status(400).json({ message: 'La date de fin ne peut pas être antérieure à la date de début.' });
  }

  const validationError = await validateConge(targetEmployeId, newDateDebut, newDateFin, id);
  if (validationError) {
    return res.status(409).json({ message: validationError });
  }

  try {
    const result = await pool.query(
      'UPDATE conges SET employe_id = $1, type_conge_id = $2, date_debut = $3, date_fin = $4, motif = $5, statut = $6 WHERE id = $7 RETURNING *',
      [targetEmployeId, type_conge_id, newDateDebut, newDateFin, motif || '', finalStatut, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Demande de congé non trouvée.' });
    res.json(normalizeConge(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.put('/:id/approuver', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('UPDATE conges SET statut = $1 WHERE id = $2 RETURNING *', ['Approuvé', req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Demande de congé non trouvée.' });
    res.json(normalizeConge(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.put('/:id/refuser', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('UPDATE conges SET statut = $1 WHERE id = $2 RETURNING *', ['Refusé', req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Demande de congé non trouvée.' });
    res.json(normalizeConge(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM conges WHERE id = $1', [req.params.id]);
    res.json({ message: 'Demande de congé supprimée.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
