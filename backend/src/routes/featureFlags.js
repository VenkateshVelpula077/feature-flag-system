const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');

function createFeatureFlagsRouter(db) {
  const router = express.Router();

  router.use(authenticate);

  router.get('/', requireRole('ORG_ADMIN'), (req, res) => {
    const flags = db
      .prepare(
        `SELECT id, feature_key, enabled, created_at, updated_at
         FROM feature_flags
         WHERE organization_id = ?
         ORDER BY feature_key`
      )
      .all(req.user.organizationId);

    res.json(flags.map((f) => ({ ...f, enabled: Boolean(f.enabled) })));
  });

  router.post('/', requireRole('ORG_ADMIN'), (req, res) => {
    const { featureKey, enabled = false } = req.body;

    if (!featureKey?.trim()) {
      return res.status(400).json({ error: 'featureKey is required' });
    }

    const key = featureKey.trim();

    try {
      const result = db
        .prepare(
          `INSERT INTO feature_flags (organization_id, feature_key, enabled)
           VALUES (?, ?, ?)`
        )
        .run(req.user.organizationId, key, enabled ? 1 : 0);

      const flag = db
        .prepare('SELECT id, feature_key, enabled, created_at, updated_at FROM feature_flags WHERE id = ?')
        .get(result.lastInsertRowid);

      res.status(201).json({ ...flag, enabled: Boolean(flag.enabled) });
    } catch (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({ error: 'Feature flag already exists for this organization' });
      }
      throw err;
    }
  });

  router.patch('/:id', requireRole('ORG_ADMIN'), (req, res) => {
    const { enabled } = req.body;

    if (typeof enabled !== 'boolean') {
      return res.status(400).json({ error: 'enabled must be a boolean' });
    }

    const existing = db
      .prepare('SELECT id FROM feature_flags WHERE id = ? AND organization_id = ?')
      .get(req.params.id, req.user.organizationId);

    if (!existing) {
      return res.status(404).json({ error: 'Feature flag not found' });
    }

    db.prepare(
      `UPDATE feature_flags SET enabled = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(enabled ? 1 : 0, req.params.id);

    const flag = db
      .prepare('SELECT id, feature_key, enabled, created_at, updated_at FROM feature_flags WHERE id = ?')
      .get(req.params.id);

    res.json({ ...flag, enabled: Boolean(flag.enabled) });
  });

  router.delete('/:id', requireRole('ORG_ADMIN'), (req, res) => {
    const result = db
      .prepare('DELETE FROM feature_flags WHERE id = ? AND organization_id = ?')
      .run(req.params.id, req.user.organizationId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Feature flag not found' });
    }

    res.status(204).send();
  });

  router.post('/check', requireRole('END_USER', 'ORG_ADMIN'), (req, res) => {
    const { featureKey } = req.body;

    if (!featureKey?.trim()) {
      return res.status(400).json({ error: 'featureKey is required' });
    }

    const flag = db
      .prepare(
        `SELECT feature_key, enabled FROM feature_flags
         WHERE organization_id = ? AND feature_key = ?`
      )
      .get(req.user.organizationId, featureKey.trim());

    if (!flag) {
      return res.json({
        featureKey: featureKey.trim(),
        enabled: false,
        exists: false,
      });
    }

    res.json({
      featureKey: flag.feature_key,
      enabled: Boolean(flag.enabled),
      exists: true,
    });
  });

  return router;
}

module.exports = { createFeatureFlagsRouter };
