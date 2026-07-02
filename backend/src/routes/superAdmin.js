const express = require('express');
const jwt = require('jsonwebtoken');
const { authenticate, requireRole } = require('../middleware/auth');

function createSuperAdminRouter(db) {
  const router = express.Router();

  router.post('/login', (req, res) => {
    const { email, password } = req.body;

    if (
      email !== process.env.SUPER_ADMIN_EMAIL ||
      password !== process.env.SUPER_ADMIN_PASSWORD
    ) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { role: 'SUPER_ADMIN', email },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({ token, role: 'SUPER_ADMIN', email });
  });

  router.use(authenticate, requireRole('SUPER_ADMIN'));

  router.get('/organizations', (_req, res) => {
    const orgs = db
      .prepare('SELECT id, name, created_at FROM organizations ORDER BY id DESC')
      .all();
    res.json(orgs);
  });

  router.post('/organizations', (req, res) => {
    const { name } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ error: 'Organization name is required' });
    }

    try {
      const result = db
        .prepare('INSERT INTO organizations (name) VALUES (?)')
        .run(name.trim());

      const org = db
        .prepare('SELECT id, name, created_at FROM organizations WHERE id = ?')
        .get(result.lastInsertRowid);

      res.status(201).json(org);
    } catch (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({ error: 'Organization name already exists' });
      }
      throw err;
    }
  });

  return router;
}

module.exports = { createSuperAdminRouter };
