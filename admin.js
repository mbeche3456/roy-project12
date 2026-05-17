const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const adminTokenInput = document.getElementById('adminToken');
const ordersRoot = document.getElementById('ordersRoot');
const adminStatus = document.getElementById('adminStatus');

let adminToken = '';
let isLoggedIn = false;
let editingMenuId = null;

const API_BASE = window.API_BASE_URL || '';

function apiFetch(path, options){
  return fetch(`${API_BASE}${path}`, options);
}

function showToast(message){
  const toast = document.getElementById('toast');
  if(!toast) return alert(message);
  toast.textContent = message; toast.classList.add('show');
  clearTimeout(showToast.t); showToast.t = setTimeout(()=>toast.classList.remove('show'),2500);
}

async function fetchOrders(){
  try{
    const res = await apiFetch('/api/admin/orders', { headers: { 'x-admin-token': adminToken } });
    if(res.status === 401) return ordersRoot.innerHTML = '<p>Unauthorized — invalid token</p>';
    const data = await res.json();
    renderOrders(data);
  }catch(e){
    ordersRoot.innerHTML = '<p>Error loading orders</p>';
    console.error(e);
  }
}

async function fetchMenu(){
  try{
    const res = await apiFetch('/api/admin/menu', { headers: { 'x-admin-token': adminToken } });
    if(res.status === 401) return document.getElementById('menuRoot').innerHTML = '<p>Unauthorized — invalid token</p>';
    const data = await res.json();
    renderMenu(data);
  }catch(e){
    document.getElementById('menuRoot').innerHTML = '<p>Error loading menu</p>';
    console.error(e);
  }
}

function setAdminLoggedIn(state){
  isLoggedIn = state;
  document.querySelectorAll('.admin-protected').forEach(el=>{
    el.classList.toggle('hidden', !state);
  });
  adminStatus.textContent = state ? 'Logged in as Admin' : 'Not logged in';
  logoutBtn.style.display = state ? 'inline-flex' : 'none';
  loginBtn.disabled = state;
  adminTokenInput.disabled = state;
}

async function adminLogin(){
  adminToken = adminTokenInput.value.trim();
  if(!adminToken) return showToast('Enter admin token');
  try{
    const res = await apiFetch('/api/admin/orders', { headers: { 'x-admin-token': adminToken } });
    if(res.status === 401){
      showToast('Invalid admin token');
      setAdminLoggedIn(false);
      return;
    }
    if(!res.ok){
      showToast('Unable to validate admin token');
      return;
    }
    const data = await res.json();
    setAdminLoggedIn(true);
    localStorage.setItem('adminToken', adminToken);
    renderOrders(data);
    fetchMenu();
  }catch(e){
    console.error(e);
    showToast('Login failed');
  }
}

function adminLogout(){
  adminToken = '';
  localStorage.removeItem('adminToken');
  setAdminLoggedIn(false);
  ordersRoot.innerHTML = 'Please login to view orders.';
  document.getElementById('menuRoot').innerHTML = 'Please login to manage menu items.';
  resetMenuForm();
}

