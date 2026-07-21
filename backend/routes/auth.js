const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'gestion-absence-conge-secret-key-2024';

const verifyPassword = async (candidatePassword, storedPassword) => {
  if (!storedPassword) {
    return false;
  }

  try {
    const isValid = await bcrypt.compare(candidatePassword, storedPassword);
    if (isValid) {
      return true;
    }
  } catch (err) {
    return false;
  }

  return storedPassword === candidatePassword;
};

// POST /api/auth/register (admin only - no public registration)
router.post('/register', async (req, res) => {
  return res.status(403).json({ message: 'Inscription publique désactivée. Contactez l\'administrateur.' });
});

// Separate endpoint for admin to create users with full data
router.post('/admin-create', authenticateToken, requireAdmin, async (req, res) => {
  const { username, email, password, role, employe_id } = req.body;
  const loginUsername = (username || email || '').toString().trim().toLowerCase();

  if (!loginUsername || !password) {
    return res.status(400).json({ message: 'Email et mot de passe requis' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existing = await client.query('SELECT id FROM users WHERE LOWER(username) = $1', [loginUsername]);
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Ce nom d\'utilisateur existe déjà' });
    }

    // Admin accounts can exist without an employee record
    if (role === 'admin') {
      const userResult = await client.query(
        'INSERT INTO users (username, password, role) VALUES ($1, $2, $3) RETURNING id, username, role, employe_id',
        [loginUsername, await bcrypt.hash(password, 10), 'admin']
      );
      await client.query('COMMIT');
      return res.status(201).json({
        message: 'Administrateur créé avec succès',
        user: userResult.rows[0]
      });
    }

    // For employee accounts, require an existing employe_id
    if (!employe_id) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Veuillez sélectionner un employé existant' });
    }

    // Check that the employe exists
    const empCheck = await client.query('SELECT id FROM employes WHERE id = $1', [employe_id]);
    if (empCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Employé introuvable' });
    }

    // Check that this employe does not already have a user account
    const existingEmpUser = await client.query('SELECT id FROM users WHERE employe_id = $1', [employe_id]);
    if (existingEmpUser.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Cet employé a déjà un compte utilisateur' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await client.query(
      'INSERT INTO users (username, password, role, employe_id) VALUES ($1, $2, $3, $4) RETURNING id, username, role, employe_id',
      [loginUsername, hashedPassword, role || 'employe', employe_id]
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Compte créé avec succès',
      user: result.rows[0]
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Register error:', err);
    res.status(500).json({ message: 'Erreur lors de la création du compte' });
  } finally {
    client.release();
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { username, email, password } = req.body;
  const loginIdentifier = (username || email || '').toString().trim().toLowerCase();

  if (!loginIdentifier || !password) {
    return res.status(400).json({ message: 'Identifiant et mot de passe requis' });
  }

  try {
    const result = await pool.query(
      `SELECT u.id, u.username, u.password, u.role, u.employe_id, e.nom, e.prenom, e.email
       FROM users u
       LEFT JOIN employes e ON u.employe_id = e.id
       WHERE LOWER(u.username) = $1 OR (u.employe_id IS NOT NULL AND LOWER(e.email) = $1)
       ORDER BY CASE WHEN LOWER(u.username) = $1 THEN 0 ELSE 1 END
       LIMIT 1`,
      [loginIdentifier]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
    }

    const user = result.rows[0];
    const validPassword = await verifyPassword(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
    }

    if (user.password && user.password !== '' && !user.password.startsWith('$2')) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, user.id]);
    }

    const employeInfo = user.employe_id ? {
      id: user.employe_id,
      nom: user.nom,
      prenom: user.prenom,
      email: user.email
    } : null;

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role,
        employe_id: user.employe_id
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        employe_id: user.employe_id,
        email: user.email,
        nom: user.nom,
        prenom: user.prenom,
        employe: employeInfo
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Erreur lors de la connexion' });
  }
});

