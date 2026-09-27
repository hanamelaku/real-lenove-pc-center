// ================================================================
// LENOVE PC CENTER - FRONTEND SCRIPT (API-BASED)
// ================================================================

const API = 'https://real-lenove-pc-center.onrender.com/api';

// ============================================================
// READ REFERRAL CODE FROM URL
// ============================================================
function getReferralCodeFromURL() {
  const params = new URLSearchParams(window.location.search);
  const ref = params.get('ref');
  if (!ref) return null;
  
  // Store it so it survives page navigation
  sessionStorage.setItem('pending_referral', ref);
  return ref;
}

function getPendingReferral() {
  return sessionStorage.getItem('pending_referral') || null;
}

function clearPendingReferral() {
  sessionStorage.removeItem('pending_referral');
}
// ============================================================
// STATE
// ============================================================
let currentUser = {
  phone: '',
  balance: 0,
  isActive: false,
  referralCode: ''
};

let selectedProductToBuy = null;
let countdownInterval = null;
let currentPendingPayment = null;
let cachedProducts = [];

// ============================================================
// API HELPER
// ============================================================
async function api(endpoint, options = {}) {
  const token = sessionStorage.getItem('token');

  // ⭐ Show "server waking up" if request takes > 3 seconds
  const wakeupTimer = setTimeout(() => {
    showToast('⏳ Server is starting up. Please wait...', 'info');
  }, 3000);

  try {
    const res = await fetch(API + endpoint, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': 'Bearer ' + token } : {}),
        ...(options.headers || {})
      }
    });

    clearTimeout(wakeupTimer);

    // Handle FormData
    if (options.body instanceof FormData) {
      delete options.headers;
      return fetch(API + endpoint, {
        ...options,
        headers: token ? { 'Authorization': 'Bearer ' + token } : {}
      });
    }

    return res.json();
  } catch (err) {
    clearTimeout(wakeupTimer);
    throw err;
  }
}

// ============================================================
// PAGE NAVIGATION
// ============================================================
function navigateTo(pageId) {
  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
    p.style.display = 'none';
  });

  const target = document.getElementById(pageId);
  if (target) {
    target.classList.add('active');
    target.style.display = 'block';
    window.scrollTo(0, 0);
  }

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.remove('active');
    const onclick = btn.getAttribute('onclick') || '';
    if (onclick.includes(pageId)) btn.classList.add('active');
  });

  // Load page-specific data
  if (pageId === 'page-my-product') loadMyProducts();
  if (pageId === 'page-team') loadTeamInfo();
  if (pageId === 'page-team-members') loadTeamMembers();
  if (pageId === 'page-mine') refreshUserInfo();
  if (pageId === 'page-payment-record') loadPaymentRecords();
  if (pageId === 'page-withdraw-record') loadWithdrawRecords();
  if (pageId === 'page-account-detail') loadAccountDetails();
  if (pageId === 'page-withdrawal') loadBoundBank();
}

function goToLoginPage() {
  navigateTo('page-login');
}

function goToRegisterPage() {
  navigateTo('page-register');
}

// ============================================================
// REGISTER
// ============================================================
async function handleRegister(event) {
  event.preventDefault();

  const phone = document.getElementById('reg-phone').value.trim();
  const password = document.getElementById('reg-pass').value;
  const repass = document.getElementById('reg-repass').value;
  const urlReferral = getPendingReferral();
  const inputReferral = document.getElementById('reg-inv').value.trim();
  const inviteCode = urlReferral || inputReferral || 'LENOVE88';

  if (!phone || phone.length < 9) return showToast('Phone must be at least 9 digits', 'error');
  if (password !== repass) return showToast('Passwords do not match', 'error');
  if (password.length < 6) return showToast('Password must be at least 6 characters', 'error');

  // ⭐ Show loading state
  const submitBtn = event.target.querySelector('button[type="submit"]');
  const originalText = submitBtn ? submitBtn.textContent : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ Creating account...';
  }

  try {
    const data = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ phone, password, inviteCode })
    });

    if (data.success) {
      clearPendingReferral();

      document.getElementById('reg-phone').value = '';
      document.getElementById('reg-pass').value = '';
      document.getElementById('reg-repass').value = '';
      document.getElementById('reg-inv').value = 'LENOVE88';

      document.getElementById('login-phone').value = phone;
      document.getElementById('login-pass').value = '';

      navigateTo('page-login');

      setTimeout(() => {
        const passField = document.getElementById('login-pass');
        if (passField) passField.focus();
      }, 300);
    } else {
      showToast(data.message || 'Registration failed', 'error');
    }
  } catch (err) {
    showToast('Connection error: ' + err.message, 'error');
  } finally {
    // ⭐ Restore button
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }
}

