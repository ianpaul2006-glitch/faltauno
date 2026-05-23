// ── App state ──────────────────────────────────────────────────────────────
let state = {
  currentUser: null,
  solicitudes: [],
  currentLog: [],
  dbUsers: [],
  view: 'boot',        // boot | login | dashboard | new | detail | users
  selectedId: null,
  filters: { status: 'all', urgent: 'all', search: '' },
  toast: null,
  loading: false,
};

// ── Session ────────────────────────────────────────────────────────────────
function loadSession() {
  try {
    const s = localStorage.getItem('faltauno_session');
    if (s) state.currentUser = JSON.parse(s);
  } catch { /* ignore */ }
}
function saveSession(user)  { localStorage.setItem('faltauno_session', JSON.stringify(user)); }
function clearSession()     { localStorage.removeItem('faltauno_session'); }

// ── Navigation ─────────────────────────────────────────────────────────────
async function navigate(view, id) {
  state.view = view;
  state.selectedId = id || null;
  state.currentLog = [];

  if (view === 'detail' && id) {
    render();
    const { data } = await dbGetLog(id);
    state.currentLog = data || [];
  }
  if (view === 'users' && state.currentUser?.role === 'admin') {
    render();
    const { data } = await dbGetUsers();
    state.dbUsers = data || [];
  }

  render();
}

function showToast(msg, type = 'success') {
  state.toast = { msg, type };
  render();
  setTimeout(() => { state.toast = null; render(); }, 3000);
}

// ── Render ─────────────────────────────────────────────────────────────────
function render() {
  const app = document.getElementById('app');

  if (state.view === 'boot') {
    app.innerHTML = `<div class="min-h-screen flex items-center justify-center">
      <div class="text-center"><div class="w-12 h-12 border-4 border-naranja border-t-transparent rounded-full animate-spin mx-auto mb-4"></div><p class="text-gray-400 text-sm">Cargando…</p></div>
    </div>`;
    return;
  }

  if (!state.currentUser) {
    app.innerHTML = renderLogin();
    attachLoginEvents();
    return;
  }

  app.innerHTML = `
    ${renderToast()}
    <div class="min-h-screen flex flex-col max-w-lg mx-auto">
      ${renderHeader()}
      <main class="flex-1 p-4 pb-28 fade-in">${renderView()}</main>
      ${renderNav()}
    </div>`;
  attachViewEvents();
}

// ── Toast ──────────────────────────────────────────────────────────────────
function renderToast() {
  if (!state.toast) return '';
  const bg = state.toast.type === 'success' ? 'bg-verde text-negro' : 'bg-red-600 text-white';
  return `<div class="fixed top-4 left-1/2 -translate-x-1/2 z-50 ${bg} px-5 py-3 rounded-xl shadow-lg text-sm font-semibold fade-in" style="max-width:340px;text-align:center;">${state.toast.msg}</div>`;
}

// ── Header ─────────────────────────────────────────────────────────────────
function renderHeader() {
  const pending = state.solicitudes.filter(s => s.status === 'pendiente').length;
  const badge = state.currentUser.role === 'admin' && pending > 0
    ? `<span class="absolute -top-1 -right-1 bg-naranja text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">${pending}</span>` : '';

  const titles = { dashboard: 'FaltaUno', new: 'Nuevo Faltante', detail: 'Detalle', users: 'Usuarios' };
  const title = titles[state.view] || 'FaltaUno';
  const isRoot = state.view === 'dashboard';

  const left = isRoot
    ? `<div class="w-8 h-8 rounded-full bg-naranja flex items-center justify-center font-bold text-sm mr-3">${state.currentUser.name.charAt(0)}</div>`
    : `<button onclick="navigate('dashboard')" class="mr-3 text-gray-400 hover:text-white transition">
         <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
       </button>`;

  return `
    <header class="flex items-center px-4 py-4 border-b border-gray-800 sticky top-0 bg-negro z-10">
      ${left}
      <h1 class="font-bold text-lg flex-1">${title}</h1>
      <div class="relative">
        ${badge}
        <button onclick="navigate('dashboard')" class="text-gray-400 hover:text-white">
          <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
        </button>
      </div>
    </header>`;
}

