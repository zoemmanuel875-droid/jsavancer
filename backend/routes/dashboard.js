const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const normalizeStatus = (value) => {
  const normalized = (value || '').toString().trim().toLowerCase();
  if (['approuvé', 'approuve', 'approved', 'accepte', 'accepté', 'accepted'].includes(normalized)) return 'approuve';
  if (['refusé', 'refuse', 'rejected', 'refused'].includes(normalized)) return 'refuse';
  return 'en_attente';
};

router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const [employesCount, departementsCount, congesCount, absencesCount, congesEnAttente, congesApprouves, congesRefuses] = await Promise.all([
      pool.query('SELECT COUNT(*)::int AS count FROM employes'),
      pool.query('SELECT COUNT(*)::int AS count FROM departements'),
      pool.query('SELECT COUNT(*)::int AS count FROM conges'),
      pool.query('SELECT COUNT(*)::int AS count FROM absences'),
      pool.query("SELECT COUNT(*)::int AS count FROM conges WHERE LOWER(statut) IN ('en_attente', 'en attente', 'pending')"),
      pool.query("SELECT COUNT(*)::int AS count FROM conges WHERE LOWER(statut) IN ('approuvé', 'approuve', 'approved', 'accepte', 'accepté', 'accepted')"),
      pool.query("SELECT COUNT(*)::int AS count FROM conges WHERE LOWER(statut) IN ('refusé', 'refuse', 'rejected', 'refused')")
    ]);

    const congesParMois = (await pool.query(`
      SELECT TO_CHAR(date_demande, 'Mon') AS mois, COUNT(*)::int AS total
      FROM conges
      GROUP BY TO_CHAR(date_demande, 'Mon'), DATE_TRUNC('month', date_demande)
      ORDER BY DATE_TRUNC('month', date_demande)
    `)).rows;

    const absencesParMois = (await pool.query(`
      SELECT TO_CHAR(date_absence, 'Mon') AS mois, COUNT(*)::int AS total
      FROM absences
      GROUP BY TO_CHAR(date_absence, 'Mon'), DATE_TRUNC('month', date_absence)
      ORDER BY DATE_TRUNC('month', date_absence)
    `)).rows;

    const congesParType = (await pool.query(`
      SELECT tc.libelle AS type, COUNT(*)::int AS total
      FROM conges c
      LEFT JOIN types_conges tc ON c.type_conge_id = tc.id
      GROUP BY tc.libelle
      ORDER BY total DESC
    `)).rows;

    const demandesRecent = (await pool.query(`
      SELECT c.id, c.employe_id, c.type_conge_id, c.date_debut, c.date_fin, c.statut,
             e.prenom AS employe_prenom, e.nom AS employe_nom,
             tc.libelle AS type_conge_nom
      FROM conges c
      LEFT JOIN employes e ON c.employe_id = e.id
      LEFT JOIN types_conges tc ON c.type_conge_id = tc.id
      ORDER BY c.id DESC
      LIMIT 5
    `)).rows;

    const absencesRecent = (await pool.query(`
      SELECT a.id, a.employe_id, a.date_absence AS date_debut, a.motif,
             e.prenom AS employe_prenom, e.nom AS employe_nom,
             CASE WHEN a.justification IS NOT NULL AND a.justification <> '' THEN 'justifiee' ELSE 'non_justifiee' END AS type
      FROM absences a
      LEFT JOIN employes e ON a.employe_id = e.id
      ORDER BY a.id DESC
      LIMIT 5
    `)).rows;

    res.json({
      totalEmployes: employesCount.rows[0].count || 0,
      totalDepartements: departementsCount.rows[0].count || 0,
      employesActifs: employesCount.rows[0].count || 0,
      totalConges: congesCount.rows[0].count || 0,
      totalAbsences: absencesCount.rows[0].count || 0,
      congesEnAttente: congesEnAttente.rows[0].count || 0,
      congesApprouves: congesApprouves.rows[0].count || 0,
      congesRefuses: congesRefuses.rows[0].count || 0,
      congesParMois,
      absencesParMois,
      congesParType,
      demandesRecent,
      absencesRecent
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.get('/', authenticateToken, async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT COUNT(*)::int AS total_employes FROM employes
    `);
    res.json({
      totalEmployes: stats.rows[0].total_employes || 0,
      totalDepartements: 0,
      employesActifs: 0,
      congesEnAttente: 0,
      congesApprouves: 0,
      congesRefuses: 0,
      totalAbsences: 0,
      congesParMois: [],
      absencesParMois: [],
      congesParType: [],
      demandesRecent: [],
      absencesRecent: []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;