// ============================================================
// LOGIN
// ============================================================
async function handleLogin(event) {
  event.preventDefault();

  const phone = document.getElementById('login-phone').value.trim();
  const password = document.getElementById('login-pass').value;

  if (!phone || !password) return showToast('Enter phone and password', 'error');

  // ⭐ Show loading state
  const submitBtn = event.target.querySelector('button[type="submit"]');
  const originalText = submitBtn ? submitBtn.textContent : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ Logging in...';
  }

  try {
    const data = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, password })
    });

    if (data.success) {
      sessionStorage.setItem('token', data.data.token);
      currentUser = {
        phone: data.data.user.phone,
        balance: data.data.user.balance,
        isActive: data.data.user.isActive,
        referralCode: data.data.user.referralCode
      };

      showToast('Login successful!', 'success');

      document.getElementById('login-phone').value = '';
      document.getElementById('login-pass').value = '';

      setTimeout(() => {
        navigateTo('page-product');
        loadProducts();
        refreshUserInfo();
        openWelcomeModal();
      }, 500);
    } else {
      showToast(data.message || 'Login failed', 'error');
    }
  } catch (err) {
    showToast('Connection error: ' + err.message, 'error');
  } finally {
    // ⭐ Restore button
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }
}

// ============================================================
// LOGOUT
// ============================================================
function handleLogout() {
  if (!confirm('Logout from your account?')) return;

  sessionStorage.removeItem('token');
  currentUser = { phone: '', balance: 0, isActive: false, referralCode: '' };

  showToast('Logged out', 'info');
  navigateTo('page-login');
}

// ============================================================
// USER INFO
// ============================================================
async function refreshUserInfo() {
  const token = sessionStorage.getItem('token');
  if (!token) return;

  try {
    const data = await api('/auth/me');
    if (data.success) {
      currentUser = {
        phone: data.data.phone,
        balance: data.data.balance,
        isActive: data.data.isActive,
        referralCode: data.data.referralCode
      };

      const balanceEl = document.getElementById('mine-balance-display');
      if (balanceEl) balanceEl.textContent = 'ETB ' + currentUser.balance.toFixed(2);

      const phoneEl = document.getElementById('display-user-phone');
      if (phoneEl) phoneEl.textContent = '+251 ' + currentUser.phone;

      const wdBalEl = document.getElementById('wd-balance-display');
      if (wdBalEl) wdBalEl.textContent = 'ETB ' + currentUser.balance.toFixed(2);

      const accBalEl = document.getElementById('acc-balance-display');
      if (accBalEl) accBalEl.textContent = 'ETB ' + currentUser.balance.toFixed(2);

      const accStatusEl = document.getElementById('acc-status-display');
      if (accStatusEl) accStatusEl.textContent = currentUser.isActive ? '✅ Active' : '❌ Inactive';

      const referralCodeEl = document.getElementById('userReferralCode');
      if (referralCodeEl) referralCodeEl.textContent = currentUser.referralCode || 'LENOVE88';

      const referralLinkEl = document.getElementById('userReferralLink');
      if (referralLinkEl && currentUser.referralCode) {
        referralLinkEl.textContent = window.location.origin + '/?ref=' + currentUser.referralCode;
      }
    }
  } catch (err) {
    console.error('Failed to refresh user info:', err);
  }
}

// ============================================================
// PRODUCTS
// ============================================================
async function loadProducts() {
  try {
    const data = await api('/products');
    if (!data.success) return;

    cachedProducts = data.data;
    const container = document.getElementById('product-list');
    if (!container) return;

    if (cachedProducts.length === 0) {
      container.innerHTML = '<div class="empty-device-msg">No products available</div>';
      return;
    }

    container.innerHTML = cachedProducts.map(p => `
      <div class="vip-card" onclick="openVipModal('${p._id}')">
        <div class="card-header-badge">${p.name}</div>
        <img src="${p.imageUrl || 'https://images.unsplash.com/photo-1587831990711-23ca6441447b?w=240'}" alt="${p.name}">
        <div class="meta">
          <span>Daily: ETB ${p.dailyIncome}</span>
          <span>Total: ETB ${p.totalIncome}</span>
          <span>Validity: ${p.validityDays} Days</span>
        </div>
        <button class="vip-buy-btn">ETB ${p.price}</button>
      </div>
    `).join('');
  } catch (err) {
    console.error('Failed to load products:', err);
  }
}