// ── Nav ────────────────────────────────────────────────────────────────────
function renderNav() {
  const pending = state.solicitudes.filter(s => s.status === 'pendiente').length;
  const adminBadge = state.currentUser.role === 'admin' && pending > 0
    ? `<span class="absolute -top-1 -right-1 bg-naranja text-white text-xs w-4 h-4 rounded-full flex items-center justify-center font-bold leading-none">${pending}</span>` : '';

  const isAdmin = state.currentUser.role === 'admin';
  const v = state.view;

  return `
    <nav class="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-gray-900 border-t border-gray-800 flex items-center justify-around px-4 py-3 z-10">
      <button onclick="navigate('dashboard')" class="flex flex-col items-center gap-1 text-xs ${v==='dashboard'?'text-naranja':'text-gray-500'} hover:text-naranja transition">
        <div class="relative">${adminBadge}
          <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
        </div>
        Solicitudes
      </button>
      <button onclick="navigate('new')" class="flex flex-col items-center gap-1 text-xs ${v==='new'?'text-naranja':'text-gray-500'} hover:text-naranja transition">
        <div class="w-12 h-12 bg-naranja rounded-full flex items-center justify-center -mt-6 shadow-lg border-4 border-negro">
          <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="white" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>
        </div>
        Reportar
      </button>
      ${isAdmin
        ? `<button onclick="navigate('users')" class="flex flex-col items-center gap-1 text-xs ${v==='users'?'text-naranja':'text-gray-500'} hover:text-naranja transition">
             <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
             Usuarios
           </button>`
        : `<button onclick="doLogout()" class="flex flex-col items-center gap-1 text-xs text-gray-500 hover:text-red-400 transition">
             <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
             Salir
           </button>`}
    </nav>`;
}

function renderView() {
  if (state.view === 'dashboard') return renderDashboard();
  if (state.view === 'new')       return renderNew();
  if (state.view === 'detail')    return renderDetail();
  if (state.view === 'users')     return renderUsers();
  return renderDashboard();
}

// ── LOGIN ──────────────────────────────────────────────────────────────────
function renderLogin() {
  return `
    <div class="min-h-screen flex flex-col items-center justify-center px-6 fade-in">
      <div class="mb-10 text-center">
        <div class="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-4" style="background:#E65C00;">
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
            <path d="M8 28L6 34h28l-2-6H8z" fill="#7FBF00"/>
            <rect x="4" y="20" width="32" height="10" rx="3" fill="#7FBF00"/>
            <circle cx="11" cy="34" r="3" fill="#1A1A1A"/>
            <circle cx="29" cy="34" r="3" fill="#1A1A1A"/>
            <rect x="10" y="14" width="20" height="8" rx="2" fill="#FFFFFF" opacity="0.9"/>
            <rect x="24" y="10" width="4" height="8" rx="1" fill="#7FBF00"/>
            <rect x="28" y="12" width="8" height="2" rx="1" fill="#7FBF00" transform="rotate(-45 28 12)"/>
          </svg>
        </div>
        <h1 class="text-3xl font-black tracking-tight">FaltaUno</h1>
        <p class="text-gray-400 text-sm mt-1">FerCarros · Gestión de Faltantes</p>
      </div>
      <div class="w-full max-w-sm">
        <div id="login-error" class="hidden mb-4 bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-xl text-sm"></div>
        <div class="space-y-4">
          <div>
            <label class="block text-sm text-gray-400 mb-1">Correo</label>
            <input id="login-email" type="email" placeholder="tu@fercarros.com" class="w-full px-4 py-3 rounded-xl text-sm" autocomplete="email"/>
          </div>
          <div>
            <label class="block text-sm text-gray-400 mb-1">Contraseña</label>
            <input id="login-pass" type="password" placeholder="••••••••" class="w-full px-4 py-3 rounded-xl text-sm" autocomplete="current-password"/>
          </div>
          <button id="login-btn" class="w-full py-3 rounded-xl font-bold text-white text-base transition active:scale-95 flex items-center justify-center gap-2" style="background:#E65C00;">
            Ingresar
          </button>
        </div>
        <p class="text-center text-gray-600 text-xs mt-8">MVP · Solo uso interno FerCarros</p>
      </div>
    </div>`;
}

