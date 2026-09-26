// ================================================================
// LENOVE PC CENTER - ADMIN DASHBOARD (API-BASED)
// ================================================================
// ================================================================
// LENOVE PC CENTER - ADMIN DASHBOARD (API-BASED)
// ================================================================
const API_URL =
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1'
    ? window.location.origin + '/api'
    : 'https://real-lenove-pc-center.onrender.com/api';

// ============================================
// AUTH STATE
// ============================================
let adminToken = '';

let currentAdmin = null;
try {
  const stored = localStorage.getItem('adminData');
  if (stored && stored !== 'undefined' && stored !== 'null') {
    currentAdmin = JSON.parse(stored);
  }
} catch (e) { currentAdmin = null; }

// ============================================
// GLOBAL STATE
// ============================================
let allInvestors = [];
let allProducts = [];
let currentViewedInvestor = null;

// ============================================
// DOM REFS
// ============================================
const loginPage = document.getElementById('loginPage');
const dashboardPage = document.getElementById('dashboardPage');
const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const loginError = document.getElementById('loginError');
const logoutBtn = document.getElementById('logoutBtn');
const logoutBtnMobile = document.getElementById('logoutBtnMobile');
const currentTime = document.getElementById('currentTime');

// ================================================================
// API HELPER — uses x-admin-token header
// ================================================================
async function api(endpoint, options = {}) {
  const tokenPreview = adminToken ? adminToken.substring(0, 30) + '...' : '(EMPTY)';
  console.log('🔵 API:', endpoint, '| Token:', tokenPreview);

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-admin-token': adminToken,
      ...(options.headers || {})
    }
  });

  console.log('🟢 Response:', endpoint, res.status);

  if (res.status === 401 || res.status === 403) {
    const errorBody = await res.text();
    console.error('❌ AUTH FAILED on', endpoint);
    console.error('   Status:', res.status);
    console.error('   Body:', errorBody);
    console.error('   Token sent:', adminToken ? adminToken.substring(0, 50) : '(EMPTY)');
    // handleLogout(); // temporarily disabled for debug
    throw new Error('Auth failed');
  }

  return res.json();
}

