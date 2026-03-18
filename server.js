const http = require('http');
const fs = require('fs');
const path = require('path');
const https = require('https');
const nodemailer = require('nodemailer');
const { pool, initDb } = require('./db');

const PORT = 3000;

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json'
};

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key, anthropic-version');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  if (req.url.startsWith('/api/anthropic')) {
    const options = {
      hostname: 'api.anthropic.com',
      port: 443,
      path: '/v1/messages',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': req.headers['x-api-key'],
        'anthropic-version': req.headers['anthropic-version'] || '2023-06-01'
      }
    };

    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      const proxyReq = https.request(options, (proxyRes) => {
        let data = '';
        proxyRes.on('data', chunk => data += chunk);
        proxyRes.on('end', () => {
          res.writeHead(proxyRes.statusCode, { 'Content-Type': 'application/json' });
          res.end(data);
        });
      });
      proxyReq.on('error', (e) => {
        res.writeHead(500);
        res.end(JSON.stringify({ error: e.message }));
      });
      proxyReq.write(body);
      proxyReq.end();
    });
    return;
  }

  if (req.url.startsWith('/api/leads')) {
    handleLeads(req, res);
    return;
  }

  if (req.url.startsWith('/api/users')) {
    handleUsers(req, res);
    return;
  }

  if (req.url.startsWith('/api/settings')) {
    handleSettings(req, res);
    return;
  }

  if (req.url.startsWith('/api/dashboard')) {
    handleDashboard(req, res);
    return;
  }

  if (req.url.startsWith('/api/email')) {
    handleEmail(req, res);
    return;
  }

  let filePath = '.' + req.url;
  if (filePath === './' || filePath === './genware-ai-sales.html') {
    filePath = './genware-ai-sales.html';
  }
  
  const ext = path.extname(filePath);
  const contentType = mimeTypes[ext] || 'text/plain';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      res.end('File not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
});

async function handleLeads(req, res) {
  const method = req.method;
  const url = req.url;
  
  if (method === 'GET') {
    try {
      const result = await pool.query('SELECT * FROM leads ORDER BY created_at DESC');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result.rows));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  if (method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const result = await pool.query(
          `INSERT INTO leads (business_name, category, address, city, state, phone, website, website_status, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
          [data.business_name, data.category, data.address, data.city, data.state, data.phone, data.website, data.website_status || 'No Website', data.notes]
        );
        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result.rows[0]));
      } catch (err) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  if (method === 'PUT') {
    const id = url.split('/').pop();
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const result = await pool.query(
          `UPDATE leads SET 
            business_name = COALESCE($1, business_name),
            category = COALESCE($2, category),
            city = COALESCE($3, city),
            phone = COALESCE($4, phone),
            website_status = COALESCE($5, website_status),
            whatsapp_sent = COALESCE($6, whatsapp_sent),
            reply_status = COALESCE($7, reply_status),
            interested = COALESCE($8, interested),
            deal_status = COALESCE($9, deal_status),
            deal_value = COALESCE($10, deal_value),
            notes = COALESCE($11, notes),
            stage = COALESCE($12, stage),
            updated_at = CURRENT_TIMESTAMP
           WHERE id = $13 RETURNING *`,
          [data.business_name, data.category, data.city, data.phone, data.website_status, data.whatsapp_sent, data.reply_status, data.interested, data.deal_status, data.deal_value, data.notes, data.stage, id]
        );
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result.rows[0]));
      } catch (err) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  if (method === 'DELETE') {
    const id = url.split('/').pop();
    try {
      await pool.query('DELETE FROM leads WHERE id = $1', [id]);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }
}

async function handleUsers(req, res) {
  const method = req.method;
  const url = req.url;

  if (method === 'POST' && url.includes('/register')) {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const result = await pool.query(
          'INSERT INTO users (name, email, password, company, phone) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role',
          [data.name, data.email, data.password, data.company, data.phone]
        );
        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result.rows[0]));
      } catch (err) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  if (method === 'POST' && url.includes('/login')) {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const result = await pool.query(
          'SELECT * FROM users WHERE email = $1 AND password = $2',
          [data.email, data.password]
        );
        if (result.rows.length === 0) {
          res.writeHead(401);
          res.end(JSON.stringify({ error: 'Invalid credentials' }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result.rows[0]));
      } catch (err) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  if (method === 'GET') {
    try {
      const result = await pool.query('SELECT id, name, email, company, phone, role, created_at FROM users');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result.rows));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: err.message }));
    }
  }
}

async function handleSettings(req, res) {
  const method = req.method;
  const url = req.url;

  if (method === 'GET') {
    try {
      const userId = new URL(url, `http://localhost`).searchParams.get('user_id');
      let result;
      if (userId) {
        result = await pool.query('SELECT * FROM settings WHERE user_id = $1', [userId]);
      } else {
        result = await pool.query('SELECT * FROM settings LIMIT 1');
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result.rows[0] || {}));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  if (method === 'POST' || method === 'PUT') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const result = await pool.query(
          `INSERT INTO settings (user_id, google_maps_api_key, apify_api_key, whatsapp_phone_number_id, whatsapp_access_token, message_template, follow_up_template, auto_follow_up_enabled, follow_up_delay_hours)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (user_id) DO UPDATE SET
             google_maps_api_key = COALESCE($2, settings.google_maps_api_key),
             apify_api_key = COALESCE($3, settings.apify_api_key),
             whatsapp_phone_number_id = COALESCE($4, settings.whatsapp_phone_number_id),
             whatsapp_access_token = COALESCE($5, settings.whatsapp_access_token),
             message_template = COALESCE($6, settings.message_template),
             follow_up_template = COALESCE($7, settings.follow_up_template),
             auto_follow_up_enabled = COALESCE($8, settings.auto_follow_up_enabled),
             follow_up_delay_hours = COALESCE($9, settings.follow_up_delay_hours),
             updated_at = CURRENT_TIMESTAMP
           RETURNING *`,
          [data.user_id, data.google_maps_api_key, data.apify_api_key, data.whatsapp_phone_number_id, data.whatsapp_access_token, data.message_template, data.follow_up_template, data.auto_follow_up_enabled, data.follow_up_delay_hours]
        );
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result.rows[0]));
      } catch (err) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: err.message }));
      }
    });
  }
}

