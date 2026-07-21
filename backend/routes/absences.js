const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const CONGE_STATUSES_ACTIVE = "('en_attente', 'accepte', 'approuve', 'approuvé')";
const ABSENCE_STATUSES_ACTIVE = "('en_attente', 'validee', 'validée')";

const normalizeAbsenceStatus = (status) => {
  const value = (status || '').toString().trim().toLowerCase();
  if (['validee', 'validée', 'accepted', 'approuve', 'approuvé'].includes(value)) return 'validee';
  if (['refusee', 'refusée', 'refused', 'rejected'].includes(value)) return 'refusee';
  return 'en_attente';
};

const normalizeAbsence = (row) => ({
  id: row.id,
  employe_id: row.employe_id,
  employe_nom: row.employe_nom || '',
  employe_prenom: row.employe_prenom || '',
  date_debut: row.date_debut || row.date_absence || null,
  date_fin: row.date_fin || row.date_absence || null,
  motif: row.motif || '',
  type: row.type || (row.justification && row.justification !== '' ? 'justifiee' : 'non_justifiee'),
  justification: row.justification || '',
  statut: normalizeAbsenceStatus(row.statut),
  commentaire: row.commentaire || ''
});

async function validateAbsence(employeId, startDate, endDate, excludeId) {
  const today = new Date().toISOString().split('T')[0];
  const excludeClause = excludeId ? `AND id != ${parseInt(excludeId)}` : '';

  const pending = await pool.query(
    `SELECT id FROM absences WHERE employe_id = $1 ${excludeClause} AND statut = 'en_attente' LIMIT 1`,
    [employeId]
  );
  if (pending.rows.length > 0) {
    return "Impossible d'enregistrer cette absence : l'employé a déjà une absence en attente de traitement. Veuillez patienter jusqu'à ce qu'elle soit validée ou refusée.";
  }

  const activeApproved = await pool.query(
    `SELECT id FROM absences WHERE employe_id = $1 ${excludeClause}
     AND statut IN ('validee', 'validée') AND date_absence >= $2 LIMIT 1`,
    [employeId, today]
  );
  if (activeApproved.rows.length > 0) {
    return "Impossible d'enregistrer cette absence : l'employé a déjà une absence approuvée en cours. Vous devez attendre la fin de la période avant d'en créer une nouvelle.";
  }

  const congeOverlap = await pool.query(
    `SELECT id FROM conges WHERE employe_id = $1
     AND statut IN ('en_attente', 'accepte', 'approuve', 'approuvé')
     AND date_debut <= $3 AND date_fin >= $2 LIMIT 1`,
    [employeId, startDate, endDate]
  );
  if (congeOverlap.rows.length > 0) {
    return "Impossible d'enregistrer cette absence : l'employé est déjà en congé sur cette période. Un employé ne peut pas être absent et en congé en même temps.";
  }

  return null;
}

router.get('/', authenticateToken, async (req, res) => {
  try {
    let query = `SELECT a.*, e.nom AS employe_nom, e.prenom AS employe_prenom
                 FROM absences a
                 LEFT JOIN employes e ON a.employe_id = e.id`;
    const params = [];
    if (req.user.role !== 'admin') {
      query += ' WHERE a.employe_id = $1';
      params.push(req.user.employe_id);
    }
    query += ' ORDER BY a.date_absence DESC';
    const result = await pool.query(query, params);
    res.json(result.rows.map(normalizeAbsence));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { employe_id, date_debut, date_fin, date_absence, motif, justification, type, statut } = req.body;
  if (req.user.role !== 'admin' && employe_id && employe_id !== req.user.employe_id) {
    return res.status(403).json({ message: 'Vous ne pouvez déclarer une absence que pour vous-même.' });
  }
  const finalStatut = req.user.role === 'admin' && statut ? statut : 'en_attente';
  const targetEmployeId = req.user.role === 'admin' && employe_id ? employe_id : req.user.employe_id;
  if (!targetEmployeId) {
    return res.status(400).json({ message: 'Employé non spécifié.' });
  }
  const startDate = date_debut || date_absence;
  const endDate = date_fin || startDate;
  if (!startDate) {
    return res.status(400).json({ message: 'Veuillez spécifier la date de l\'absence.' });
  }
  if (endDate < startDate) {
    return res.status(400).json({ message: 'La date de fin ne peut pas être antérieure à la date de début.' });
  }
  const normalizedType = type === 'justifiee' ? 'justifiee' : 'non_justifiee';
  const normalizedJustification = justification || (normalizedType === 'justifiee' ? 'Justifiée' : 'Non justifiée');

  const validationError = await validateAbsence(targetEmployeId, startDate, endDate, null);
  if (validationError) {
    return res.status(409).json({ message: validationError });
  }

  try {
    const result = await pool.query(
      'INSERT INTO absences (employe_id, date_absence, motif, justification, statut) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [targetEmployeId, startDate, motif || '', normalizedJustification, finalStatut]
    );
    res.status(201).json(normalizeAbsence({ ...result.rows[0], date_debut: startDate, date_fin: endDate, type: normalizedType }));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { employe_id, date_debut, date_fin, date_absence, motif, justification, type, statut } = req.body;
  let finalStatut;
  let targetEmployeId;
  if (req.user.role !== 'admin') {
    const existing = await pool.query('SELECT * FROM absences WHERE id = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Absence non trouvée.' });
    if (existing.rows[0].employe_id !== req.user.employe_id) {
      return res.status(403).json({ message: 'Vous ne pouvez modifier que vos propres absences.' });
    }
    finalStatut = existing.rows[0].statut;
    targetEmployeId = existing.rows[0].employe_id;
  } else {
    const existing = await pool.query('SELECT * FROM absences WHERE id = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Absence non trouvée.' });
    finalStatut = statut || existing.rows[0].statut;
    targetEmployeId = employe_id || existing.rows[0].employe_id;
  }
  const startDate = date_debut || date_absence;
  const endDate = date_fin || startDate;
  if (!startDate) {
    return res.status(400).json({ message: 'Veuillez spécifier la date de l\'absence.' });
  }
  if (endDate < startDate) {
    return res.status(400).json({ message: 'La date de fin ne peut pas être antérieure à la date de début.' });
  }
  const normalizedType = type === 'justifiee' ? 'justifiee' : 'non_justifiee';
  const normalizedJustification = justification || (normalizedType === 'justifiee' ? 'Justifiée' : 'Non justifiée');

  const validationError = await validateAbsence(targetEmployeId, startDate, endDate, id);
  if (validationError) {
    return res.status(409).json({ message: validationError });
  }

  try {
    const result = await pool.query(
      'UPDATE absences SET employe_id = $1, date_absence = $2, motif = $3, justification = $4, statut = $5 WHERE id = $6 RETURNING *',
      [targetEmployeId, startDate, motif || '', normalizedJustification, finalStatut, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Absence non trouvée.' });
    res.json(normalizeAbsence({ ...result.rows[0], date_debut: startDate, date_fin: endDate, type: normalizedType }));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM absences WHERE id = $1', [req.params.id]);
    res.json({ message: 'Absence supprimée.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.put('/:id/valider', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('UPDATE absences SET statut = $1 WHERE id = $2 RETURNING *', ['validee', req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Absence non trouvée.' });
    res.json(normalizeAbsence(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.put('/:id/refuser', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('UPDATE absences SET statut = $1 WHERE id = $2 RETURNING *', ['refusee', req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Absence non trouvée.' });
    res.json(normalizeAbsence(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
