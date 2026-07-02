const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

function createAuthRouter(db) {
  const router = express.Router();

  router.post('/signup', (req, res) => {
    const { email, password, organizationId, role } = req.body;

    if (!email?.trim() || !password || !organizationId) {
      return res.status(400).json({ error: 'Email, password, and organizationId are required' });
    }

    const userRole = role === 'END_USER' ? 'END_USER' : 'ORG_ADMIN';

    const org = db
      .prepare('SELECT id FROM organizations WHERE id = ?')
      .get(organizationId);

    if (!org) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);

    try {
      const result = db
        .prepare(
          'INSERT INTO users (email, password_hash, organization_id, role) VALUES (?, ?, ?, ?)'
        )
        .run(email.trim().toLowerCase(), passwordHash, organizationId, userRole);

      const user = db
        .prepare('SELECT id, email, organization_id, role FROM users WHERE id = ?')
        .get(result.lastInsertRowid);

      const token = jwt.sign(
        {
          userId: user.id,
          email: user.email,
          role: user.role,
          organizationId: user.organization_id,
        },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );

      res.status(201).json({ token, user });
    } catch (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({ error: 'Email already registered' });
      }
      throw err;
    }
  });

  router.post('/login', (req, res) => {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = db
      .prepare('SELECT id, email, password_hash, organization_id, role FROM users WHERE email = ?')
      .get(email.trim().toLowerCase());

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
        organizationId: user.organization_id,
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        organizationId: user.organization_id,
      },
    });
  });

  return router;
}

module.exports = { createAuthRouter };