function attachLoginEvents() {
  const btn = document.getElementById('login-btn');
  const errDiv = document.getElementById('login-error');

  async function doLogin() {
    const email = document.getElementById('login-email').value;
    const pass  = document.getElementById('login-pass').value;
    if (!email || !pass) { errDiv.textContent = 'Ingresa correo y contraseña.'; errDiv.classList.remove('hidden'); return; }

    btn.innerHTML = '<svg class="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="white" stroke-width="4"/><path class="opacity-75" fill="white" d="M4 12a8 8 0 018-8v8z"/></svg> Ingresando…';
    btn.disabled = true;

    const { data, error } = await dbLogin(email, pass);
    if (error || !data) {
      errDiv.textContent = 'Correo o contraseña incorrectos.';
      errDiv.classList.remove('hidden');
      btn.innerHTML = 'Ingresar';
      btn.disabled = false;
      return;
    }
    errDiv.classList.add('hidden');
    state.currentUser = data;
    saveSession(data);
    await loadSolicitudes();
    navigate('dashboard');
  }

  btn.addEventListener('click', doLogin);
  document.getElementById('login-pass').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
}

function doLogout() {
  state.currentUser = null;
  state.solicitudes = [];
  clearSession();
  state.view = 'login';
  render();
}

// ── Data loading ───────────────────────────────────────────────────────────
async function loadSolicitudes() {
  const { data, error } = await dbGetSolicitudes();
  if (!error) state.solicitudes = data || [];
}

// ── DASHBOARD ──────────────────────────────────────────────────────────────
function renderDashboard() {
  const isAdmin = state.currentUser.role === 'admin';
  const visible = isAdmin
    ? state.solicitudes
    : state.solicitudes.filter(s => s.created_by === state.currentUser.id);

  const totalPending  = state.solicitudes.filter(s => s.status === 'pendiente').length;
  const visibleUrgent = visible.filter(s => s.urgent && s.status === 'pendiente').length;

  let filtered = [...visible];
  if (state.filters.status !== 'all') filtered = filtered.filter(s => s.status === state.filters.status);
  if (state.filters.urgent === 'yes') filtered = filtered.filter(s => s.urgent);
  if (state.filters.search) {
    const q = state.filters.search.toLowerCase();
    filtered = filtered.filter(s => s.product_name.toLowerCase().includes(q));
  }

  return `
    <div class="space-y-4">
      <div class="grid grid-cols-2 gap-3">
        <div class="rounded-xl p-4 border border-gray-800 bg-gray-900">
          <p class="text-xs text-gray-400 uppercase tracking-wide">Pendientes</p>
          <p class="text-3xl font-black mt-1" style="color:#E65C00;">${isAdmin ? totalPending : visible.filter(s=>s.status==='pendiente').length}</p>
        </div>
        <div class="rounded-xl p-4 border border-gray-800 bg-gray-900">
          <p class="text-xs text-gray-400 uppercase tracking-wide">Urgentes</p>
          <p class="text-3xl font-black mt-1" style="color:#7FBF00;">${visibleUrgent}</p>
        </div>
      </div>
      <div class="space-y-2">
        <input id="f-search" type="text" placeholder="Buscar producto…" value="${state.filters.search}" class="w-full px-4 py-2.5 rounded-xl text-sm"/>
        <div class="flex gap-2 overflow-x-auto pb-1">
          ${['all','pendiente','en_proceso','comprado','cerrado'].map(s => {
            const lbl = {all:'Todos',pendiente:'Pendiente',en_proceso:'En proceso',comprado:'Comprado',cerrado:'Cerrado'}[s];
            const active = state.filters.status === s;
            return `<button data-status="${s}" class="filter-btn shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${active?'border-naranja text-naranja':'border-gray-700 text-gray-400'}">${lbl}</button>`;
          }).join('')}
          <button id="urgent-btn" data-urgent="${state.filters.urgent==='yes'?'all':'yes'}"
            class="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${state.filters.urgent==='yes'?'border-naranja text-naranja':'border-gray-700 text-gray-400'}">
            🔥 Urgentes
          </button>
        </div>
      </div>
      <div class="space-y-3">
        ${filtered.length === 0
          ? `<div class="text-center text-gray-500 py-16">
               <svg class="mx-auto mb-3 opacity-40" width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
               <p class="text-sm">No hay solicitudes</p>
             </div>`
          : filtered.map(s => {
              const creator = s.creator?.name || 'Desconocido';
              return `
                <button onclick="navigate('detail','${s.id}')" class="w-full text-left bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-xl p-4 transition block">
                  <div class="flex items-start justify-between gap-2 mb-2">
                    <div class="flex items-center gap-2 flex-1 min-w-0">
                      ${s.urgent?`<span class="shrink-0 text-xs font-bold px-2 py-0.5 rounded-full bg-naranja text-white">🔥 URGENTE</span>`:''}
                      <span class="font-semibold text-sm truncate">${s.product_name}</span>
                    </div>
                    <span class="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full badge-${s.status} text-white">${STATUS_LABELS[s.status]}</span>
                  </div>
                  <div class="flex items-center justify-between text-xs text-gray-500">
                    <span>${isAdmin ? creator + ' · ' : ''}${s.quantity} und.</span>
                    <span>${formatDateShort(s.created_at)}</span>
                  </div>
                  ${s.note?`<p class="mt-1.5 text-xs text-gray-500 truncate">${s.note}</p>`:''}
                </button>`;
            }).join('')}
      </div>
    </div>`;
}

