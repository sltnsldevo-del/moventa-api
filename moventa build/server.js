// server.js — Backend API Moventa Operation (Siap Deploy ke Railway / Render / VPS)
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'moventa_db.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_DB = {
  users: [],
  absensi: [],
  absensiPacker: [],
  lembur: [],
  pack: [],
  security: [],
  fingerprint: [],
  gaji: [],
  manpower: [],
  audit: [],
  updatedAt: new Date().toISOString()
};

function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
      return { ...DEFAULT_DB };
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return { ...DEFAULT_DB, ...JSON.parse(raw) };
  } catch (err) {
    console.error('Gagal membaca DB:', err);
    return { ...DEFAULT_DB };
  }
}

function writeDB(data) {
  data.updatedAt = new Date().toISOString();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function sendJSON(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 20 * 1024 * 1024) {
        reject(new Error('Payload terlalu besar (maks 20MB)'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    return sendJSON(res, 200, { ok: true });
  }

  const url = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && url === '/') {
    const db = readDB();
    return sendJSON(res, 200, {
      ok: true,
      service: 'Moventa Operation API (Railway)',
      updatedAt: db.updatedAt
    });
  }

  if (req.method === 'GET' && url === '/api/db') {
    return sendJSON(res, 200, { ok: true, data: readDB() });
  }

  if (req.method === 'POST' && url === '/api/db') {
    try {
      const body = await parseBody(req);
      const current = readDB();
      const allowedKeys = ['users', 'absensi', 'absensiPacker', 'lembur', 'pack', 'security', 'fingerprint', 'gaji', 'manpower', 'audit'];
      allowedKeys.forEach(k => {
        if (Array.isArray(body[k])) current[k] = body[k];
      });
      writeDB(current);
      return sendJSON(res, 200, { ok: true, updatedAt: current.updatedAt });
    } catch (err) {
      return sendJSON(res, 400, { ok: false, error: err.message });
    }
  }

  const colMatch = url.match(/^\/api\/collection\/([a-zA-Z0-9_]+)$/);
  if (colMatch) {
    const col = colMatch[1];
    const db = readDB();
    if (!(col in DEFAULT_DB)) {
      return sendJSON(res, 404, { ok: false, error: `Koleksi "${col}" tidak ditemukan` });
    }
    if (req.method === 'GET') {
      return sendJSON(res, 200, { ok: true, collection: col, rows: db[col] || [] });
    }
    if (req.method === 'POST' || req.method === 'PUT') {
      try {
        const body = await parseBody(req);
        if (!Array.isArray(body.rows)) {
          return sendJSON(res, 400, { ok: false, error: 'Field "rows" harus berupa array' });
        }
        db[col] = body.rows;
        writeDB(db);
        return sendJSON(res, 200, { ok: true, collection: col, count: db[col].length, updatedAt: db.updatedAt });
      } catch (err) {
        return sendJSON(res, 400, { ok: false, error: err.message });
      }
    }
  }

  return sendJSON(res, 404, { ok: false, error: 'Endpoint tidak ditemukan' });
});

server.listen(PORT, () => {
  console.log(`Moventa API berjalan di http://localhost:${PORT}`);
});