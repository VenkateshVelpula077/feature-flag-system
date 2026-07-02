require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { initDb } = require('./db/schema');
const { createSuperAdminRouter } = require('./routes/superAdmin');
const { createAuthRouter } = require('./routes/auth');
const { createFeatureFlagsRouter } = require('./routes/featureFlags');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = initDb();
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/super-admin', createSuperAdminRouter(db));
app.use('/api/auth', createAuthRouter(db));
app.use('/api/feature-flags', createFeatureFlagsRouter(db));

app.use('/super-admin', express.static(path.join(__dirname, '..', '..', 'frontend-super-admin')));
app.use('/admin', express.static(path.join(__dirname, '..', '..', 'frontend-admin')));
app.use('/user', express.static(path.join(__dirname, '..', '..', 'frontend-user')));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
  console.log(`Super Admin UI: http://localhost:${PORT}/super-admin`);
  console.log(`Admin UI:       http://localhost:${PORT}/admin`);
  console.log(`User UI:        http://localhost:${PORT}/user`);
});
