const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const normalizeStatus = (value) => {
  const normalized = (value || '').toString().trim().toLowerCase();
  if (['approuvé', 'approuve', 'approved', 'accepte', 'accepté', 'accepted'].includes(normalized)) return 'approuve';
  if (['refusé', 'refuse', 'rejected', 'refused'].includes(normalized)) return 'refuse';
  return 'en_attente';
};

const normalizeAbsenceStatus = (value) => {
  const normalized = (value || '').toString().trim().toLowerCase();
  if (['validé', 'validee', 'validated', 'approved'].includes(normalized)) return 'validee';
  if (['refusé', 'refusee', 'refused', 'rejected'].includes(normalized)) return 'refusee';
  return 'en_attente';
};

// Rapport Journalier - today's absences and conges
router.get('/journalier', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const absencesResult = await pool.query(`
      SELECT a.id, a.date_absence, a.motif, a.statut,
             e.nom, e.prenom, e.matricule, e.poste,
             d.nom AS departement
      FROM absences a
      LEFT JOIN employes e ON a.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      WHERE a.date_absence = $1
      ORDER BY e.nom, e.prenom
    `, [today]);

    const congesResult = await pool.query(`
      SELECT c.id, c.date_debut, c.date_fin, c.motif, c.statut,
             e.nom, e.prenom, e.matricule, e.poste,
             d.nom AS departement,
             tc.libelle AS type_conge
      FROM conges c
      LEFT JOIN employes e ON c.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      LEFT JOIN types_conges tc ON c.type_conge_id = tc.id
      WHERE $1 BETWEEN c.date_debut AND c.date_fin
      ORDER BY e.nom, e.prenom
    `, [today]);

    const totalEmployes = (await pool.query('SELECT COUNT(*)::int AS count FROM employes')).rows[0].count;
    const absencesAujourdhui = absencesResult.rows.length;
    const congesAujourdhui = congesResult.rows.length;
    const presentsAujourdhui = totalEmployes - absencesAujourdhui - congesAujourdhui;

    res.json({
      date: today,
      totalEmployes,
      absencesAujourdhui,
      congesAujourdhui,
      presentsAujourdhui: Math.max(0, presentsAujourdhui),
      absences: absencesResult.rows,
      conges: congesResult.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Rapport Mensuel - current month stats
router.get('/mensuel', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const monthStr = `${year}-${String(month).padStart(2, '0')}`;

    const absencesResult = await pool.query(`
      SELECT a.id, a.date_absence, a.motif, a.statut,
             e.nom, e.prenom, e.matricule,
             d.nom AS departement
      FROM absences a
      LEFT JOIN employes e ON a.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      WHERE TO_CHAR(a.date_absence, 'YYYY-MM') = $1
      ORDER BY a.date_absence DESC
    `, [monthStr]);

    const congesResult = await pool.query(`
      SELECT c.id, c.date_debut, c.date_fin, c.statut,
             e.nom, e.prenom, e.matricule,
             d.nom AS departement,
             tc.libelle AS type_conge
      FROM conges c
      LEFT JOIN employes e ON c.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      LEFT JOIN types_conges tc ON c.type_conge_id = tc.id
      WHERE (TO_CHAR(c.date_debut, 'YYYY-MM') = $1 OR TO_CHAR(c.date_fin, 'YYYY-MM') = $1)
      ORDER BY c.date_debut DESC
    `, [monthStr]);

    const totalAbsences = absencesResult.rows.length;
    const totalConges = congesResult.rows.length;

    const absencesParStatut = {};
    absencesResult.rows.forEach(a => {
      const st = a.statut || 'en_attente';
      absencesParStatut[st] = (absencesParStatut[st] || 0) + 1;
    });

    const congesParStatut = {};
    congesResult.rows.forEach(c => {
      const st = c.statut || 'en_attente';
      congesParStatut[st] = (congesParStatut[st] || 0) + 1;
    });

    res.json({
      mois: monthStr,
      nomMois: now.toLocaleString('fr-FR', { month: 'long', year: 'numeric' }),
      totalAbsences,
      totalConges,
      absencesParStatut,
      congesParStatut,
      absences: absencesResult.rows,
      conges: congesResult.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Rapport Annuel - current year stats
router.get('/annuel', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const year = new Date().getFullYear();

    const absencesResult = await pool.query(`
      SELECT a.id, a.date_absence, a.motif, a.statut,
             e.nom, e.prenom, e.matricule,
             d.nom AS departement
      FROM absences a
      LEFT JOIN employes e ON a.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      WHERE EXTRACT(YEAR FROM a.date_absence) = $1
      ORDER BY a.date_absence DESC
    `, [year]);

    const congesResult = await pool.query(`
      SELECT c.id, c.date_debut, c.date_fin, c.statut,
             e.nom, e.prenom, e.matricule,
             d.nom AS departement,
             tc.libelle AS type_conge
      FROM conges c
      LEFT JOIN employes e ON c.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      LEFT JOIN types_conges tc ON c.type_conge_id = tc.id
      WHERE EXTRACT(YEAR FROM c.date_debut) = $1 OR EXTRACT(YEAR FROM c.date_fin) = $1
      ORDER BY c.date_debut DESC
    `, [year]);

    const absencesParMois = (await pool.query(`
      SELECT EXTRACT(MONTH FROM a.date_absence)::int AS mois, COUNT(*)::int AS total
      FROM absences a
      WHERE EXTRACT(YEAR FROM a.date_absence) = $1
      GROUP BY EXTRACT(MONTH FROM a.date_absence)
      ORDER BY mois
    `, [year])).rows;

    const congesParMois = (await pool.query(`
      SELECT EXTRACT(MONTH FROM c.date_debut)::int AS mois, COUNT(*)::int AS total
      FROM conges c
      WHERE EXTRACT(YEAR FROM c.date_debut) = $1
      GROUP BY EXTRACT(MONTH FROM c.date_debut)
      ORDER BY mois
    `, [year])).rows;

    const absencesParDepartement = (await pool.query(`
      SELECT COALESCE(d.nom, 'Non assigné') AS departement, COUNT(*)::int AS total
      FROM absences a
      LEFT JOIN employes e ON a.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      WHERE EXTRACT(YEAR FROM a.date_absence) = $1
      GROUP BY d.nom
      ORDER BY total DESC
    `, [year])).rows;

    const congesParDepartement = (await pool.query(`
      SELECT COALESCE(d.nom, 'Non assigné') AS departement, COUNT(*)::int AS total
      FROM conges c
      LEFT JOIN employes e ON c.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      WHERE EXTRACT(YEAR FROM c.date_debut) = $1
      GROUP BY d.nom
      ORDER BY total DESC
    `, [year])).rows;

    const totalAbsences = absencesResult.rows.length;
    const totalConges = congesResult.rows.length;

    res.json({
      annee: year,
      totalAbsences,
      totalConges,
      absencesParMois,
      congesParMois,
      absencesParDepartement,
      congesParDepartement,
      absences: absencesResult.rows,
      conges: congesResult.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Rapport par Employé
router.get('/employe/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const employeId = parseInt(req.params.id);

    const employe = (await pool.query(`
      SELECT e.*, d.nom AS departement
      FROM employes e
      LEFT JOIN departements d ON e.departement_id = d.id
      WHERE e.id = $1
    `, [employeId])).rows[0];

    if (!employe) {
      return res.status(404).json({ message: 'Employé non trouvé' });
    }

    const absencesResult = await pool.query(`
      SELECT a.id, a.date_absence, a.motif, a.statut
      FROM absences a
      WHERE a.employe_id = $1
      ORDER BY a.date_absence DESC
    `, [employeId]);

    const congesResult = await pool.query(`
      SELECT c.id, c.date_debut, c.date_fin, c.motif, c.statut,
             tc.libelle AS type_conge
      FROM conges c
      LEFT JOIN types_conges tc ON c.type_conge_id = tc.id
      WHERE c.employe_id = $1
      ORDER BY c.date_debut DESC
    `, [employeId]);

    const totalAbsences = absencesResult.rows.length;
    const totalConges = congesResult.rows.length;

    let totalJoursConge = 0;
    congesResult.rows.forEach(c => {
      if (c.date_debut && c.date_fin) {
        const debut = new Date(c.date_debut);
        const fin = new Date(c.date_fin);
        const diff = Math.ceil((fin - debut) / (1000 * 60 * 60 * 24)) + 1;
        if (diff > 0) totalJoursConge += diff;
      }
    });

    const absencesParStatut = {};
    absencesResult.rows.forEach(a => {
      const st = a.statut || 'en_attente';
      absencesParStatut[st] = (absencesParStatut[st] || 0) + 1;
    });

    const congesParStatut = {};
    congesResult.rows.forEach(c => {
      const st = c.statut || 'en_attente';
      congesParStatut[st] = (congesParStatut[st] || 0) + 1;
    });

    res.json({
      employe,
      totalAbsences,
      totalConges,
      totalJoursConge,
      absencesParStatut,
      congesParStatut,
      absences: absencesResult.rows,
      conges: congesResult.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Rapport par Département
router.get('/departement/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const departementId = parseInt(req.params.id);

    const departement = (await pool.query('SELECT * FROM departements WHERE id = $1', [departementId])).rows[0];
    if (!departement) {
      return res.status(404).json({ message: 'Département non trouvé' });
    }

    const employesResult = await pool.query(`
      SELECT e.id, e.nom, e.prenom, e.matricule, e.poste
      FROM employes e
      WHERE e.departement_id = $1
      ORDER BY e.nom, e.prenom
    `, [departementId]);

    const employeIds = employesResult.rows.map(e => e.id);

    let absencesResult = { rows: [] };
    let congesResult = { rows: [] };

    if (employeIds.length > 0) {
      absencesResult = await pool.query(`
        SELECT a.id, a.date_absence, a.motif, a.statut,
               e.nom, e.prenom
        FROM absences a
        LEFT JOIN employes e ON a.employe_id = e.id
        WHERE a.employe_id = ANY($1)
        ORDER BY a.date_absence DESC
      `, [employeIds]);

      congesResult = await pool.query(`
        SELECT c.id, c.date_debut, c.date_fin, c.statut,
               e.nom, e.prenom,
               tc.libelle AS type_conge
        FROM conges c
        LEFT JOIN employes e ON c.employe_id = e.id
        LEFT JOIN types_conges tc ON c.type_conge_id = tc.id
        WHERE c.employe_id = ANY($1)
        ORDER BY c.date_debut DESC
      `, [employeIds]);
    }

    const absencesParStatut = {};
    absencesResult.rows.forEach(a => {
      const st = a.statut || 'en_attente';
      absencesParStatut[st] = (absencesParStatut[st] || 0) + 1;
    });

    const congesParStatut = {};
    congesResult.rows.forEach(c => {
      const st = c.statut || 'en_attente';
      congesParStatut[st] = (congesParStatut[st] || 0) + 1;
    });

    res.json({
      departement,
      totalEmployes: employesResult.rows.length,
      totalAbsences: absencesResult.rows.length,
      totalConges: congesResult.rows.length,
      absencesParStatut,
      congesParStatut,
      employes: employesResult.rows,
      absences: absencesResult.rows,
      conges: congesResult.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Rapport des Congés - all leave requests with stats
router.get('/conges', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const congesResult = await pool.query(`
      SELECT c.id, c.date_debut, c.date_fin, c.motif, c.statut, c.date_demande,
             e.nom, e.prenom, e.matricule,
             d.nom AS departement,
             tc.libelle AS type_conge
      FROM conges c
      LEFT JOIN employes e ON c.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      LEFT JOIN types_conges tc ON c.type_conge_id = tc.id
      ORDER BY c.date_demande DESC
    `);

    const total = congesResult.rows.length;
    const enAttente = congesResult.rows.filter(c => normalizeStatus(c.statut) === 'en_attente').length;
    const approuves = congesResult.rows.filter(c => normalizeStatus(c.statut) === 'approuve').length;
    const refuses = congesResult.rows.filter(c => normalizeStatus(c.statut) === 'refuse').length;

    const parType = (await pool.query(`
      SELECT COALESCE(tc.libelle, 'Non défini') AS type, COUNT(*)::int AS total
      FROM conges c
      LEFT JOIN types_conges tc ON c.type_conge_id = tc.id
      GROUP BY tc.libelle
      ORDER BY total DESC
    `)).rows;

    const parDepartement = (await pool.query(`
      SELECT COALESCE(d.nom, 'Non assigné') AS departement, COUNT(*)::int AS total
      FROM conges c
      LEFT JOIN employes e ON c.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      GROUP BY d.nom
      ORDER BY total DESC
    `)).rows;

    let totalJours = 0;
    congesResult.rows.forEach(c => {
      if (c.date_debut && c.date_fin) {
        const debut = new Date(c.date_debut);
        const fin = new Date(c.date_fin);
        const diff = Math.ceil((fin - debut) / (1000 * 60 * 60 * 24)) + 1;
        if (diff > 0) totalJours += diff;
      }
    });

    res.json({
      total,
      enAttente,
      approuves,
      refuses,
      totalJours,
      parType,
      parDepartement,
      conges: congesResult.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Rapport des Absences - all absences with stats
router.get('/absences', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const absencesResult = await pool.query(`
      SELECT a.id, a.date_absence, a.motif, a.statut,
             e.nom, e.prenom, e.matricule,
             d.nom AS departement
      FROM absences a
      LEFT JOIN employes e ON a.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      ORDER BY a.date_absence DESC
    `);

    const total = absencesResult.rows.length;
    const enAttente = absencesResult.rows.filter(a => normalizeAbsenceStatus(a.statut) === 'en_attente').length;
    const validees = absencesResult.rows.filter(a => normalizeAbsenceStatus(a.statut) === 'validee').length;
    const refusees = absencesResult.rows.filter(a => normalizeAbsenceStatus(a.statut) === 'refusee').length;

    const parDepartement = (await pool.query(`
      SELECT COALESCE(d.nom, 'Non assigné') AS departement, COUNT(*)::int AS total
      FROM absences a
      LEFT JOIN employes e ON a.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      GROUP BY d.nom
      ORDER BY total DESC
    `)).rows;

    const parMois = (await pool.query(`
      SELECT TO_CHAR(a.date_absence, 'YYYY-MM') AS mois, COUNT(*)::int AS total
      FROM absences a
      GROUP BY TO_CHAR(a.date_absence, 'YYYY-MM'), DATE_TRUNC('month', a.date_absence)
      ORDER BY DATE_TRUNC('month', a.date_absence) DESC
    `)).rows;

    const topEmployes = (await pool.query(`
      SELECT e.nom, e.prenom, COUNT(*)::int AS total
      FROM absences a
      LEFT JOIN employes e ON a.employe_id = e.id
      WHERE e.id IS NOT NULL
      GROUP BY e.id, e.nom, e.prenom
      ORDER BY total DESC
      LIMIT 5
    `)).rows;

    res.json({
      total,
      enAttente,
      validees,
      refusees,
      parDepartement,
      parMois,
      topEmployes,
      absences: absencesResult.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Full export data
router.get('/tout', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const absences = (await pool.query(`
      SELECT a.id, a.date_absence, a.motif, a.statut,
             e.nom, e.prenom, e.matricule,
             d.nom AS departement
      FROM absences a
      LEFT JOIN employes e ON a.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      ORDER BY a.date_absence DESC
    `)).rows;

    const conges = (await pool.query(`
      SELECT c.id, c.date_debut, c.date_fin, c.motif, c.statut, c.date_demande,
             e.nom, e.prenom, e.matricule,
             d.nom AS departement,
             tc.libelle AS type_conge
      FROM conges c
      LEFT JOIN employes e ON c.employe_id = e.id
      LEFT JOIN departements d ON e.departement_id = d.id
      LEFT JOIN types_conges tc ON c.type_conge_id = tc.id
      ORDER BY c.date_demande DESC
    `)).rows;

    const employes = (await pool.query(`
      SELECT e.id, e.matricule, e.nom, e.prenom, e.poste, e.email, e.telephone,
             d.nom AS departement
      FROM employes e
      LEFT JOIN departements d ON e.departement_id = d.id
      ORDER BY e.nom, e.prenom
    `)).rows;

    res.json({ absences, conges, employes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