// ── NEW REQUEST ────────────────────────────────────────────────────────────
function renderNew() {
  return `
    <div class="space-y-5 fade-in">
      <p class="text-gray-400 text-sm">Registra un producto que se ha agotado.</p>
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-semibold mb-1.5">Producto <span class="text-naranja">*</span></label>
          <input id="n-product" type="text" placeholder="Ej: Llave 10mm, tornillos 1/4…" class="w-full px-4 py-3 rounded-xl text-sm"/>
        </div>
        <div>
          <label class="block text-sm font-semibold mb-1.5">Cantidad sugerida <span class="text-naranja">*</span></label>
          <input id="n-qty" type="number" min="1" placeholder="Ej: 10" class="w-full px-4 py-3 rounded-xl text-sm"/>
        </div>
        <div>
          <label class="block text-sm font-semibold mb-1.5">Nota opcional</label>
          <textarea id="n-note" rows="2" placeholder="Proveedor, marca específica…" class="w-full px-4 py-3 rounded-xl text-sm resize-none"></textarea>
        </div>
        <label class="flex items-center gap-3 cursor-pointer select-none">
          <div class="relative">
            <input id="n-urgent" type="checkbox" class="sr-only peer"/>
            <div class="w-11 h-6 bg-gray-700 peer-checked:bg-naranja rounded-full transition"></div>
            <div class="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition peer-checked:translate-x-5"></div>
          </div>
          <div>
            <p class="text-sm font-semibold">Marcar como urgente</p>
            <p class="text-xs text-gray-500">Se resalta en naranja para el admin</p>
          </div>
        </label>
      </div>
      <button id="save-btn" class="w-full py-4 rounded-xl font-bold text-white text-base active:scale-95 transition flex items-center justify-center gap-2" style="background:#E65C00;">
        Guardar solicitud
      </button>
    </div>`;
}

