const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const normalizeTypeConge = (row) => ({
  ...row,
  nom: row.nom || row.libelle || '',
  libelle: row.libelle || row.nom || '',
  description: row.description || '',
  nombre_jours_max: row.nombre_jours_max ?? row.duree_max ?? 30,
  duree_max: row.duree_max ?? row.nombre_jours_max ?? 30,
  actif: row.actif !== undefined ? row.actif : true
});

router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM types_conges ORDER BY libelle ASC');
    res.json(result.rows.map(normalizeTypeConge));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM types_conges WHERE id = $1', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ message: 'Type de congé non trouvé' });
    res.json(normalizeTypeConge(result.rows[0]));
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  const { libelle, duree_max, nom, nombre_jours_max } = req.body;
  const label = (libelle || nom || '').trim();
  const duration = Number(duree_max ?? nombre_jours_max);
  if (!label || !Number.isInteger(duration) || duration < 1) return res.status(400).json({ message: 'Le nom et une durée positive sont obligatoires' });
  try {
    const result = await pool.query(
      'INSERT INTO types_conges (libelle, duree_max) VALUES ($1, $2) RETURNING *',
      [label, duration]
    );
    res.status(201).json(normalizeTypeConge(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { libelle, duree_max, nom, nombre_jours_max } = req.body;
  const label = (libelle || nom || '').trim();
  const duration = Number(duree_max ?? nombre_jours_max);
  if (!label || !Number.isInteger(duration) || duration < 1) return res.status(400).json({ message: 'Le nom et une durée positive sont obligatoires' });
  try {
    const result = await pool.query(
      'UPDATE types_conges SET libelle = $1, duree_max = $2 WHERE id = $3 RETURNING *',
      [label, duration, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Type de congé non trouvé' });
    res.json(normalizeTypeConge(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const used = await pool.query('SELECT 1 FROM conges WHERE type_conge_id = $1 LIMIT 1', [req.params.id]);
    if (used.rowCount) return res.status(409).json({ message: 'Suppression impossible : ce type est utilisé par une demande de congé' });
    const result = await pool.query('DELETE FROM types_conges WHERE id = $1 RETURNING id', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ message: 'Type de congé non trouvé' });
    res.json({ message: 'Type de congé supprimé' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;