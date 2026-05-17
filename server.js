const express = require('express');
const path = require('path');
const cors = require('cors');
const dotenv = require('dotenv');
const { createClient } = require('@supabase/supabase-js');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY in environment');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Admin token for simple server-side protection (set in .env)
const adminToken = process.env.ADMIN_TOKEN || '';

function requireAdmin(req, res, next) {
  const token = req.header('x-admin-token') || req.query.admin_token || '';
  if (!adminToken || token !== adminToken) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

app.get('/api/menu', async (req, res) => {
  const { data, error } = await supabase
    .from('menu')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    console.error('Error fetching menu:', error.message);
    return res.status(500).json({ error: 'Unable to fetch menu' });
  }

  res.json(data);
});

app.post('/api/orders', async (req, res) => {
  const { customer_name, phone, location, notes, total_amount, items } = req.body;

  if (!customer_name || !phone || !location || !total_amount || !Array.isArray(items)) {
    return res.status(400).json({ error: 'Invalid order payload' });
  }

  const { error } = await supabase.from('orders').insert([
    {
      customer_name,
      phone,
      location,
      notes,
      total_amount,
      items,
      status: 'pending'
    }
  ]);

  if (error) {
    console.error('Error saving order:', error.message);
    return res.status(500).json({ error: 'Unable to save order' });
  }

  res.status(201).json({ success: true });
});

// ----- Admin routes -----
// List all orders (admin only)
app.get('/api/admin/orders', requireAdmin, async (req, res) => {
  const { data, error } = await supabase.from('orders').select('*').order('id', { ascending: false });
  if (error) {
    console.error('Error fetching orders:', error.message);
    return res.status(500).json({ error: 'Unable to fetch orders' });
  }
  res.json(data);
});

// Update order status (admin only)
app.post('/api/admin/orders/:id/status', requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Missing status' });

  const { error } = await supabase.from('orders').update({ status }).eq('id', id);
  if (error) {
    console.error('Error updating order status:', error.message);
    return res.status(500).json({ error: 'Unable to update status' });
  }
  res.json({ success: true });
});

// Admin menu management (basic CRUD)
app.get('/api/admin/menu', requireAdmin, async (req, res) => {
  const { data, error } = await supabase.from('menu').select('*').order('id', { ascending: true });
  if (error) return res.status(500).json({ error: 'Unable to fetch menu' });
  res.json(data);
});

app.post('/api/admin/menu', requireAdmin, async (req, res) => {
  const item = req.body;
  if (!item || !item.title) return res.status(400).json({ error: 'Invalid menu item' });
  const { error } = await supabase.from('menu').insert([item]);
  if (error) return res.status(500).json({ error: 'Unable to add menu item' });
  res.status(201).json({ success: true });
});

app.put('/api/admin/menu/:id', requireAdmin, async (req, res) => {
  const id = req.params.id;
  const updates = req.body;
  const { error } = await supabase.from('menu').update(updates).eq('id', id);
  if (error) return res.status(500).json({ error: 'Unable to update menu item' });
  res.json({ success: true });
});

app.delete('/api/admin/menu/:id', requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { error } = await supabase.from('menu').delete().eq('id', id);
  if (error) return res.status(500).json({ error: 'Unable to delete menu item' });
  res.json({ success: true });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
