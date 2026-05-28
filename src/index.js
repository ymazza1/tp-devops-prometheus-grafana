// api/src/index.js

const express = require('express');
const {
  register,
  httpRequestsTotal,
  httpRequestDurationSeconds,
  activeConnections,
  ordersCreatedTotal,
} = require('./metrics');

const app = express();
app.use(express.json());

// ─── MIDDLEWARE D'INSTRUMENTATION ──────────────────────────────────────────
// Ce middleware mesure automatiquement toutes les requêtes.
// Il se déclenche AVANT la route, et enregistre la métrique APRÈS la réponse.
app.use((req, res, next) => {
  const endTimer = httpRequestDurationSeconds.startTimer({
    method: req.method,
    route: req.path,
  });

  activeConnections.inc();

  res.on('finish', () => {
    httpRequestsTotal.inc({
      method: req.method,
      route: req.path,
      status_code: res.statusCode,
    });
    endTimer();
    activeConnections.dec();
  });

  next();
});

// ─── ROUTES MÉTIER ─────────────────────────────────────────────────────────

// Simule un catalogue produits (réponse rapide)
app.get('/products', (req, res) => {
  res.json([
    { id: 1, name: 'Widget Pro', price: 29.99 },
    { id: 2, name: 'Gadget Plus', price: 49.99 },
    { id: 3, name: 'Doohickey', price: 9.99 },
  ]);
});

// Simule une recherche par ID avec gestion d'erreur
app.get('/products/:id', (req, res) => {
  const id = parseInt(req.params.id);

  if (isNaN(id)) {
    return res.status(400).json({ error: 'ID invalide' });
  }

  if (id > 100) {
    return res.status(404).json({ error: `Produit ${id} introuvable` });
  }

  res.json({ id, name: 'Widget Pro', price: 29.99 });
});

// Simule une création de commande avec latence variable (traitement async)
app.post('/orders', (req, res) => {
  // Latence aléatoire entre 50ms et 1500ms pour simuler une vraie opération
  const delayMs = Math.floor(Math.random() * 1450) + 50;

  setTimeout(() => {
    ordersCreatedTotal.inc();
    res.status(201).json({
      orderId: Date.now(),
      status: 'confirmed',
      processingTimeMs: delayMs,
    });
  }, delayMs);
});

// Simule une erreur serveur aléatoire (10% de chance)
app.get('/risky', (req, res) => {
  if (Math.random() < 0.1) {
    return res.status(500).json({ error: 'Erreur interne aléatoire' });
  }
  res.json({ message: 'Tout va bien !' });
});

// ─── ENDPOINT PROMETHEUS ───────────────────────────────────────────────────
// Prometheus va appeler cet endpoint toutes les 15 secondes
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// ─── DÉMARRAGE ─────────────────────────────────────────────────────────────
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`API démarrée sur http://localhost:${PORT}`);
  console.log(`Métriques disponibles sur http://localhost:${PORT}/metrics`);
});