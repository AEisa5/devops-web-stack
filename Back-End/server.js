const express = require('express');
const { Pool } = require('pg');
const client = require('prom-client');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '10kb' }));

// ==========================================
// 1. إعداد مقاييس المراقبة (Prometheus Metrics)
// ==========================================
const register = new client.Registry();
// جمع مقاييس Node.js الافتراضية (CPU, Memory, Event Loop Lag)
client.collectDefaultMetrics({ register });

// مقياس عدد الطلبات وحالات الاستجابة (لحساب عدد الطلبات ونسبة الأخطاء 4xx/5xx)
const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

// مقياس زمن استجابة الـ API (لحساب أداء الـ API بالمللي ثانية/ثانية)
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
  registers: [register],
});

// مقياس زمن استعلامات قاعدة البيانات (لحساب أداء الداتابيز من جهة التطبيق)
const dbQueryDuration = new client.Histogram({
  name: 'db_query_duration_seconds',
  help: 'Duration of PostgreSQL queries in seconds',
  labelNames: ['operation'],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.5],
  registers: [register],
});

// Middleware لقياس كل طلب يدخل للـ API تلقائياً
app.use((req, res, next) => {
  if (req.path === '/metrics') return next();
  const end = httpRequestDuration.startTimer();
  res.on('finish', () => {
    const route = req.route ? req.route.path : req.path;
    const labels = {
      method: req.method,
      route: route,
      status_code: res.statusCode,
    };
    httpRequestsTotal.inc(labels);
    end(labels);
  });
  next();
});

// ==========================================
// 2. الاتصال بقاعدة البيانات PostgreSQL
// ==========================================
const pool = new Pool({
  host: process.env.DB_HOST || 'db',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'webstack',
  max: 5,
  connectionTimeoutMillis: 5000,
});

async function initDb() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        completed BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("Database table 'tasks' is ready.");
  } catch (err) {
    console.error('Error creating database table:', err);
  }
}

// ==========================================
// 3. مسارات الفحص والمراقبة (Health & Metrics)
// ==========================================
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'backend', instance: process.env.HOSTNAME });
});

app.get('/ready', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ready' });
  } catch (error) {
    console.error('Readiness check failed:', error.message);
    res.status(503).json({ status: 'not_ready' });
  }
});

// مسار قراءة Prometheus للبيانات
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// ==========================================
// 4. مسارات التطبيق الأساسية (/api/tasks)
// ==========================================
app.get('/api/tasks', async (req, res) => {
  const endDbTimer = dbQueryDuration.startTimer({ operation: 'SELECT' });
  try {
    const result = await pool.query(
      'SELECT id, title, completed, created_at FROM tasks ORDER BY id DESC'
    );
    endDbTimer();
    res.json(result.rows);
  } catch (error) {
    endDbTimer();
    console.error('Failed to fetch tasks:', error.message);
    res.status(500).json({ error: 'Unable to fetch tasks' });
  }
});

app.post('/api/tasks', async (req, res) => {
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  if (!title || title.length > 200) {
    return res.status(400).json({
      error: 'Title must contain between 1 and 200 characters',
    });
  }

  const endDbTimer = dbQueryDuration.startTimer({ operation: 'INSERT' });
  try {
    const result = await pool.query(
      'INSERT INTO tasks (title) VALUES ($1) RETURNING id, title, completed, created_at',
      [title]
    );
    endDbTimer();
    res.status(201).json(result.rows[0]);
  } catch (error) {
    endDbTimer();
    console.error('Failed to create task:', error.message);
    res.status(500).json({ error: 'Unable to create task' });
  }
});

// ==========================================
// 5. التشغيل والإغلاق الآمن (Graceful Shutdown)
// ==========================================
let server;
initDb().then(() => {
  server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Backend API listening on port ${PORT}`);
  });
});

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received; shutting down`);
  const forceExit = setTimeout(() => {
    console.error('Graceful shutdown timed out');
    process.exit(1);
  }, 10000);
  forceExit.unref();

  if (server) {
    server.close(async () => {
      try {
        await pool.end();
        clearTimeout(forceExit);
        process.exit(0);
      } catch (error) {
        console.error('Error closing database pool:', error.message);
        process.exit(1);
      }
    });
  } else {
    process.exit(0);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));