// ── DETAIL ─────────────────────────────────────────────────────────────────
function renderDetail() {
  const s = state.solicitudes.find(x => x.id === state.selectedId);
  if (!s) return `<div class="text-center py-16 text-gray-500">
    <p class="text-sm">Solicitud no encontrada.</p>
    <button onclick="navigate('dashboard')" class="mt-4 text-naranja text-sm">← Volver</button>
  </div>`;

  const creator  = s.creator?.name || 'Desconocido';
  const isAdmin  = state.currentUser.role === 'admin';
  const nextStatus = STATUS_NEXT[s.status];
  const logLoaded = state.currentLog.length > 0 || s.status === 'pendiente';

  return `
    <div class="space-y-5 fade-in">
      <div class="bg-gray-900 rounded-xl p-4 border border-gray-800">
        <div class="flex items-center gap-2 mb-1">
          ${s.urgent?`<span class="text-xs font-bold px-2 py-0.5 rounded-full bg-naranja text-white">🔥 URGENTE</span>`:''}
          <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full badge-${s.status} text-white">${STATUS_LABELS[s.status]}</span>
        </div>
        <h2 class="text-xl font-bold mt-2">${s.product_name}</h2>
        <div class="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div><p class="text-gray-500 text-xs uppercase tracking-wide">Cantidad</p><p class="font-semibold mt-0.5">${s.quantity} unidades</p></div>
          <div><p class="text-gray-500 text-xs uppercase tracking-wide">Reportado por</p><p class="font-semibold mt-0.5">${creator}</p></div>
          <div class="col-span-2"><p class="text-gray-500 text-xs uppercase tracking-wide">Fecha</p><p class="font-semibold mt-0.5">${formatDate(s.created_at)}</p></div>
          ${s.note?`<div class="col-span-2"><p class="text-gray-500 text-xs uppercase tracking-wide">Nota</p><p class="font-semibold mt-0.5">${s.note}</p></div>`:''}
        </div>
      </div>

      ${isAdmin && nextStatus ? `
        <div class="bg-gray-900 rounded-xl p-4 border border-gray-800 space-y-3">
          <p class="text-sm font-semibold text-gray-300">Gestionar solicitud</p>
          <div>
            <label class="block text-xs text-gray-400 mb-1">Comentario interno (opcional)</label>
            <textarea id="admin-comment" rows="2" placeholder="Precio cotizado, proveedor, info adicional…" class="w-full px-3 py-2 rounded-lg text-sm resize-none"></textarea>
          </div>
          <button id="next-status-btn" data-next="${nextStatus}" data-current="${s.status}"
            class="w-full py-3 rounded-xl font-bold text-sm active:scale-95 transition text-white ${nextStatus==='cerrado'?'bg-gray-700':'bg-naranja'}"
            style="${nextStatus!=='cerrado'?'background:#E65C00;':''}">
            ${STATUS_NEXT_LABEL[nextStatus]}
          </button>
        </div>` : ''}

      <div class="bg-gray-900 rounded-xl p-4 border border-gray-800">
        <p class="text-sm font-semibold text-gray-300 mb-3">Historial</p>
        ${state.currentLog.length === 0
          ? `<div class="text-center py-4"><div class="w-5 h-5 border-2 border-naranja border-t-transparent rounded-full animate-spin mx-auto"></div></div>`
          : `<div class="space-y-3">
               ${[...state.currentLog].reverse().map(entry => `
                 <div class="flex gap-3">
                   <div class="shrink-0 w-2 h-2 rounded-full mt-1.5 badge-${entry.new_status}"></div>
                   <div class="flex-1 min-w-0">
                     <div class="flex items-center justify-between gap-2">
                       <span class="text-xs font-semibold">${STATUS_LABELS[entry.new_status]}</span>
                       <span class="text-xs text-gray-500 shrink-0">${formatDateShort(entry.changed_at)}</span>
                     </div>
                     <p class="text-xs text-gray-400">${entry.changer?.name || 'Desconocido'}</p>
                     ${entry.comment?`<p class="text-xs text-gray-300 mt-0.5 italic">"${entry.comment}"</p>`:''}
                   </div>
                 </div>`).join('')}
             </div>`}
      </div>
    </div>`;
}

// ── USERS ──────────────────────────────────────────────────────────────────
function renderUsers() {
  if (state.currentUser.role !== 'admin') return '<p class="text-gray-500">Acceso denegado.</p>';
  const users = state.dbUsers;

  return `
    <div class="space-y-4 fade-in">
      <p class="text-gray-400 text-sm">Gestión de los 4 usuarios del equipo.</p>
      ${users.length === 0
        ? `<div class="text-center py-8"><div class="w-6 h-6 border-2 border-naranja border-t-transparent rounded-full animate-spin mx-auto"></div></div>`
        : `<div class="space-y-3">
             ${users.map(u => `
               <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
                 <div class="flex items-center gap-3">
                   <div class="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
                     style="background:${u.role==='admin'?'#E65C00':'#2D2D2D'};">
                     ${u.name.charAt(0)}
                   </div>
                   <div class="flex-1 min-w-0">
                     <div class="flex items-center gap-2">
                       <p class="font-semibold text-sm">${u.name}</p>
                       ${!u.active?'<span class="text-xs text-red-400 font-semibold">Inactivo</span>':''}
                     </div>
                     <p class="text-xs text-gray-400">${u.email}</p>
                   </div>
                   <span class="text-xs px-2 py-0.5 rounded-full font-semibold ${u.role==='admin'?'text-naranja border border-naranja':'text-gray-400 border border-gray-700'}">
                     ${u.role==='admin'?'Admin':'Vendedor'}
                   </span>
                 </div>
                 ${u.id !== state.currentUser.id ? `
                   <div class="mt-3 flex gap-2">
                     <button onclick="toggleUser('${u.id}',${u.active})" class="flex-1 py-2 rounded-lg text-xs font-semibold border transition
                       ${u.active?'border-red-800 text-red-400 hover:bg-red-900':'border-verde text-verde hover:bg-green-900'}">
                       ${u.active?'Desactivar':'Activar'}
                     </button>
                     <button class="flex-1 py-2 rounded-lg text-xs font-semibold border border-gray-700 text-gray-400" disabled title="Próximamente">
                       Resetear clave
                     </button>
                   </div>` : `<p class="mt-2 text-xs text-gray-600 text-center">Tu cuenta</p>`}
               </div>`).join('')}
           </div>`}
      <div class="rounded-xl border border-dashed border-gray-700 p-4 text-center text-sm text-gray-500">
        Crear nuevos usuarios disponible en v1.1
      </div>
    </div>`;
}

