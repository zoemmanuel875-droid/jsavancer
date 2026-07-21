const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const normalizeEmploye = (row) => ({
  ...row,
  statut: row.statut || 'actif',
  poste_nom: row.poste_nom || row.poste || '',
  departement_nom: row.departement_nom || ''
});

router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.*, d.nom as departement_nom, e.poste as poste_nom, 'actif' as statut
       FROM employes e
       LEFT JOIN departements d ON e.departement_id = d.id
       ORDER BY e.nom ASC`
    );
    res.json(result.rows.map(normalizeEmploye));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.*, d.nom as departement_nom, e.poste as poste_nom, 'actif' as statut
       FROM employes e
       LEFT JOIN departements d ON e.departement_id = d.id
       WHERE e.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Employé non trouvé' });
    res.json(normalizeEmploye(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  const { matricule, nom, prenom, sexe, date_naissance, telephone, email, adresse, poste, poste_nom, date_embauche, departement_id } = req.body;
  if (!matricule?.trim() || !nom?.trim() || !prenom?.trim() || !email?.trim()) {
    return res.status(400).json({ message: 'Matricule, nom, prénom et email sont obligatoires' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO employes (matricule, nom, prenom, sexe, date_naissance, telephone, email, adresse, poste, date_embauche, departement_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *',
      [matricule, nom, prenom, sexe, date_naissance, telephone, email, adresse, poste || poste_nom || '', date_embauche, departement_id || null]
    );
    res.status(201).json(normalizeEmploye(result.rows[0]));
  } catch (err) {
    console.error(err);
    if (err.code === '23505') return res.status(409).json({ message: 'Ce matricule existe déjà' });
    if (err.code === '23503') return res.status(400).json({ message: 'Le département sélectionné est invalide' });
    res.status(500).json({ message: 'Impossible de créer l’employé' });
  }
});

router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { matricule, nom, prenom, sexe, date_naissance, telephone, email, adresse, poste, poste_nom, date_embauche, departement_id } = req.body;
  if (!matricule?.trim() || !nom?.trim() || !prenom?.trim() || !email?.trim()) {
    return res.status(400).json({ message: 'Matricule, nom, prénom et email sont obligatoires' });
  }
  try {
    const result = await pool.query(
      'UPDATE employes SET matricule = $1, nom = $2, prenom = $3, sexe = $4, date_naissance = $5, telephone = $6, email = $7, adresse = $8, poste = $9, date_embauche = $10, departement_id = $11 WHERE id = $12 RETURNING *',
      [matricule, nom, prenom, sexe, date_naissance, telephone, email, adresse, poste || poste_nom || '', date_embauche, departement_id || null, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Employé non trouvé' });
    res.json(normalizeEmploye(result.rows[0]));
  } catch (err) {
    console.error(err);
    if (err.code === '23505') return res.status(409).json({ message: 'Ce matricule existe déjà' });
    if (err.code === '23503') return res.status(400).json({ message: 'Le département sélectionné est invalide' });
    res.status(500).json({ message: 'Impossible de modifier l’employé' });
  }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM employes WHERE id = $1 RETURNING id', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ message: 'Employé non trouvé' });
    res.json({ message: 'Employé supprimé' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;