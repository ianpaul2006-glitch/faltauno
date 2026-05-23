// ── Supabase client ────────────────────────────────────────────────────────
const SUPABASE_URL = 'https://tgarnfstbwovkbtdjasd.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRnYXJuZnN0YndvdmtidGRqYXNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk1NTA3NDAsImV4cCI6MjA5NTEyNjc0MH0.KorQjFfVWEU-CIQkCm9pr-XpyYBngMuNO2SNOuF5FDc';

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── Auth ───────────────────────────────────────────────────────────────────

async function dbLogin(email, password) {
  const { data, error } = await db
    .from('users')
    .select('id, name, email, role, active')
    .eq('email', email.toLowerCase().trim())
    .eq('password', password)
    .eq('active', true)
    .single();
  return { data, error };
}

// ── Solicitudes ────────────────────────────────────────────────────────────

async function dbGetSolicitudes() {
  const { data, error } = await db
    .from('solicitudes')
    .select('*, creator:users!created_by(id, name)')
    .order('created_at', { ascending: false });
  return { data, error };
}

async function dbCreateSolicitud({ product_name, quantity, note, urgent, created_by }) {
  const { data, error } = await db
    .from('solicitudes')
    .insert({ product_name, quantity, note, urgent, created_by, status: 'pendiente' })
    .select('*, creator:users!created_by(id, name)')
    .single();
  return { data, error };
}

async function dbUpdateStatus(id, new_status, changed_by, comment, old_status) {
  const [upd, log] = await Promise.all([
    db.from('solicitudes').update({ status: new_status }).eq('id', id).select().single(),
    db.from('solicitudes_log').insert({ solicitud_id: id, changed_by, old_status, new_status, comment }).select().single(),
  ]);
  return { error: upd.error || log.error };
}

// ── Log ────────────────────────────────────────────────────────────────────

async function dbGetLog(solicitudId) {
  const { data, error } = await db
    .from('solicitudes_log')
    .select('*, changer:users!changed_by(name)')
    .eq('solicitud_id', solicitudId)
    .order('changed_at', { ascending: true });
  return { data, error };
}

// ── Users (admin) ──────────────────────────────────────────────────────────

async function dbGetUsers() {
  const { data, error } = await db
    .from('users')
    .select('id, name, email, role, active')
    .order('role');
  return { data, error };
}

async function dbToggleUser(id, active) {
  const { error } = await db.from('users').update({ active }).eq('id', id);
  return { error };
}

// ── Helpers ────────────────────────────────────────────────────────────────

const STATUS_LABELS = {
  pendiente:  'Pendiente',
  en_proceso: 'En proceso',
  comprado:   'Comprado',
  cerrado:    'Cerrado',
};

const STATUS_NEXT = {
  pendiente:  'en_proceso',
  en_proceso: 'comprado',
  comprado:   'cerrado',
  cerrado:    null,
};

const STATUS_NEXT_LABEL = {
  en_proceso: 'Marcar En proceso',
  comprado:   'Marcar Comprado',
  cerrado:    'Cerrar solicitud',
};

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }) +
         ' ' + d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
}

function formatDateShort(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const diffMin = Math.floor((Date.now() - d) / 60000);
  if (diffMin < 1)  return 'ahora';
  if (diffMin < 60) return `hace ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24)   return `hace ${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  if (diffD === 1)  return 'ayer';
  if (diffD < 7)    return `hace ${diffD} días`;
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
}