// ── Event attachment ───────────────────────────────────────────────────────
function attachViewEvents() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => { state.filters.status = btn.dataset.status; render(); });
  });

  const urgentBtn = document.getElementById('urgent-btn');
  if (urgentBtn) urgentBtn.addEventListener('click', () => { state.filters.urgent = urgentBtn.dataset.urgent; render(); });

  const searchInput = document.getElementById('f-search');
  if (searchInput) searchInput.addEventListener('input', () => { state.filters.search = searchInput.value; render(); });

  const saveBtn = document.getElementById('save-btn');
  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      const product = document.getElementById('n-product').value.trim();
      const qty     = parseInt(document.getElementById('n-qty').value, 10);
      const note    = document.getElementById('n-note').value.trim();
      const urgent  = document.getElementById('n-urgent').checked;

      if (!product) { showToast('Ingresa el nombre del producto.', 'error'); return; }
      if (!qty || qty < 1) { showToast('Ingresa una cantidad válida.', 'error'); return; }

      saveBtn.innerHTML = '<svg class="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="white" stroke-width="4"/><path class="opacity-75" fill="white" d="M4 12a8 8 0 018-8v8z"/></svg> Guardando…';
      saveBtn.disabled = true;

      const { data, error } = await dbCreateSolicitud({
        product_name: product, quantity: qty, note, urgent,
        created_by: state.currentUser.id,
      });

      if (error) {
        showToast('Error al guardar. Intenta de nuevo.', 'error');
        saveBtn.innerHTML = 'Guardar solicitud';
        saveBtn.disabled = false;
        return;
      }

      // Also insert initial log entry
      await db.from('solicitudes_log').insert({
        solicitud_id: data.id, changed_by: state.currentUser.id,
        old_status: null, new_status: 'pendiente', comment: '',
      });

      await loadSolicitudes();
      showToast('✓ Solicitud registrada correctamente.');
      navigate('dashboard');
    });
  }

  const nextBtn = document.getElementById('next-status-btn');
  if (nextBtn) {
    nextBtn.addEventListener('click', async () => {
      const nextStatus = nextBtn.dataset.next;
      const oldStatus  = nextBtn.dataset.current;
      const comment    = document.getElementById('admin-comment')?.value.trim() || '';
      const s = state.solicitudes.find(x => x.id === state.selectedId);
      if (!s) return;

      nextBtn.innerHTML = '<svg class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="white" stroke-width="4"/><path class="opacity-75" fill="white" d="M4 12a8 8 0 018-8v8z"/></svg>';
      nextBtn.disabled = true;

      const { error } = await dbUpdateStatus(s.id, nextStatus, state.currentUser.id, comment, oldStatus);
      if (error) { showToast('Error al actualizar. Intenta de nuevo.', 'error'); return; }

      await loadSolicitudes();
      const { data: logData } = await dbGetLog(s.id);
      state.currentLog = logData || [];
      showToast(`Estado actualizado a "${STATUS_LABELS[nextStatus]}"`);
      render();
    });
  }
}

async function toggleUser(id, currentActive) {
  const { error } = await dbToggleUser(id, !currentActive);
  if (error) { showToast('Error al actualizar usuario.', 'error'); return; }
  const { data } = await dbGetUsers();
  state.dbUsers = data || [];
  await loadSolicitudes();
  showToast(!currentActive ? 'Usuario activado.' : 'Usuario desactivado.');
  render();
}

// ── Init ───────────────────────────────────────────────────────────────────
async function init() {
  loadSession();
  if (state.currentUser) {
    await loadSolicitudes();
    state.view = 'dashboard';
  } else {
    state.view = 'login';
  }
  render();
}

init();
