require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

// Start server inline to avoid port conflicts
const app = express();
app.use(cors());
app.use(express.json());
app.get('/', (req, res) => res.json({ status: 'BloomList API running' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/items', require('./routes/items'));
app.use('/api/backup', require('./routes/backup'));

let TOKEN = null;

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost', port: 5099, path, method,
      headers: {
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
        ...(TOKEN ? { 'Authorization': `Bearer ${TOKEN}` } : {}),
      },
    };
    const req = http.request(options, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(raw) }));
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runTests() {
  console.log('\n✅ Server started. Running tests...\n');

  // Health
  const h = await request('GET', '/');
  console.log('[1] Health:', h.status === 200 ? 'PASS' : 'FAIL', h.body);

  // Signup - normal user
  const s = await request('POST', '/api/auth/signup', {
    name: 'Dave', email: 'full_test_001@test.com', password: 'pass1234',
  });
  console.log('[2] Signup:', s.status === 201 ? 'PASS' : 'FAIL', '| Token:', s.body.token ? 'YES' : 'NO', '| User:', s.body.user?.name, '| Special:', s.body.specialWelcome || false);
  TOKEN = s.body.token;

  // Categories auto-seeded
  const cats = await request('GET', '/api/categories');
  console.log('[3] Auto-seeded categories:', cats.status === 200 ? 'PASS' : 'FAIL', '| Count:', cats.body.length, '| Names:', cats.body.map(c => c.name));

  // Login
  TOKEN = null;
  const l = await request('POST', '/api/auth/login', { email: 'full_test_001@test.com', password: 'pass1234' });
  console.log('[4] Login:', l.status === 200 ? 'PASS' : 'FAIL', '| User:', l.body.user?.name);
  TOKEN = l.body.token;

  // GET /me
  const me = await request('GET', '/api/auth/me');
  console.log('[5] GET /me:', me.status === 200 ? 'PASS' : 'FAIL', '| Name:', me.body.name);

  // Add item
  const catsList = await request('GET', '/api/categories');
  const booksCat = catsList.body.find(c => c.name === 'Books');
  const item = await request('POST', '/api/items', {
    categoryId: booksCat._id, name: 'The Hobbit',
    dynamicData: { rating: 5, review: 'Amazing!', completed: true, author: 'Tolkien' },
  });
  console.log('[6] Add item:', item.status === 201 ? 'PASS' : 'FAIL', '| Name:', item.body.name);

  // Stats
  const stats = await request('GET', '/api/items/stats/overview');
  console.log('[7] Stats:', stats.status === 200 ? 'PASS' : 'FAIL', '| totalItems:', stats.body.totalItems, '| totalCategories:', stats.body.totalCategories);

  // Special user signup
  TOKEN = null;
  const sp = await request('POST', '/api/auth/signup', {
    name: 'Vishwa', email: 'janivishwa05@gmail.com', password: 'vishwa123',
  });
  console.log('[8] Special signup:', sp.status === 201 ? 'PASS' : 'FAIL', '| specialWelcome:', sp.body.specialWelcome, '| msg:', sp.body.welcomeMessage?.slice(0,40) + '...');

  // Backup export
  TOKEN = sp.body.token;
  const exp = await request('GET', '/api/backup/export');
  console.log('[9] Export backup:', exp.status === 200 ? 'PASS' : 'FAIL', '| categories:', exp.body.categories?.length, '| items:', exp.body.items?.length);

  // Unauthorized access
  TOKEN = null;
  const unauth = await request('GET', '/api/categories');
  console.log('[10] Auth guard:', unauth.status === 401 ? 'PASS' : 'FAIL', '| Message:', unauth.body.message);

  console.log('\n🎉 ALL TESTS COMPLETE\n');
  process.exit(0);
}

connectDB().then(() => {
  app.listen(5099, () => runTests());
}).catch(e => { console.error('DB connect failed:', e.message); process.exit(1); });