// ================================================================
// LOGIN
// ================================================================
if (loginForm) {
  loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();

    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();
    loginError.textContent = '';

    if (!username || !password) {
      loginError.textContent = '⚠️ Please enter username and password';
      return;
    }

    const submitBtn = loginForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Logging in...';
    submitBtn.disabled = true;

    try {
      const res = await fetch(`${API_URL}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: username, password: password })
      });

      const data = await res.json();

      if (data.success) {
        adminToken = data.data.token;
        currentAdmin = { phone: username };
        localStorage.setItem('admin_token', adminToken);
        localStorage.setItem('adminData', JSON.stringify(currentAdmin));

        if (loginPage) loginPage.classList.add('hidden');
        if (dashboardPage) dashboardPage.classList.add('show');

        usernameInput.value = '';
        passwordInput.value = '';

        loadAllData();
        updateTime();
        setInterval(updateTime, 1000);

        showToast('✅ Welcome ' + username + '!', 'success');
      } else {
        loginError.textContent = '❌ ' + (data.message || 'Invalid credentials');
        passwordInput.value = '';
        passwordInput.focus();
      }
    } catch (err) {
      loginError.textContent = '❌ Connection error. Please try again.';
    } finally {
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
    }
  });
}

// ================================================================
// LOGOUT
// ================================================================
function handleLogout() {
  adminToken = '';
  currentAdmin = null;
  localStorage.removeItem('admin_token');
  localStorage.removeItem('adminData');

  if (loginPage) loginPage.classList.remove('hidden');
  if (dashboardPage) dashboardPage.classList.remove('show');
  if (usernameInput) usernameInput.value = '';
  if (passwordInput) passwordInput.value = '';
  if (loginError) loginError.textContent = '';

  showToast('🚪 Logged out successfully', 'info');
}

if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);
if (logoutBtnMobile) logoutBtnMobile.addEventListener('click', handleLogout);

// ================================================================
// UPDATE TIME
// ================================================================
function updateTime() {
  if (currentTime) currentTime.textContent = new Date().toLocaleString();
}

// ================================================================
// TOAST
// ================================================================
function showToast(message, type = 'info') {
  let toast = document.getElementById('adminToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'adminToast';
    document.body.appendChild(toast);
  }
  const colors = { success: '#2ed573', error: '#ff4757', warning: '#f7b731', info: '#00d2ff' };
  toast.style.borderLeft = '4px solid ' + (colors[type] || colors.info);
  toast.textContent = message;
  toast.style.display = 'block';
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => { toast.style.display = 'none'; }, 3000);
}

// ================================================================
// LOAD ALL DATA
// ================================================================
function loadAllData() {
  loadDashboard();
  loadInvestors();
  loadRecharges();
  loadWithdrawals();
  loadTransactions();
  loadProducts();
   loadGiftHistory();  
  loadGiftProductsSelect();
}

// DASHBOARD — REAL API
// ================================================================
async function loadDashboard() {
  try {
    const data = await api('/admin/dashboard');
    if (!data.success) return;

    const d = data.data;
    document.getElementById('totalUsers').textContent = d.users.total || 0;
    document.getElementById('totalRevenue').textContent = 'ETB ' + (d.totals.recharged || 0).toFixed(2);
    document.getElementById('totalExpense').textContent = 'ETB ' + (d.totals.withdrawn || 0).toFixed(2);
    document.getElementById('remainder').textContent = 'ETB ' + ((d.totals.recharged || 0) - (d.totals.withdrawn || 0)).toFixed(2);
    document.getElementById('pendingRecharges').textContent = d.pending.recharges || 0;
    document.getElementById('pendingWithdrawals').textContent = d.pending.withdrawals || 0;

    loadRecentActivity();
  } catch (error) {
    console.error('Error loading dashboard:', error);
  }
}

async function loadRecentActivity() {
  const container = document.getElementById('recentActivity');
  if (!container) return;

  try {
    const data = await api('/admin/users?limit=10');
    if (!data.success || !data.data.users.length) {
      container.innerHTML = '<div class="activity-item">No recent activity</div>';
      return;
    }

    let html = '';
    data.data.users.slice(0, 10).forEach(u => {
      html += '<div class="activity-item">';
      html += '<span>👤 New investor: <strong style="color:#00d2ff;">+251 ' + u.phone + '</strong></span>';
      html += '<span class="time">' + new Date(u.createdAt).toLocaleString() + '</span>';
      html += '</div>';
    });
    container.innerHTML = html;
  } catch (e) {
    container.innerHTML = '<div class="activity-item">Error loading activity</div>';
  }
}

// ================================================================
// INVESTORS — REAL API
// ================================================================
async function loadInvestors() {
  const container = document.getElementById('investorList');
  if (!container) return;
  container.innerHTML = '<div style="text-align:center; padding:20px; color:#888;">Loading...</div>';

  try {
    const data = await api('/admin/users?limit=200');
    if (!data.success) {
      container.innerHTML = '<div style="text-align:center; padding:20px; color:#ff4757;">Failed to load</div>';
      return;
    }

    allInvestors = data.data.users;

    if (allInvestors.length === 0) {
      container.innerHTML = '<div class="investor-detail-card"><div style="text-align:center; padding:20px; color:#888;">No investors yet</div></div>';
      return;
    }

    const searchTerm = (document.getElementById('investorSearchInput')?.value || '').trim().toLowerCase();
    let filtered = allInvestors;
    if (searchTerm) {
      filtered = allInvestors.filter(u => u.phone.toLowerCase().includes(searchTerm));
    }

    let html = '<div style="padding:8px 12px; margin-bottom:12px; background:#1c2b42; border-radius:6px;">';
    html += '<span style="color:#888; font-size:13px;">👥 Found <strong style="color:#00d2ff;">' + filtered.length + '</strong> investor(s)</span>';
    html += '</div>';

    filtered.forEach(u => {
      const isBlocked = u.isBlocked;
      const statusDisplay = isBlocked
        ? '<span style="background:#ff4757; color:#fff; padding:4px 12px; border-radius:12px; font-size:12px;">🚫 Blocked</span>'
        : '<span style="background:' + (u.isActive ? '#2ed573' : '#888') + '; color:#000; padding:4px 12px; border-radius:12px; font-size:12px;">' + (u.isActive ? '✅ Active' : '⏸ Inactive') + '</span>';

      const actionBtn = isBlocked
        ? '<button onclick="toggleBlock(\'' + u._id + '\')" style="padding:4px 10px; border:none; border-radius:4px; background:#2ed573; color:#000; cursor:pointer; font-size:11px; font-weight:bold;">🔓 Unblock</button>'
        : '<button onclick="toggleBlock(\'' + u._id + '\')" style="padding:4px 10px; border:none; border-radius:4px; background:#ff4757; color:#fff; cursor:pointer; font-size:11px; font-weight:bold;">🚫 Block</button>';

        const deleteBtn = '<button onclick="deleteUser(\'' + u._id + '\', \'' + u.phone + '\')" style="padding:4px 10px; border:none; border-radius:4px; background:#8b0000; color:#fff; cursor:pointer; font-size:11px; font-weight:bold; margin-left:4px;">🗑️</button>';

      html += '<div class="investor-detail-card">';
      html += '<div class="investor-header">';
      html += '<span style="cursor:pointer; color:#00d2ff; text-decoration:underline; font-size:18px; font-weight:bold;" onclick="viewInvestorDetail(\'' + u._id + '\')">📱 +251 ' + u.phone + '</span>';
      html += '<div style="display:flex; gap:6px;">' + statusDisplay + actionBtn + deleteBtn + '</div>';      html += '</div>';
      html += '<div class="investor-info-grid">';
      html += '<div class="investor-info-item"><label>💰 Balance</label><value>ETB ' + (u.balance || 0).toFixed(2) + '</value></div>';
      html += '<div class="investor-info-item"><label>📈 Invested</label><value>ETB ' + (u.totalInvested || 0).toFixed(2) + '</value></div>';
      html += '<div class="investor-info-item"><label>📅 Joined</label><value>' + new Date(u.createdAt).toLocaleDateString() + '</value></div>';
      html += '</div></div>';
    });

    container.innerHTML = html;
  } catch (error) {
    console.error('Error loading investors:', error);
    container.innerHTML = '<div style="text-align:center; padding:20px; color:#ff4757;">Error: ' + error.message + '</div>';
  }
}

async function loadGiftHistory() {
  const tbody = document.getElementById('giftHistoryTableBody');
  const countBadge = document.getElementById('giftCount');
  if (!tbody) {
    console.warn('giftHistoryTableBody not found');
    return;
  }

  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px;color:#888;">Loading...</td></tr>';

  try {
    const data = await api('/admin/gift-history?limit=200');
    console.log('Gift history response:', data);

    if (!data.success) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Failed to load</td></tr>';
      return;
    }

    const gifts = data.data.gifts || [];
    if (countBadge) countBadge.textContent = data.data.total || gifts.length;

    if (gifts.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-state"><span class="icon">📭</span>No gifts given yet</td></tr>';
      return;
    }

    tbody.innerHTML = gifts.map(g => {
      const typeEmoji = g.giftType === 'cash' ? '💰' : '🎁';
      const displayValue = g.giftType === 'cash' ? 'ETB ' + g.amount : (g.productName || '-');

      return '<tr>' +
        '<td><strong>+251 ' + g.phone + '</strong></td>' +
        '<td>' + typeEmoji + ' ' + g.giftType + '</td>' +
        '<td style="color:' + (g.giftType === 'cash' ? '#2ed573' : '#f7b731') + ';font-weight:bold;">' + displayValue + '</td>' +
        '<td style="font-size:11px;">' + (g.reason || g.description || '-') + '</td>' +
        '<td style="font-size:11px;">' + new Date(g.createdAt).toLocaleString() + '</td>' +
        '<td><button class="admin-btn-reject" style="padding:4px 10px;font-size:11px;" onclick="alert(\'Not supported yet\')">🗑️</button></td>' +
        '</tr>';
    }).join('');
  } catch (err) {
    console.error('loadGiftHistory error:', err);
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Error: ' + err.message + '</td></tr>';
  }
}

function searchInvestors() {
  loadInvestors();
}

async function toggleBlock(userId) {
  if (!confirm('Toggle block for this user?')) return;
  const data = await api('/admin/users/' + userId + '/block', { method: 'PUT' });
  showToast(data.message, data.success ? 'success' : 'error');
  if (data.success) loadInvestors();
}

async function viewInvestorDetail(userId) {
  try {
    const data = await api('/admin/users/' + userId + '/detail');
    if (!data.success) return alert(data.message);

    const u = data.data.user;

    document.querySelectorAll('.page-content').forEach(p => p.classList.remove('active'));
    const detailPage = document.getElementById('page-investor-detail');
    if (detailPage) detailPage.classList.add('active');

    document.getElementById('pageTitle').textContent = '👤 Investor: +251 ' + u.phone;
    if (document.getElementById('investorDetailTitle')) {
      document.getElementById('investorDetailTitle').textContent = '👤 Investor: +251 ' + u.phone;
    }
    document.getElementById('detailPhone').textContent = '+251 ' + u.phone;
    document.getElementById('detailBalance').textContent = 'ETB ' + u.balance.toFixed(2);
    document.getElementById('detailStatus').textContent = u.isBlocked ? '🚫 Blocked' : (u.isActive ? '✅ Active' : '⏸ Inactive');
    document.getElementById('detailProducts').textContent = (data.data.products || []).length;
    document.getElementById('detailRegistered').textContent = new Date(u.createdAt).toLocaleString();
    document.getElementById('detailReferralCode').textContent = u.referralCode || 'N/A';
    document.getElementById('detailTotalTeam').textContent = (data.data.team || []).length;

    // Team
    const teamBody = document.getElementById('detailTeamBody');
    const team = data.data.team || [];
    teamBody.innerHTML = team.length === 0
      ? '<tr><td colspan="7" style="text-align:center; padding:20px; color:#888;">No team</td></tr>'
      : team.map(t => '<tr><td>+251 ' + t.phone + '</td><td>-</td><td>ETB ' + (t.invested || 0).toFixed(2) + '</td><td>-</td><td>' + (t.isActive ? '✅' : '⏸') + '</td><td>' + new Date(t.createdAt).toLocaleDateString() + '</td><td><button onclick="viewInvestorDetail(\'' + t._id + '\')" style="padding:3px 8px; background:#00d2ff; color:#000; border:none; border-radius:3px; font-size:10px;">View</button></td></tr>').join('');

    // Products
    const prodBody = document.getElementById('detailProductsBody');
    const products = data.data.products || [];
    prodBody.innerHTML = products.length === 0
      ? '<tr><td colspan="6" style="text-align:center; padding:20px; color:#888;">No products</td></tr>'
      : products.map(p => '<tr><td>' + p.productName + '</td><td>ETB ' + p.price + '</td><td>ETB ' + p.dailyIncome + '</td><td>ETB ' + p.totalIncome + '</td><td>' + (p.isGift ? '🎁 Gift' : '🛍️') + '</td><td>' + new Date(p.purchaseDate).toLocaleDateString() + '</td></tr>').join('');

    // Transactions
    const txnBody = document.getElementById('detailTxnBody');
    const txns = data.data.transactions || [];
    txnBody.innerHTML = txns.length === 0
      ? '<tr><td colspan="5" style="text-align:center; padding:20px; color:#888;">No transactions</td></tr>'
      : txns.slice(0, 50).map(t => {
          const sign = t.amount > 0 ? '+' : '';
          const color = t.amount > 0 ? '#2ed573' : '#ff4757';
          return '<tr><td>' + t.type + '</td><td style="color:' + color + ';">' + sign + 'ETB ' + Math.abs(t.amount).toFixed(2) + '</td><td>' + t.status + '</td><td style="font-size:11px; color:#888;">' + (t.description || '') + '</td><td>' + new Date(t.createdAt).toLocaleDateString() + '</td></tr>';
        }).join('');
  } catch (error) {
    console.error(error);
    alert('Error: ' + error.message);
  }
}

// ================================================================
// RECHARGES — REAL API
// ================================================================
async function loadRecharges() {
  const tbody = document.getElementById('rechargesTableBody');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:20px; color:#888;">Loading...</td></tr>';

  try {
    const data = await api('/admin/recharges/pending');
    if (!data.success || !data.data.length) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:30px; color:#888;">No pending recharges</td></tr>';
      return;
    }

    tbody.innerHTML = data.data.map(r => {
      const phone = r.phone || (r.user && r.user.phone) || '-';
      return '<tr>' +
        '<td><strong>' + phone + '</strong></td>' +
        '<td>ETB ' + r.amount + '</td>' +
        '<td>' + r.paymentId + '</td>' +
        '<td>' + r.ftNumber + '</td>' +
        '<td><button onclick="viewReceipt(\'' + r._id + '\')" style="padding:4px 12px; border:none; border-radius:4px; background:#00d2ff; color:#000; cursor:pointer; font-size:11px;">📷 View</button></td>' +
        '<td><span style="background:#f7b731; color:#000; padding:3px 12px; border-radius:12px; font-size:11px;">⏳ Pending</span></td>' +
        '<td>' + new Date(r.createdAt).toLocaleString() + '</td>' +
        '<td><button onclick="approveRecharge(\'' + r._id + '\')" style="padding:4px 12px; border:none; border-radius:4px; background:#2ed573; color:#000; cursor:pointer; font-size:11px; font-weight:bold; margin-right:4px;">✅</button>' +
        '<button onclick="rejectRecharge(\'' + r._id + '\')" style="padding:4px 12px; border:none; border-radius:4px; background:#ff4757; color:#fff; cursor:pointer; font-size:11px; font-weight:bold;">❌</button></td>' +
        '</tr>';
    }).join('');
  } catch (e) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:20px; color:#ff4757;">Error: ' + e.message + '</td></tr>';
  }
}

async function viewReceipt(rechargeId) {
  try {
    const data = await api('/admin/recharges/' + rechargeId);
    if (!data.success) {
      showToast('Receipt not found', 'error');
      return;
    }

    const r = data.data;
    const modal = document.getElementById('receiptModal');
    const content = document.getElementById('receiptContent');
    if (!modal || !content) return;

    // Build receipt image URL
    const receiptSrc = r.receiptUrl 
      ? (r.receiptUrl.startsWith('http') ? r.receiptUrl : window.location.origin + r.receiptUrl)
      : '';

    content.innerHTML = `
      <div style="padding:8px 0;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;font-size:13px;">
          <div style="background:#0b121e;padding:8px 12px;border-radius:6px;">
            <span style="color:#888;font-size:11px;display:block;">User</span>
            <strong style="color:#00d2ff;">+251 ${r.phone || '-'}</strong>
          </div>
          <div style="background:#0b121e;padding:8px 12px;border-radius:6px;">
            <span style="color:#888;font-size:11px;display:block;">Amount</span>
            <strong style="color:#2ed573;">ETB ${r.amount}</strong>
          </div>
          <div style="background:#0b121e;padding:8px 12px;border-radius:6px;">
            <span style="color:#888;font-size:11px;display:block;">FT Number</span>
            <strong style="color:#f7b731;">${r.ftNumber || '-'}</strong>
          </div>
          <div style="background:#0b121e;padding:8px 12px;border-radius:6px;">
            <span style="color:#888;font-size:11px;display:block;">Payment ID</span>
            <strong>${r.paymentId || '-'}</strong>
          </div>
          <div style="background:#0b121e;padding:8px 12px;border-radius:6px;grid-column:span 2;">
            <span style="color:#888;font-size:11px;display:block;">Submitted</span>
            <strong>${new Date(r.createdAt).toLocaleString()}</strong>
          </div>
        </div>
        
        <div style="background:#0b121e;padding:12px;border-radius:6px;text-align:center;">
          <div style="color:#888;font-size:11px;margin-bottom:8px;">📷 Receipt Image</div>
        ${receiptSrc 
  ? `<img src="${receiptSrc}" 
          style="max-width:100%;max-height:400px;border-radius:6px;border:1px solid #1c2b42;" 
          onerror="this.parentElement.innerHTML='<div style=\\'padding:16px;background:rgba(255,71,87,0.1);border-radius:6px;border:1px solid #ff4757;\\'><p style=\\'color:#ff4757;font-size:14px;margin:0 0 8px 0;\\'>⚠️ Receipt File Not Available</p><p style=\\'color:#888;font-size:12px;margin:0 0 8px 0;\\'>This receipt was uploaded before the storage upgrade. The file was lost during deployment.</p><p style=\\'color:#f7b731;font-size:12px;margin:0;\\'>💡 Ask user to resubmit the receipt.</p></div>'" 
          alt="Payment Receipt">`
  : '<div style="padding:16px;background:#0b121e;border-radius:6px;text-align:center;"><p style="color:#888;margin:0;">No receipt uploaded</p></div>'}
        </div>
      </div>
    `;

    // Store current recharge ID for quick actions
    window.currentRechargeId = rechargeId;
    modal.classList.add('show');
  } catch (err) {
    console.error('viewReceipt error:', err);
    showToast('Failed to load receipt', 'error');
  }
}

async function approveRecharge(id) {
  const note = prompt('Approval note:', 'Approved');
  if (note === null) return;
  const data = await api('/admin/recharges/' + id + '/approve', {
    method: 'PUT',
    body: JSON.stringify({ note: note })
  });
  showToast(data.message, data.success ? 'success' : 'error');
  if (data.success) { loadRecharges(); loadDashboard(); }
}

async function rejectRecharge(id) {
  const note = prompt('Rejection reason:', 'Invalid');
  if (!note) return;
  const data = await api('/admin/recharges/' + id + '/reject', {
    method: 'PUT',
    body: JSON.stringify({ note: note })
  });
  showToast(data.message, data.success ? 'success' : 'error');
  if (data.success) { loadRecharges(); loadDashboard(); }
}

// ================================================================
// WITHDRAWALS — REAL API
// ================================================================
async function loadWithdrawals() {
  const tbody = document.getElementById('withdrawalsTableBody');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:20px; color:#888;">Loading...</td></tr>';

  try {
    const data = await api('/admin/withdrawals/pending');
    if (!data.success || !data.data.length) {
      tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:30px; color:#888;">No pending withdrawals</td></tr>';
      return;
    }

    tbody.innerHTML = data.data.map(w => {
      const phone = w.phone || (w.user && w.user.phone) || '-';
      return '<tr>' +
        '<td><strong>' + phone + '</strong></td>' +
        '<td>ETB ' + w.amount + '</td>' +
        '<td style="color:#ff4757;">ETB ' + w.fee.toFixed(2) + '</td>' +
        '<td style="color:#2ed573;">ETB ' + w.netAmount.toFixed(2) + '</td>' +
        '<td>' + (w.bank ? w.bank.bank : '-') + '</td>' +
        '<td>' + (w.bank ? w.bank.accountNumber : '-') + '</td>' +
        '<td><span style="background:#f7b731; color:#000; padding:3px 12px; border-radius:12px; font-size:11px;">⏳ Pending</span></td>' +
        '<td>' + new Date(w.createdAt).toLocaleString() + '</td>' +
        '<td><button onclick="approveWithdrawal(\'' + w._id + '\')" style="padding:4px 12px; border:none; border-radius:4px; background:#2ed573; color:#000; cursor:pointer; font-size:11px; font-weight:bold; margin-right:4px;">✅</button>' +
        '<button onclick="rejectWithdrawal(\'' + w._id + '\')" style="padding:4px 12px; border:none; border-radius:4px; background:#ff4757; color:#fff; cursor:pointer; font-size:11px; font-weight:bold;">❌</button></td>' +
        '</tr>';
    }).join('');
  } catch (e) {
    tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:20px; color:#ff4757;">Error: ' + e.message + '</td></tr>';
  }
}

async function approveWithdrawal(id) {
  const ref = prompt('Transaction reference (optional):', '');
  if (ref === null) return;
  const data = await api('/admin/withdrawals/' + id + '/approve', {
    method: 'PUT',
    body: JSON.stringify({ note: 'Approved', transactionRef: ref })
  });
  showToast(data.message, data.success ? 'success' : 'error');
  if (data.success) { loadWithdrawals(); loadDashboard(); }
}

async function rejectWithdrawal(id) {
  const note = prompt('Rejection reason:', '');
  if (!note) return;
  const data = await api('/admin/withdrawals/' + id + '/reject', {
    method: 'PUT',
    body: JSON.stringify({ note: note })
  });
  showToast(data.message, data.success ? 'success' : 'error');
  if (data.success) { loadWithdrawals(); loadDashboard(); }
}

// ================================================================
// TRANSACTIONS — REAL API
// ================================================================
async function loadTransactions() {
  const tbody = document.getElementById('transactionsTableBody');
  if (!tbody) {
    console.warn('transactionsTableBody not found');
    return;
  }

  tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:#888;">Loading...</td></tr>';

  try {
    const filter = document.getElementById('transactionFilter')?.value || 'all';
    const data = await api('/admin/transactions?type=' + filter + '&limit=1000');

    console.log('Transactions response:', data);

    if (!data.success) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-state">Failed to load: ' + (data.message || 'Unknown error') + '</td></tr>';
      return;
    }

    const transactions = data.data.transactions || [];

    if (transactions.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-state"><span class="icon">📭</span>No transactions yet</td></tr>';
      return;
    }

    tbody.innerHTML = transactions.map(t => {
      const sign = t.amount > 0 ? '+' : '';
      const color = t.amount > 0 ? '#2ed573' : '#ff4757';

      // Status color
      let statusColor = '#f7b731'; // pending
      if (t.status === 'completed' || t.status === 'approved') statusColor = '#2ed573';
      if (t.status === 'rejected') statusColor = '#ff4757';

      // Type emoji
      const typeEmoji = {
        recharge: '💰',
        withdrawal: '🏦',
        purchase: '🛍️',
        gift: '🎁',
        commission: '🤝',
        bonus: '🎉',
        earning: '💎',
        refund: '↩️'
      };
      const emoji = typeEmoji[t.type] || '💳';

      return '<tr>' +
        '<td><strong>+251 ' + (t.phone || '-') + '</strong></td>' +
        '<td>' + emoji + ' ' + t.type + '</td>' +
        '<td style="color:' + color + ';font-weight:bold;">' + sign + 'ETB ' + Math.abs(t.amount).toFixed(2) + '</td>' +
        '<td><span style="color:' + statusColor + ';font-weight:bold;">' + t.status + '</span></td>' +
        '<td style="font-size:11px;">' + new Date(t.createdAt).toLocaleString() + '</td>' +
        '</tr>';
    }).join('');

    console.log('Rendered', transactions.length, 'transactions');
  } catch (err) {
    console.error('loadTransactions error:', err);
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">Error: ' + err.message + '</td></tr>';
  }
}
// ================================================================
// PRODUCTS — REAL API
// ================================================================
async function loadProducts() {
  const tbody = document.getElementById('productsTableBody');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:20px; color:#888;">Loading...</td></tr>';

  try {
const data = await api('/admin/products');
    if (!data.success || !data.data.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:30px; color:#888;">No products</td></tr>';
      return;
    }

    allProducts = data.data;

   tbody.innerHTML = allProducts.map(p => '<tr>' +
  '<td><strong>' + p.name + '</strong></td>' +
  '<td>ETB ' + p.price + '</td>' +
  '<td>ETB ' + p.dailyIncome + '</td>' +
  '<td>ETB ' + p.totalIncome + '</td>' +
  '<td>' + (p.investorCount || 0) + ' investor' + ((p.investorCount || 0) !== 1 ? 's' : '') +
    (p.giftCount > 0 ? ' <span style="color:#f7b731;">(' + p.giftCount + ' 🎁)</span>' : '') +
  '</td>' +
  '<td><span style="background:' + (p.isActive ? '#2ed573' : '#ff4757') + '; color:#000; padding:3px 12px; border-radius:12px; font-size:11px;">' + (p.isActive ? 'Active' : 'Inactive') + '</span></td>' +
  '<td><button onclick="editProduct(\'' + p._id + '\')" style="padding:4px 12px; border:none; border-radius:4px; background:#00d2ff; color:#000; cursor:pointer; font-size:11px;">✏️</button></td>' +
  '</tr>').join('');
  } catch (e) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:20px; color:#ff4757;">Error: ' + e.message + '</td></tr>';
  }
}

async function loadGiftProductsSelect() {
  const select = document.getElementById('giftProductSelect');
  if (!select) return;

  if (!allProducts || allProducts.length === 0) {
    try {
      const data = await api('/admin/products');
      if (data.success) allProducts = data.data;
    } catch (e) {
      console.error('Failed to load products:', e);
      return;
    }
  }

  select.innerHTML = '<option value="">-- Select Product --</option>';
  allProducts.forEach(p => {
    select.innerHTML += '<option value="' + p._id + '">' + p.name + ' - ETB ' + p.price + '</option>';
  });
}

// ================================================================
// GIFT
// ================================================================
function handleGiftTypeChange() {
  const type = document.getElementById('giftType').value;
  document.getElementById('giftProductGroup').style.display = type === 'product' ? 'block' : 'none';
  document.getElementById('giftCashGroup').style.display = type === 'cash' ? 'block' : 'none';
}

document.addEventListener('DOMContentLoaded', function () {
  const giftForm = document.getElementById('giftForm');
  if (!giftForm) return;

  giftForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const phone = document.getElementById('giftUserPhone').value.trim();
    const type = document.getElementById('giftType').value;
    const reason = document.getElementById('giftReason').value.trim() || 'Admin Gift';

    let body = { phone: phone, type: type, reason: reason };

    if (type === 'product') {
      body.productId = document.getElementById('giftProductSelect').value;
      if (!body.productId) return showToast('⚠️ Select a product', 'warning');
    } else {
      body.amount = parseFloat(document.getElementById('giftCashAmount').value);
      if (!body.amount || body.amount <= 0) return showToast('⚠️ Enter valid amount', 'warning');
    }

    const data = await api('/admin/gift', {
      method: 'POST',
      body: JSON.stringify(body)
    });
    showToast(data.message, data.success ? 'success' : 'error');
    if (data.success) {
      document.getElementById('giftForm').reset();
      handleGiftTypeChange();
    }
  });
});

// ================================================================
// NAVIGATION

// ================================================================
function navigateToPage(page) {
  document.querySelectorAll('.bottom-nav-bar .nav-item').forEach(item => {
    item.classList.remove('active');
    if (item.dataset.page === page) item.classList.add('active');
  });

  document.querySelectorAll('.page-content').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + page);
  if (target) target.classList.add('active');

  const titles = {
    dashboard: '📈 Dashboard',
    investors: '👥 Investors',
    'investor-detail': '👤 Investor',
    recharges: '💰 Recharges',
    withdrawals: '🏦 Withdrawals',
    transactions: '💳 Transactions',
    products: '🛍️ Products',
    'gift-product': '🎁 Gift'
  };
  const titleEl = document.getElementById('pageTitle');
  if (titleEl) titleEl.textContent = titles[page] || 'Dashboard';

  if (page === 'dashboard') loadDashboard();
  if (page === 'investors') loadInvestors();
  if (page === 'recharges') loadRecharges();
  if (page === 'withdrawals') loadWithdrawals();
  if (page === 'transactions') loadTransactions();
  if (page === 'products') loadProducts();
  if (page === 'gift-product') loadGiftProductsSelect();
}

// ================================================================
// MODAL
// ================================================================
function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('show');
}

// ================================================================
// EXPORT
// ================================================================
function exportAllData() {
  const blob = new Blob([JSON.stringify({ investors: allInvestors, products: allProducts }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'lenove-export-' + Date.now() + '.json';
  a.click();
}


async function deleteUser(userId, phone) {
  // First confirmation
  if (!confirm(`⚠️ DELETE user +251 ${phone}?\n\nThis will permanently remove:\n• User account\n• All products\n• All transactions\n• Recharges & withdrawals\n• Commissions\n\nThis CANNOT be undone.`)) {
    return;
  }

  // Second confirmation — type DELETE
  const confirmation = prompt(`Type DELETE (uppercase) to confirm:`);
  if (confirmation !== 'DELETE') {
    showToast('❌ Deletion cancelled', 'info');
    return;
  }

  try {
    const data = await api('/admin/users/' + userId, { method: 'DELETE' });

    if (data.success) {
      showToast('✅ ' + data.message, 'success');
      loadInvestors();      // refresh list
      loadDashboard();      // refresh stats
    } else {
      showToast(data.message || 'Delete failed', 'error');
    }
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

// ================================================================
// AUTO-LOGIN
// ================================================================
// document.addEventListener('DOMContentLoaded', async function () {
//   if (!adminToken) return;

//   try {
//     const res = await fetch(`${API_URL}/admin/dashboard`, {
//       headers: { 'x-admin-token': adminToken }
//     });
//     const data = await res.json();

//     if (data.success) {
//       if (loginPage) loginPage.classList.add('hidden');
//       if (dashboardPage) dashboardPage.classList.add('show');
//       loadAllData();
//       updateTime();
//       setInterval(updateTime, 1000);
//     } else {
//       handleLogout();
//     }
//   } catch (err) {
//     handleLogout();
//   }
// });

// ================================================================
// EXPOSE TO WINDOW (for onclick="...")
// ================================================================
Object.assign(window, {
  navigateToPage, loadAllData, loadInvestors, loadRecharges,
  loadWithdrawals, loadTransactions, loadProducts, searchInvestors,
  viewInvestorDetail, toggleBlock, viewReceipt, approveRecharge,
  rejectRecharge, approveWithdrawal, rejectWithdrawal, closeModal,
  exportAllData, handleGiftTypeChange, loadDashboard,
  deleteUser   // ← ADD THIS
});



console.log('🔐 Admin Dashboard Loaded (API-based)');