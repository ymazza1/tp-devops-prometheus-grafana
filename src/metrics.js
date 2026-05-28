const client = require('prom-client');

// Registre qui centralise toutes les métriques de l'application
const register = new client.Registry();

// Métriques système Node.js automatiques (heap, GC, event loop...)
client.collectDefaultMetrics({ register });

// ─── COUNTER ───────────────────────────────────────────────────────────────
// Nombre total de requêtes HTTP reçues, ventilées par méthode, route et statut
const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Nombre total de requêtes HTTP',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

// ─── HISTOGRAM ─────────────────────────────────────────────────────────────
// Distribution des durées de requêtes.
// Les buckets définissent les seuils en secondes pour lesquels
// Prometheus comptabilise combien de requêtes sont en dessous de chaque seuil.
const httpRequestDurationSeconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Durée des requêtes HTTP en secondes',
  labelNames: ['method', 'route'],
  buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
  registers: [register],
});

// ─── GAUGE ─────────────────────────────────────────────────────────────────
// Nombre de requêtes en cours de traitement à un instant T
const activeConnections = new client.Gauge({
  name: 'active_connections',
  help: 'Nombre de connexions actives en cours de traitement',
  registers: [register],
});

// ─── COUNTER MÉTIER ────────────────────────────────────────────────────────
// Exemple de métrique fonctionnelle : pas juste technique, mais métier
const ordersCreatedTotal = new client.Counter({
  name: 'orders_created_total',
  help: 'Nombre total de commandes créées avec succès',
  registers: [register],
});

module.exports = {
  register,
  httpRequestsTotal,
  httpRequestDurationSeconds,
  activeConnections,
  ordersCreatedTotal,
};