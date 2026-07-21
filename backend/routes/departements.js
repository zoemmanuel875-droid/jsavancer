const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const normalizeDepartement = (row, description = '') => ({
  id: row.id,
  nom: row.nom,
  description: description || ''
});

router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM departements ORDER BY nom ASC');
    res.json(result.rows.map(row => normalizeDepartement(row)));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM departements WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Département non trouvé' });
    res.json(normalizeDepartement(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  const { nom, description } = req.body;
  if (!nom?.trim()) return res.status(400).json({ message: 'Le nom du département est obligatoire' });
  try {
    const result = await pool.query('INSERT INTO departements (nom) VALUES ($1) RETURNING *', [nom]);
    res.status(201).json(normalizeDepartement(result.rows[0], description));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { nom, description } = req.body;
  if (!nom?.trim()) return res.status(400).json({ message: 'Le nom du département est obligatoire' });
  try {
    const result = await pool.query('UPDATE departements SET nom = $1 WHERE id = $2 RETURNING *', [nom, req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Département non trouvé' });
    res.json(normalizeDepartement(result.rows[0], description));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM departements WHERE id = $1 RETURNING id', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ message: 'Département non trouvé' });
    res.json({ message: 'Département supprimé' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;