// ============================================================
// BUY MODAL
// ============================================================
function openVipModal(productId) {
  const product = cachedProducts.find(p => p._id === productId);
  if (!product) return;

  selectedProductToBuy = product;

  document.getElementById('modal-title').textContent = product.name;
  document.getElementById('modal-price').textContent = 'ETB ' + product.price;
  document.getElementById('modal-daily').textContent = 'ETB ' + product.dailyIncome;
  document.getElementById('modal-total').textContent = 'ETB ' + product.totalIncome;
  document.getElementById('modal-validity').textContent = product.validityDays + ' Days';

  document.getElementById('product-modal').classList.add('open');
}

function closeVipModal() {
  document.getElementById('product-modal').classList.remove('open');
  selectedProductToBuy = null;
}

// ============================================================
// CONFIRM PURCHASE
// ============================================================
async function confirmPurchase() {
  if (!selectedProductToBuy) return showToast('No product selected', 'warning');

  const token = sessionStorage.getItem('token');
  if (!token) {
    showToast('Please login first', 'warning');
    closeVipModal();
    return navigateTo('page-login');
  }

  if (currentUser.balance < selectedProductToBuy.price) {
    closeVipModal();
    const shortfall = (selectedProductToBuy.price - currentUser.balance).toFixed(2);
    showPopup({
      icon: '💰',
      title: 'Insufficient Balance',
      message: `You need ETB ${shortfall} more.\n\nRecharge your account to continue.`,
      buttons: [
        { text: 'Recharge Now', action: () => { closePopup(); goToPaymentWithAmount(selectedProductToBuy.price); } },
        { text: 'Cancel', action: () => closePopup() }
      ]
    });
    return;
  }

  try {
    const data = await api('/products/purchase', {
      method: 'POST',
      body: JSON.stringify({ productId: selectedProductToBuy._id })
    });

    if (data.success) {
      closeVipModal();
      showToast(data.message || 'Purchase successful!', 'success');
      currentUser.balance = data.data.balance;
      refreshUserInfo();
      loadMyProducts();
    } else {
      showToast(data.message || 'Purchase failed', 'error');
    }
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

// ============================================================
// MY PRODUCTS
// ============================================================
async function loadMyProducts() {
  try {
    const data = await api('/products/my-products');
    if (!data.success) return;

    const devices = data.data.devices || [];
    const totalDaily = data.data.totalDaily || 0;
    const balance = data.data.balance || 0;

    const deviceEl = document.getElementById('myDeviceCount');
    if (deviceEl) deviceEl.textContent = devices.length;

    const incomeEl = document.getElementById('myIncomeDisplay');
    if (incomeEl) incomeEl.textContent = 'ETB ' + totalDaily.toFixed(2);

    currentUser.balance = balance;
    refreshUserInfo();

    const container = document.getElementById('myProductsList');
    if (!container) return;

    if (devices.length === 0) {
      container.innerHTML = '<div class="empty-device-msg">You don\'t have any products yet</div>';
      return;
    }

    container.innerHTML = devices.map((d, idx) => `
      <div class="investor-detail-card" style="margin-bottom:12px;">
        <div class="investor-header">
          <span style="color:#f7b731;font-weight:bold;font-size:16px;">${d.productName}</span>
          <span style="color:#2ed573;font-size:12px;">✅ Active</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
          <div style="background:#0b121e;padding:8px 12px;border-radius:4px;">
            <label style="color:#888;font-size:11px;display:block;">Daily Income</label>
            <strong style="color:#00d2ff;font-size:14px;">ETB ${d.dailyIncome}</strong>
          </div>
          <div style="background:#0b121e;padding:8px 12px;border-radius:4px;">
            <label style="color:#888;font-size:11px;display:block;">Days Earned</label>
            <strong style="color:#2ed573;font-size:14px;">${d.daysEarned}/${d.validityDays}</strong>
          </div>
        </div>
        <div style="background:#0b121e;padding:10px 12px;border-radius:4px;margin-top:8px;">
          <label style="color:#888;font-size:11px;display:block;margin-bottom:4px;">⏳ Next Earning In</label>
          <div style="font-family:monospace;font-size:20px;font-weight:bold;color:#f7b731;" 
               id="countdown_${idx}" data-target="${new Date(d.nextEarningAt).getTime()}">
            00:00:00
          </div>
        </div>
        <div style="background:#0b121e;padding:8px 12px;border-radius:4px;margin-top:8px;">
          <label style="color:#888;font-size:11px;display:block;">Total Earned</label>
          <strong style="color:#2ed573;font-size:14px;">ETB ${d.totalEarned.toFixed(2)}</strong>
        </div>
      </div>
    `).join('');

    startCountdownTimers();
  } catch (err) {
    console.error('Failed to load my products:', err);
  }
}

let countdownIntervalId = null;

function startCountdownTimers() {
  if (countdownIntervalId) clearInterval(countdownIntervalId);

  countdownIntervalId = setInterval(() => {
    document.querySelectorAll('[id^="countdown_"]').forEach(el => {
      const target = parseInt(el.dataset.target);
      const now = Date.now();
      const diff = target - now;

      if (diff <= 0) {
        el.textContent = '⏳ Processing...';
        el.style.color = '#f7b731';
        return;
      }

      const hours = Math.floor(diff / 3600000);
      const minutes = Math.floor((diff % 3600000) / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);

      el.textContent = 
        String(hours).padStart(2, '0') + ':' +
        String(minutes).padStart(2, '0') + ':' +
        String(seconds).padStart(2, '0');
      el.style.color = hours < 1 ? '#ff4757' : '#f7b731';
    });

    const anyExpired = Array.from(document.querySelectorAll('[id^="countdown_"]'))
      .some(el => parseInt(el.dataset.target) - Date.now() <= 0);
    if (anyExpired && Math.random() < 0.1) {
      setTimeout(() => {
        loadMyProducts();
        refreshUserInfo();
      }, 5000);
    }
  }, 1000);
}

// ============================================================
// TEAM INFO
// ============================================================
async function loadTeamInfo() {
  try {
    const data = await api('/team');
    if (!data.success) return;

    const levels = data.data.levels;
    const totals = data.data.totals;

    document.getElementById('teamLevel1Count').textContent = levels.level1.count;
    document.getElementById('teamLevel1Income').textContent = 'ETB ' + levels.level1.income.toFixed(2);
    document.getElementById('teamLevel2Count').textContent = levels.level2.count;
    document.getElementById('teamLevel2Income').textContent = 'ETB ' + levels.level2.income.toFixed(2);
    document.getElementById('teamLevel3Count').textContent = levels.level3.count;
    document.getElementById('teamLevel3Income').textContent = 'ETB ' + levels.level3.income.toFixed(2);
    document.getElementById('teamTotalUsers').textContent = totals.users;
    document.getElementById('teamTotalIncome').textContent = 'ETB ' + totals.income.toFixed(2);

   document.getElementById('userReferralCode').textContent = data.data.referralCode || 'LENOVE88';
document.getElementById('userReferralLink').textContent = window.location.origin + '/?ref=' + (data.data.referralCode || '');
  } catch (err) {
    console.error('Failed to load team info:', err);
  }
}

// ============================================================
// TEAM MEMBERS
// ============================================================
async function loadTeamMembers() {
  try {
    const data = await api('/team/members');
    if (!data.success) return;

    const members = data.data.members || [];
    const container = document.getElementById('teamMembersList');
    if (!container) return;

    if (members.length === 0) {
      container.innerHTML = '<div class="empty-device-msg">No team members yet</div>';
      return;
    }

    container.innerHTML = members.map(m => `
      <div class="investor-detail-card" style="margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;padding:8px 0;">
          <span>📱 +251 ${m.phone}</span>
          <span style="color:${m.isActive ? '#2ed573' : '#888'};">${m.isActive ? '✅ Active' : '⏸ Inactive'}</span>
        </div>
        <div style="font-size:11px;color:#888;">Joined: ${new Date(m.joinedAt).toLocaleDateString()}</div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Failed to load team members:', err);
  }
}

// ============================================================
// RECHARGE / PAYMENT
// ============================================================
function selectPayAmount(amount) {
  document.getElementById('pay-input').value = amount;
  document.querySelectorAll('.amt-box').forEach(box => {
    box.classList.remove('active');
    if (parseInt(box.textContent) === amount) box.classList.add('active');
  });
}

function goToPaymentWithAmount(amount) {
  navigateTo('page-payment');
  setTimeout(() => {
    document.getElementById('pay-input').value = amount;
  }, 300);
}

function submitPayment() {
  const amount = Number(document.getElementById('pay-input').value);
  if (!amount || amount < 600) return showToast('Minimum deposit is ETB 600', 'warning');

  currentPendingPayment = { amount, paymentId: 'LN' + Date.now() };
  document.getElementById('cashier-display-amount').textContent = 'ETB ' + amount.toFixed(2);
  document.getElementById('cashier-exact-amount').textContent = 'ETB ' + amount.toFixed(2);
  document.getElementById('cashier-payment-id').textContent = currentPendingPayment.paymentId;

  document.getElementById('cashier-step-transfer').style.display = 'block';
  document.getElementById('cashier-step-proof').style.display = 'none';

  startCashierTimer(30 * 60);
  navigateTo('page-cashier');
}

function startCashierTimer(seconds) {
  clearInterval(countdownInterval);
  let timer = seconds;
  const el = document.getElementById('cashier-timer');

  countdownInterval = setInterval(() => {
    const m = Math.floor(timer / 60);
    const s = timer % 60;
    el.textContent = (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s);
    if (--timer < 0) {
      clearInterval(countdownInterval);
      showToast('Payment time expired', 'warning');
      navigateTo('page-payment');
    }
  }, 1000);
}

function showProofOfPayment() {
  document.getElementById('cashier-step-transfer').style.display = 'none';
  document.getElementById('cashier-step-proof').style.display = 'block';
}

function handleReceiptPreview(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) return showToast('Only images allowed', 'error');

  const reader = new FileReader();
  reader.onload = (e) => {
    document.getElementById('dropzone-placeholder').style.display = 'none';
    const img = document.getElementById('receipt-preview-img');
    img.src = e.target.result;
    img.style.display = 'block';
  };
  reader.readAsDataURL(file);
}

async function submitPaymentProof() {
  const ftId = document.getElementById('proof-ft-id').value.trim();
  const fileInput = document.getElementById('receipt-file');

  if (!ftId) return showToast('Enter FT number', 'warning');
  if (!fileInput.files || fileInput.files.length === 0) return showToast('Upload receipt', 'warning');

  const formData = new FormData();
  formData.append('receipt', fileInput.files[0]);
  formData.append('amount', currentPendingPayment.amount);
  formData.append('ftNumber', ftId);
  formData.append('paymentId', currentPendingPayment.paymentId);

  try {
    const token = sessionStorage.getItem('token');
    const res = await fetch(API + '/recharges', {
      method: 'POST',
      headers: token ? { 'Authorization': 'Bearer ' + token } : {},
      body: formData
    });
    const data = await res.json();

    if (data.success) {
      showToast('Recharge submitted. Waiting for approval.', 'success');
      clearInterval(countdownInterval);

      document.getElementById('proof-ft-id').value = '';
      fileInput.value = '';
      document.getElementById('dropzone-placeholder').style.display = 'block';
      document.getElementById('receipt-preview-img').style.display = 'none';

      navigateTo('page-payment-record');
      loadPaymentRecords();
    } else {
      showToast(data.message || 'Submission failed', 'error');
    }
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

// ============================================================
// WITHDRAWAL
// ============================================================
function calculateWithdrawalNet() {
  const amount = Number(document.getElementById('wd-input').value) || 0;
  const fee = amount * 0.16;
  const net = amount > 0 ? (amount - fee) : 0;
  document.getElementById('wd-fee-text').textContent = 'ETB ' + fee.toFixed(2);
  document.getElementById('wd-received-text').textContent = 'ETB ' + net.toFixed(2);
}

async function submitWithdrawal() {
  const amount = Number(document.getElementById('wd-input').value);
  if (!amount || amount < 250) return showToast('Min withdrawal is ETB 250', 'warning');
  if (amount > currentUser.balance) return showToast('Insufficient balance', 'error');

  try {
    const data = await api('/withdrawals', {
      method: 'POST',
      body: JSON.stringify({ amount })
    });

    if (data.success) {
      showToast('Withdrawal submitted', 'success');
      document.getElementById('wd-input').value = '';
      document.getElementById('wd-fee-text').textContent = 'ETB 0.00';
      document.getElementById('wd-received-text').textContent = 'ETB 0.00';
      refreshUserInfo();
      setTimeout(() => navigateTo('page-withdraw-record'), 800);
    } else {
      showToast(data.message || 'Withdrawal failed', 'error');
    }
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

// ============================================================
// BANK BINDING
// ============================================================
async function handleSaveBank(event) {
  event.preventDefault();
  const bank = document.getElementById('bank-select').value;
  const accountName = document.getElementById('bank-name-input').value.trim();
  const accountNumber = document.getElementById('bank-acc-input').value.trim();

  if (!accountName || !accountNumber) return showToast('All fields required', 'warning');

  try {
    const data = await api('/withdrawals/bind-bank', {
      method: 'POST',
      body: JSON.stringify({ bank, accountName, accountNumber })
    });

    if (data.success) {
      showToast('Bank account bound', 'success');
      
      // Update the display
      const bankTextEl = document.getElementById('selected-bank-text');
      if (bankTextEl) {
        bankTextEl.textContent = bank + ' (' + accountNumber.slice(-4) + ')';
        bankTextEl.style.color = '#00d2ff';
      }
      
      document.getElementById('bank-name-input').value = '';
      document.getElementById('bank-acc-input').value = '';
      navigateTo('page-withdrawal');
    } else {
      showToast(data.message || 'Binding failed', 'error');
    }
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

async function loadBoundBank() {
  try {
    const data = await api('/withdrawals/bank');
    const bankTextEl = document.getElementById('selected-bank-text');
    if (!bankTextEl) return;

    if (data.success && data.data) {
      bankTextEl.textContent = data.data.bank + ' (' + data.data.accountNumber.slice(-4) + ')';
      bankTextEl.style.color = '#00d2ff';

      const bankSelect = document.getElementById('bank-select');
      const bankNameInput = document.getElementById('bank-name-input');
      const bankAccInput = document.getElementById('bank-acc-input');

      if (bankSelect) bankSelect.value = data.data.bank;
      if (bankNameInput) bankNameInput.value = data.data.accountName;
      if (bankAccInput) bankAccInput.value = data.data.accountNumber;
    } else {
      bankTextEl.textContent = 'Click to bind / select bank account';
      bankTextEl.style.color = '#222';
    }
  } catch (err) {
    console.error('loadBoundBank error:', err);
  }
}

// ============================================================
// RECORDS
// ============================================================
async function loadPaymentRecords() {
  try {
    const data = await api('/transactions?type=recharge');
    if (!data.success) return;

    const container = document.getElementById('paymentRecordsList');
    const txs = data.data.transactions || [];

    if (txs.length === 0) {
      container.innerHTML = '<div class="empty-device-msg">No payment records</div>';
      return;
    }

    container.innerHTML = txs.map(t => `
      <div class="investor-detail-card" style="margin-bottom:8px;padding:12px;">
        <div style="display:flex;justify-content:space-between;">
          <span>💰 ETB ${t.amount}</span>
          <span style="color:${t.status === 'completed' ? '#2ed573' : (t.status === 'pending' ? '#f7b731' : '#ff4757')};">${t.status}</span>
        </div>
        <div style="font-size:11px;color:#888;margin-top:4px;">${new Date(t.createdAt).toLocaleString()}</div>
      </div>
    `).join('');
  } catch (err) {
    console.error(err);
  }
}

async function loadWithdrawRecords() {
  try {
    const data = await api('/transactions?type=withdrawal');
    if (!data.success) return;

    const container = document.getElementById('withdrawRecordsList');
    const txs = data.data.transactions || [];

    if (txs.length === 0) {
      container.innerHTML = '<div class="empty-device-msg">No withdrawal records</div>';
      return;
    }

    container.innerHTML = txs.map(t => `
      <div class="investor-detail-card" style="margin-bottom:8px;padding:12px;">
        <div style="display:flex;justify-content:space-between;">
          <span>🏦 ETB ${Math.abs(t.amount)}</span>
          <span style="color:${t.status === 'completed' ? '#2ed573' : (t.status === 'pending' ? '#f7b731' : '#ff4757')};">${t.status}</span>
        </div>
        <div style="font-size:11px;color:#888;margin-top:4px;">${new Date(t.createdAt).toLocaleString()}</div>
      </div>
    `).join('');
  } catch (err) {
    console.error(err);
  }
}

async function loadAccountDetails() {
  try {
    const summary = await api('/transactions/summary');
    if (summary.success) {
      const d = summary.data;
      const balEl = document.getElementById('acc-balance-display');
      if (balEl) balEl.textContent = 'ETB ' + d.balance.toFixed(2);

      const statusEl = document.getElementById('acc-status-display');
      if (statusEl) statusEl.textContent = d.isActive ? '✅ Active' : '❌ Inactive';

      const prodEl = document.getElementById('acc-products-display');
      if (prodEl) prodEl.textContent = d.productsOwned;
    }

    await loadAccountPaymentTab();
    await loadAccountWithdrawTab();

  } catch (err) {
    console.error('loadAccountDetails error:', err);
  }
}

async function loadAccountPaymentTab() {
  const container = document.getElementById('acc-tab-payment');
  if (!container) return;

  try {
    const data = await api('/transactions?limit=100');
    if (!data.success) {
      container.innerHTML = '<div class="empty-device-msg">Failed to load</div>';
      return;
    }

    const txns = (data.data.transactions || []).filter(t =>
      ['recharge', 'purchase', 'gift', 'bonus', 'earning', 'commission'].includes(t.type)
    );

    if (txns.length === 0) {
      container.innerHTML = '<div class="empty-device-msg">No payment transactions</div>';
      return;
    }

    container.innerHTML = txns.map(t => {
      const sign = t.amount > 0 ? '+' : '';
      const color = t.amount > 0 ? '#2ed573' : '#ff4757';
      const typeEmoji = {
        recharge: '💰', purchase: '🛍️', gift: '🎁',
        bonus: '🎉', earning: '💎', commission: '🤝'
      };
      const emoji = typeEmoji[t.type] || '💳';

      const statusColor =
        t.status === 'completed' || t.status === 'approved' ? '#2ed573' :
        t.status === 'pending' ? '#f7b731' : '#ff4757';

      return `
        <div class="dark-summary-card" style="justify-content:space-between;align-items:center;padding:12px;margin-bottom:8px;border-left:3px solid ${color};">
          <div style="flex:1;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong style="font-size:13px;">${emoji} ${t.type.charAt(0).toUpperCase() + t.type.slice(1)}</strong>
              <span style="color:${statusColor};font-size:11px;">${t.status}</span>
            </div>
            <div style="font-size:11px;color:#888;margin-top:2px;">${t.description || ''}</div>
            <div style="font-size:10px;color:#666;margin-top:2px;">${new Date(t.createdAt).toLocaleString()}</div>
          </div>
          <div style="text-align:right;min-width:90px;">
            <span style="color:${color};font-weight:bold;font-size:14px;">${sign}ETB ${Math.abs(t.amount).toFixed(2)}</span>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('loadAccountPaymentTab error:', err);
    container.innerHTML = '<div class="empty-device-msg">Error loading payments</div>';
  }
}

async function loadAccountWithdrawTab() {
  const container = document.getElementById('acc-tab-withdraw');
  if (!container) return;

  try {
    const data = await api('/transactions?type=withdrawal&limit=100');
    if (!data.success) {
      container.innerHTML = '<div class="empty-device-msg">Failed to load</div>';
      return;
    }

    const txns = data.data.transactions || [];

    if (txns.length === 0) {
      container.innerHTML = '<div class="empty-device-msg">No withdrawal transactions</div>';
      return;
    }

    container.innerHTML = txns.map(t => {
      const color = '#ff4757';
      const statusColor =
        t.status === 'completed' || t.status === 'approved' ? '#2ed573' :
        t.status === 'pending' ? '#f7b731' : '#ff4757';

      return `
        <div class="dark-summary-card" style="justify-content:space-between;align-items:center;padding:12px;margin-bottom:8px;border-left:3px solid ${color};">
          <div style="flex:1;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong style="font-size:13px;">🏦 Withdrawal</strong>
              <span style="color:${statusColor};font-size:11px;">${t.status}</span>
            </div>
            <div style="font-size:11px;color:#888;margin-top:2px;">${t.description || ''}</div>
            <div style="font-size:10px;color:#666;margin-top:2px;">${new Date(t.createdAt).toLocaleString()}</div>
          </div>
          <div style="text-align:right;min-width:90px;">
            <span style="color:${color};font-weight:bold;font-size:14px;">-ETB ${Math.abs(t.amount).toFixed(2)}</span>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('loadAccountWithdrawTab error:', err);
    container.innerHTML = '<div class="empty-device-msg">Error loading withdrawals</div>';
  }
}

function switchDetailTab(tabId, btn) {
  document.querySelectorAll('.history-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));

  const target = document.getElementById(tabId);
  if (target) target.classList.add('active');
  if (btn) btn.classList.add('active');

  if (tabId === 'acc-tab-payment') loadAccountPaymentTab();
  if (tabId === 'acc-tab-withdraw') loadAccountWithdrawTab();
}

// ============================================================
// UTILITY
// ============================================================
function copyText(text) {
  if (!text) return;
  navigator.clipboard.writeText(text)
    .then(() => showToast('Copied: ' + text, 'success'))
    .catch(() => showToast('Copy failed', 'error'));
}

function openWelcomeModal() {
  const m = document.getElementById('welcome-modal');
  if (m) m.classList.add('open');
}

function closeWelcomeModal() {
  const m = document.getElementById('welcome-modal');
  if (m) m.classList.remove('open');
}

function showPopup(options) {
  console.log('showPopup called (disabled):', options);
  return;
}

function closePopup() {
  document.getElementById('customPopup').classList.remove('show');
}

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  document.getElementById('toastIcon').textContent = icons[type] || 'ℹ️';
  document.getElementById('toastMessage').textContent = message;
  toast.className = 'toast ' + type;
  toast.classList.add('show');
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => toast.classList.remove('show'), 3500);
}

// ============================================================
// INITIALIZATION
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
  console.log('🚀 LENOVE Frontend (API-based) loading...');


// ← ADD THIS: Check URL for referral
  const urlRef = getReferralCodeFromURL();
  if (urlRef) {
    const refInput = document.getElementById('reg-inv');
    if (refInput) {
      refInput.value = urlRef;
      console.log('📌 Referral code from URL:', urlRef);
    }
  }

  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
    p.style.display = 'none';
  });

  // Auto-refresh user data every 30 seconds
  setInterval(async () => {
    const token = sessionStorage.getItem('token');
    if (!token) return;

    const currentPage = document.querySelector('.page.active');
    if (!currentPage) return;

    const pageId = currentPage.id;

    refreshUserInfo();

    if (pageId === 'page-my-product') loadMyProducts();
  }, 30000);

  const token = sessionStorage.getItem('token');

  if (token) {
    try {
      const data = await api('/auth/me');
      if (data.success) {
        currentUser = {
          phone: data.data.phone,
          balance: data.data.balance,
          isActive: data.data.isActive,
          referralCode: data.data.referralCode
        };

        document.getElementById('page-product').classList.add('active');
        document.getElementById('page-product').style.display = 'block';

        loadProducts();
        refreshUserInfo();
        openWelcomeModal();
        return;
      }
    } catch (e) {
      console.warn('Token invalid, showing login');
      sessionStorage.removeItem('token');
    }
  }

  document.getElementById('page-register').classList.add('active');
  document.getElementById('page-register').style.display = 'block';
});

// Expose functions for onclick="" in HTML
Object.assign(window, {
  navigateTo, goToLoginPage, goToRegisterPage,
  handleRegister, handleLogin, handleLogout,
  loadProducts, openVipModal, closeVipModal, confirmPurchase,
  loadMyProducts, loadTeamInfo, loadTeamMembers,
  selectPayAmount, goToPaymentWithAmount, submitPayment,
  showProofOfPayment, handleReceiptPreview, submitPaymentProof,
  calculateWithdrawalNet, submitWithdrawal, handleSaveBank,
  loadPaymentRecords, loadWithdrawRecords, loadAccountDetails,
  loadAccountPaymentTab, loadAccountWithdrawTab, loadBoundBank,
  switchDetailTab, copyText, openWelcomeModal, closeWelcomeModal,
  showPopup, closePopup, showToast, refreshUserInfo
});