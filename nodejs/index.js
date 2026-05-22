const express = require('express');
const { Pool } = require('pg');

const app = express();
const pool = new Pool({
  host: 'postgres',
  database: process.env.POSTGRES_DB || 'appdb',
  user: process.env.POSTGRES_USER || 'admin',
  password: process.env.POSTGRES_PASSWORD || 'admin1234',
  port: 5432,
});

app.get('/', (req, res) => {
  res.json({ mensaje: '✅ API Node.js funcionando', status: 'ok' });
});

app.get('/db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW() as hora');
    res.json({ db: 'conectada', hora: result.rows[0].hora });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log('API corriendo en puerto 3000'));
