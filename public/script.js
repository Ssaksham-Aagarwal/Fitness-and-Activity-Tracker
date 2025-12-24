// simple SPA logic + API calls
const apiBase = '/api';
const tokenKey = 'fitness_token';

const $ = id => document.getElementById(id);

const authSection = $('auth-section');
const dashboard = $('dashboard');

const showLoginBtn = $('show-login');
const showRegisterBtn = $('show-register');
const loginForm = $('login-form');
const registerForm = $('register-form');

showLoginBtn.onclick = () => { showLogin(); }
showRegisterBtn.onclick = () => { showRegister(); }
function showLogin(){
  showLoginBtn.classList.add('active'); showRegisterBtn.classList.remove('active');
  loginForm.classList.remove('hidden'); registerForm.classList.add('hidden');
}
function showRegister(){
  showLoginBtn.classList.remove('active'); showRegisterBtn.classList.add('active');
  loginForm.classList.add('hidden'); registerForm.classList.remove('hidden');
}

// auth handlers
$('btn-register').onclick = async () => {
  const name = $('reg-name').value.trim();
  const email = $('reg-email').value.trim();
  const password = $('reg-password').value;
  const age = parseInt($('reg-age').value) || undefined;
  const gender = $('reg-gender').value;
  const heightCm = parseFloat($('reg-height').value) || undefined;
  const weightKg = parseFloat($('reg-weight').value) || undefined;

  const res = await fetch(`${apiBase}/auth/register`, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ name, email, password, age, gender, heightCm, weightKg })
  });
  const data = await res.json();
  if (res.ok && data.token) {
    localStorage.setItem(tokenKey, data.token);
    initDashboard();
  } else {
    alert(data.msg || 'Register failed');
  }
}

$('btn-login').onclick = async () => {
  const email = $('login-email').value.trim();
  const password = $('login-password').value;
  const res = await fetch(`${apiBase}/auth/login`, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (res.ok && data.token) {
    localStorage.setItem(tokenKey, data.token);
    initDashboard();
  } else {
    alert(data.msg || 'Login failed');
  }
}

$('btn-logout').onclick = () => {
  localStorage.removeItem(tokenKey);
  dashboard.classList.add('hidden');
  authSection.classList.remove('hidden');
}

// Dashboard functions
async function initDashboard(){
  const token = localStorage.getItem(tokenKey);
  if (!token) return;
  authSection.classList.add('hidden');
  dashboard.classList.remove('hidden');
  await loadProfile();
  await loadSummary();
}

async function loadProfile(){
  const token = localStorage.getItem(tokenKey);
  const res = await fetch(`${apiBase}/user/profile`, { headers: { 'Authorization': `Bearer ${token}` } });
  if (!res.ok) { logoutOnError(); return; }
  const { user, stats } = await res.json();
  $('user-name').innerText = `Hello, ${user.name}`;
  $('p-age').innerText = user.age || '--';
  $('p-gender').innerText = user.gender || '--';
  $('p-height').innerText = user.heightCm || '--';
  $('p-weight').innerText = user.weightKg || '--';
  $('p-bmi').innerText = stats.bmi || '--';
  $('p-bmr').innerText = stats.bmr || '--';
}

async function loadSummary(){
  const token = localStorage.getItem(tokenKey);
  const res = await fetch(`${apiBase}/user/summary`, { headers: { 'Authorization': `Bearer ${token}` } });
  if (!res.ok) { logoutOnError(); return; }
  const { stats, activities } = await res.json();
  $('s-count').innerText = stats.activityCount || 0;
  $('s-total-cal').innerText = stats.totalCalories || 0;
  $('s-7days-cal').innerText = stats.last7DaysCalories || 0;

  const ul = $('activities-ul');
  ul.innerHTML = '';
  activities.forEach(a => {
    const li = document.createElement('li');
    li.innerHTML = `<div><strong>${a.type}</strong> — ${a.durationMinutes} min</div><div>${a.caloriesBurned} kcal</div>`;
    ul.appendChild(li);
  });
}

$('btn-record').onclick = async () => {
  const type = $('act-type').value.trim();
  const durationMinutes = parseFloat($('act-duration').value);
  const met = parseFloat($('act-met').value);

  if (!type || !durationMinutes || !met) { alert('Provide type, duration and MET'); return; }
  const token = localStorage.getItem(tokenKey);
  const res = await fetch(`${apiBase}/user/activity`, {
    method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':`Bearer ${token}` },
    body: JSON.stringify({ type, durationMinutes, met })
  });
  const data = await res.json();
  if (res.ok) {
    $('act-type').value=''; $('act-duration').value=''; $('act-met').value='';
    await loadSummary();
    alert(`Activity recorded: ${data.activity.caloriesBurned} kcal`);
  } else {
    alert(data.msg || 'Failed to record');
    if (res.status === 401) logoutOnError();
  }
}

function logoutOnError(){
  localStorage.removeItem(tokenKey);
  dashboard.classList.add('hidden');
  authSection.classList.remove('hidden');
  alert('Session expired, please login again');
}

// initialize
if (localStorage.getItem(tokenKey)) {
  initDashboard();
} else {
  showLogin();
}