// GET /api/auth/users (admin only)
router.get('/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.username, u.role, u.employe_id, e.nom, e.prenom, e.email
       FROM users u
       LEFT JOIN employes e ON u.employe_id = e.id
       ORDER BY u.id ASC`
    );

    res.json(result.rows.map(user => ({
      id: user.id,
      username: user.username,
      role: user.role,
      employe_id: user.employe_id,
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      actif: true
    })));
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.post('/users', authenticateToken, requireAdmin, async (req, res) => {
  const { username, email, password, role, employe_id } = req.body;
  const loginUsername = (username || email || '').toString().trim().toLowerCase();
  if (!loginUsername || !password) {
    return res.status(400).json({ message: 'Identifiant et mot de passe requis' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const existing = await client.query('SELECT id FROM users WHERE LOWER(username) = $1', [loginUsername]);
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Ce nom d\'utilisateur existe d' });
    }

    // Admin accounts can exist without an employee record
    if (role === 'admin') {
      const userResult = await client.query(
        'INSERT INTO users (username, password, role) VALUES ($1, $2, $3) RETURNING id, username, role, employe_id',
        [loginUsername, await bcrypt.hash(password, 10), 'admin']
      );
      await client.query('COMMIT');
      return res.status(201).json(userResult.rows[0]);
    }

    if (!employe_id) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Veuillez slectionner un employ existant' });
    }

    const empCheck = await client.query('SELECT id FROM employes WHERE id = $1', [employe_id]);
    if (empCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Employ introuvable' });
    }

    const existingEmpUser = await client.query('SELECT id FROM users WHERE employe_id = $1', [employe_id]);
    if (existingEmpUser.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Cet employ a dj un compte utilisateur' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userResult = await client.query(
      'INSERT INTO users (username, password, role, employe_id) VALUES ($1, $2, $3, $4) RETURNING id, username, role, employe_id',
      [loginUsername, hashedPassword, role || 'employe', employe_id]
    );
    await client.query('COMMIT');
    res.status(201).json(userResult.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create user error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  } finally {
    client.release();
  }
});

router.put('/users/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { username, email, role, employe_id } = req.body;
  const loginUsername = (username || email || '').toString().trim().toLowerCase();

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const userResult = await client.query(
      'UPDATE users SET username = $1, role = $2 WHERE id = $3 RETURNING id, username, role, employe_id',
      [loginUsername, role || 'employe', req.params.id]
    );
    if (userResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Utilisateur non trouv' });
    }

    const currentUser = userResult.rows[0];

    // If role changed to admin, remove employe_id link
    if (role === 'admin') {
      await client.query('UPDATE users SET employe_id = NULL WHERE id = $1', [req.params.id]);
    } else if (employe_id) {
      // If role is employee, update employe_id
      const empCheck = await client.query('SELECT id FROM employes WHERE id = $1', [employe_id]);
      if (empCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: 'Employ introuvable' });
      }
      const existingEmpUser = await client.query('SELECT id FROM users WHERE employe_id = $1 AND id != $2', [employe_id, req.params.id]);
      if (existingEmpUser.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: 'Cet employ a dj un compte utilisateur' });
      }
      await client.query('UPDATE users SET employe_id = $1 WHERE id = $2', [employe_id, req.params.id]);
    }

    await client.query('COMMIT');
    const updated = await pool.query('SELECT id, username, role, employe_id FROM users WHERE id = $1', [req.params.id]);
    res.json(updated.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Update user error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  } finally {
    client.release();
  }
});

router.delete('/users/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
    res.json({ message: 'Utilisateur supprimé' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.username, u.role, u.employe_id, e.nom, e.prenom, e.email
       FROM users u
       LEFT JOIN employes e ON u.employe_id = e.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }

    const user = result.rows[0];
    const employeInfo = user.employe_id ? {
      id: user.employe_id,
      nom: user.nom,
      prenom: user.prenom,
      email: user.email
    } : null;

    res.json({ ...user, employe: employeInfo });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', authenticateToken, async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Ancien et nouveau mot de passe requis' });
  }

  try {
    const result = await pool.query('SELECT password FROM users WHERE id = $1', [req.user.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }

    const validPassword = await bcrypt.compare(currentPassword, result.rows[0].password);
    if (!validPassword) {
      return res.status(400).json({ message: 'Mot de passe actuel incorrect' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, req.user.id]);

    res.json({ message: 'Mot de passe changé avec succès' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// PUT /api/auth/profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE users SET username = $1 WHERE id = $2 RETURNING id, username, role, employe_id',
      [req.body.username || req.user.username, req.user.id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;