async function handleDashboard(req, res) {
  if (req.url.includes('/stats')) {
    try {
      const totalResult = await pool.query('SELECT COUNT(*) as total FROM leads');
      const whatsappResult = await pool.query('SELECT COUNT(*) as sent FROM leads WHERE whatsapp_sent = true');
      const closedResult = await pool.query("SELECT COUNT(*) as closed, COALESCE(SUM(deal_value), 0) as revenue FROM leads WHERE deal_status = 'Won'");
      const pipelineResult = await pool.query("SELECT COUNT(*) as pipeline FROM leads WHERE deal_status = 'Open' AND interested = 'Yes'");

      const stats = {
        totalLeads: parseInt(totalResult.rows[0].total),
        whatsappSent: parseInt(whatsappResult.rows[0].sent),
        closedDeals: parseInt(closedResult.rows[0].closed),
        revenue: parseFloat(closedResult.rows[0].revenue),
        inPipeline: parseInt(pipelineResult.rows[0].pipeline)
      };

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(stats));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }
}

async function handleEmail(req, res) {
  if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const { to, subject, body: emailBody, smtpHost, smtpPort, smtpUser, smtpPass } = data;
        
        if (!smtpHost || !smtpUser || !smtpPass) {
          res.writeHead(400);
          res.end(JSON.stringify({ success: false, error: 'SMTP not configured' }));
          return;
        }

        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: parseInt(smtpPort) || 587,
          secure: smtpPort === '465',
          auth: {
            user: smtpUser,
            pass: smtpPass
          }
        });

        await transporter.sendMail({
          from: smtpUser,
          to: to,
          subject: subject,
          text: emailBody
        });

        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'Email sent' }));
      } catch (err) {
        console.error('Email error:', err.message);
        res.writeHead(500);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
  }
}

initDb().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Open http://localhost:${PORT}/genware-ai-sales.html in your browser`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT} (DB not connected)`);
  });
});