function renderMenu(items){
  const root = document.getElementById('menuRoot');
  if(!items || items.length===0) root.innerHTML = '<p>No menu items</p>';
  const table = document.createElement('table');
  table.innerHTML = `<thead><tr><th>ID</th><th>Title</th><th>Category</th><th>Price</th><th>Tag</th><th>Actions</th></tr></thead><tbody></tbody>`;
  const tbody = table.querySelector('tbody');
  (items||[]).forEach(i=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${i.id}</td><td>${i.title}</td><td>${i.category||''}</td><td>${i.price}</td><td>${i.tag||''}</td><td><button data-id="${i.id}" class="btn btn-primary edit-menu">Edit</button> <button data-id="${i.id}" class="btn btn-secondary delete-menu">Delete</button></td>`;
    tbody.appendChild(tr);
  });
  root.innerHTML = '';
  root.appendChild(table);

  // bind buttons
  document.querySelectorAll('.edit-menu').forEach(btn=>btn.addEventListener('click', async e=>{
    const id = btn.getAttribute('data-id');
    await loadMenuItemIntoForm(id);
  }));
  document.querySelectorAll('.delete-menu').forEach(btn=>btn.addEventListener('click', async e=>{
    const id = btn.getAttribute('data-id');
    try{
      const ok = await showAdminConfirm('Delete this menu item?');
      if(!ok) return;
      const res = await apiFetch(`/api/admin/menu/${id}`, { method: 'DELETE', headers: { 'x-admin-token': adminToken } });
      if(res.ok){ showToast('Deleted'); fetchMenu(); }
      else showToast('Delete failed');
    }catch(err){ console.error(err); showToast('Request error'); }
  }));
}

async function loadMenuItemIntoForm(id){
  try{
    const res = await apiFetch('/api/admin/menu', { headers: { 'x-admin-token': adminToken } });
    if(!res.ok) return showToast('Unable to load');
    const items = await res.json();
    const item = items.find(x=>String(x.id)===String(id));
    if(!item) return showToast('Item not found');
    document.getElementById('menuTitle').value = item.title || '';
    document.getElementById('menuCategory').value = item.category || '';
    document.getElementById('menuPrice').value = item.price || '';
    document.getElementById('menuTag').value = item.tag || '';
    document.getElementById('menuDescription').value = item.description || '';
    editingMenuId = item.id;
    document.getElementById('menuFormTitle').textContent = 'Edit Menu Item';
    document.getElementById('menuSaveBtn').textContent = 'Update Item';
  }catch(e){ console.error(e); showToast('Error loading item'); }
}

async function saveMenuItem(){
  const title = document.getElementById('menuTitle').value.trim();
  const category = document.getElementById('menuCategory').value.trim();
  const priceVal = document.getElementById('menuPrice').value;
  const price = Number(priceVal) || 0;
  const tag = document.getElementById('menuTag').value.trim();
  const description = document.getElementById('menuDescription').value.trim();
  const errorEl = document.getElementById('menuFormError');
  errorEl.style.display = 'none';

  // Basic validation
  if (!title) { errorEl.textContent = 'Title is required.'; errorEl.style.display = 'block'; return; }
  if (!priceVal || isNaN(Number(priceVal)) || Number(priceVal) <= 0) { errorEl.textContent = 'Price must be a number greater than 0.'; errorEl.style.display = 'block'; return; }

  const payload = { title, category, price, tag, description };
  try{
    const confirmMsg = editingMenuId ? 'Update this menu item?' : 'Add this menu item?';
    const ok = await showAdminConfirm(confirmMsg);
    if(!ok) return;

    if(editingMenuId){
      const res = await apiFetch(`/api/admin/menu/${editingMenuId}`, { method: 'PUT', headers: { 'Content-Type':'application/json','x-admin-token': adminToken }, body: JSON.stringify(payload) });
      if(res.ok){ showToast('Updated'); resetMenuForm(); fetchMenu(); }
      else showToast('Update failed');
    } else {
      const res = await apiFetch('/api/admin/menu', { method: 'POST', headers: { 'Content-Type':'application/json','x-admin-token': adminToken }, body: JSON.stringify(payload) });
      if(res.ok){ showToast('Added'); resetMenuForm(); fetchMenu(); }
      else showToast('Add failed');
    }
  }catch(err){ console.error(err); showToast('Request error'); }
}

function resetMenuForm(){
  editingMenuId = null;
  document.getElementById('menuTitle').value = '';
  document.getElementById('menuCategory').value = '';
  document.getElementById('menuPrice').value = '';
  document.getElementById('menuTag').value = '';
  document.getElementById('menuDescription').value = '';
  document.getElementById('menuFormTitle').textContent = 'Add Menu Item';
  document.getElementById('menuSaveBtn').textContent = 'Add Item';
}

function renderOrders(orders){
  if(!orders || orders.length===0) return ordersRoot.innerHTML = '<p>No orders yet</p>';
  const table = document.createElement('table');
  table.innerHTML = `
    <thead><tr><th>ID</th><th>Customer</th><th>Phone</th><th>Items</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody></tbody>
  `;
  const tbody = table.querySelector('tbody');
  orders.forEach(o=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${o.id}</td>
      <td>${o.customer_name || ''}</td>
      <td>${o.phone || ''}</td>
      <td>${(o.items || []).map(i=>`${i.quantity}×${i.title}`).join(', ')}</td>
      <td>KES ${o.total_amount}</td>
      <td>
        <select data-id="${o.id}" class="status-select">
          <option ${o.status==='pending'?'selected':''} value="pending">pending</option>
          <option ${o.status==='confirmed'?'selected':''} value="confirmed">confirmed</option>
          <option ${o.status==='preparing'?'selected':''} value="preparing">preparing</option>
          <option ${o.status==='delivered'?'selected':''} value="delivered">delivered</option>
          <option ${o.status==='cancelled'?'selected':''} value="cancelled">cancelled</option>
        </select>
      </td>
      <td><button data-id="${o.id}" class="btn btn-primary update-btn">Update</button></td>
    `;
    tbody.appendChild(tr);
  });
  ordersRoot.innerHTML = '';
  ordersRoot.appendChild(table);

  document.querySelectorAll('.update-btn').forEach(btn=>{
    btn.addEventListener('click', async e=>{
      const id = btn.getAttribute('data-id');
      const sel = document.querySelector(`select[data-id="${id}"]`);
      const status = sel.value;
      try{
        const ok = await showAdminConfirm(`Change order #${id} status to \"${status}\"?`);
        if(!ok) return;
        const res = await apiFetch(`/api/admin/orders/${id}/status`, {
          method: 'POST',
          headers: {'Content-Type':'application/json', 'x-admin-token': adminToken},
          body: JSON.stringify({ status })
        });
        if(res.ok){ showToast('Status updated'); fetchOrders(); }
        else showToast('Failed to update');
      }catch(err){ console.error(err); showToast('Request error'); }
    });
  });
}

loginBtn.addEventListener('click', ()=>{
  adminLogin();
});
logoutBtn.addEventListener('click', ()=>{
  adminLogout();
});

document.getElementById('menuSaveBtn').addEventListener('click', ()=> saveMenuItem());
document.getElementById('menuCancelBtn').addEventListener('click', ()=> resetMenuForm());

window.addEventListener('DOMContentLoaded', ()=>{
  const savedToken = localStorage.getItem('adminToken');
  if(savedToken){
    adminTokenInput.value = savedToken;
    adminLogin();
  } else {
    setAdminLoggedIn(false);
  }
});

// --- Confirmation modal helper ---
function showAdminConfirm(message){
  return new Promise(resolve => {
    const modal = document.getElementById('adminConfirmModal');
    const overlay = document.getElementById('adminModalOverlay');
    const msg = document.getElementById('adminConfirmMessage');
    const okBtn = document.getElementById('adminConfirmOk');
    const cancelBtn = document.getElementById('adminConfirmCancel');
    const closeBtn = document.getElementById('adminConfirmClose');

    msg.textContent = message;
    modal.classList.add('active');
    overlay.classList.add('active');

    function cleanup(result){
      modal.classList.remove('active');
      overlay.classList.remove('active');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      closeBtn.removeEventListener('click', onCancel);
      resolve(result);
    }

    function onOk(){ cleanup(true); }
    function onCancel(){ cleanup(false); }

    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
    closeBtn.addEventListener('click', onCancel);
  });
}

