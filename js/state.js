const SUPABASE_URL = "https://zbsigeeywciqguftounw.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_KEjgQ3srsoxMM-0MNEaRmQ_dMGARYBP";
const LOCAL_KEY_BASE = "natacion_12_semanas_plan_v1";

let supabaseClient = null;
let currentUser = null;
let realtimeChannel = null;
let ov = {};
let sessions = [];
let results = [];
let templates = [];
let pullups = [];
let persistTimer = null;
let isPersisting = false;

function configured() {
  return SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("PEGA_AQUI") && SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.includes("PEGA_AQUI");
}

/* Clave de localStorage por usuario (evita mezclar cuentas) */
function localKey() {
  return currentUser ? `${LOCAL_KEY_BASE}_${currentUser.id}` : LOCAL_KEY_BASE;
}

/* ---------- Serialización del plan ---------- */
function packPlan() {
  return { overrides: ov, sessions, results, templates,pullups };
}

function unpackPlan(plan) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) {
    return { overrides: {}, sessions: [], results: [], templates: [], pullups: [] };
  }
  const hasNewShape = ('overrides' in plan) || ('sessions' in plan) || ('results' in plan) || ('templates' in plan) || ('pullups' in plan);
  if (!hasNewShape) {
    return { overrides: plan, sessions: [], results: [], templates: [], pullups: [] };
  }
  return {
    overrides: (plan.overrides && typeof plan.overrides === 'object' && !Array.isArray(plan.overrides)) ? plan.overrides : {},
    sessions: Array.isArray(plan.sessions) ? plan.sessions : [],
    results: Array.isArray(plan.results) ? plan.results : [],
    templates: Array.isArray(plan.templates) ? plan.templates : []
  };
}

/* ---------- Persistencia local ---------- */
function localSave() {
  try {
    localStorage.setItem(localKey(), JSON.stringify(packPlan()));
  } catch (e) {
    if (typeof st === 'function') st('No se pudo guardar en este dispositivo');
  }
}

function localLoad() {
  try {
    const raw = localStorage.getItem(localKey());
    if (!raw) {
      ov = {};
      sessions = [];
      results = [];
      templates = [];
      return;
    }
    const parsed = JSON.parse(raw);
    const { overrides, sessions: s, results: r, templates: t, pullups: p } = unpackPlan(parsed);
    ov = overrides;
    sessions = s;
    results = r;
    templates = t;
    pullups = p;
  } catch (e) {
    ov = {};
    sessions = [];
    results = [];
    templates = [];
  }
}

/* ---------- Auth + sync ---------- */
async function initSupabaseAuth(onAuthChange) {
  localLoad();
  if (!configured() || !window.supabase) {
    if (typeof setAuthMessage === 'function') {
      setAuthMessage('No se pudo conectar con el servicio de cuentas. Comprueba la configuración de Supabase.');
    }
    return;
  }
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) {
    if (typeof setAuthMessage === 'function') setAuthMessage('No se pudo comprobar la sesión: ' + error.message);
    return;
  }
  const session = data.session;
  if (session) {
    currentUser = session.user;
    localLoad(); // recargar con el user_id ya conocido
    if (typeof onAuthChange === 'function') onAuthChange(currentUser);
    await pullCloud();
    subscribeRealtime(onAuthChange);
  } else {
    currentUser = null;
    if (typeof onAuthChange === 'function') onAuthChange(null);
  }
  supabaseClient.auth.onAuthStateChange(async (_event, newSession) => {
    if (newSession && (!currentUser || currentUser.id !== newSession.user.id)) {
      currentUser = newSession.user;
      localLoad(); // recargar con el nuevo user_id
      if (typeof onAuthChange === 'function') onAuthChange(currentUser);
      await pullCloud();
      subscribeRealtime(onAuthChange);
    } else if (!newSession) {
      currentUser = null;
      if (typeof onAuthChange === 'function') onAuthChange(null);
      if (realtimeChannel) {
        supabaseClient.removeChannel(realtimeChannel);
        realtimeChannel = null;
      }
    }
  });
}

async function pullCloud() {
  if (!supabaseClient || !currentUser) return;
  const { data, error } = await supabaseClient.from('swim_plans').select('plan').eq('user_id', currentUser.id).maybeSingle();
  if (error) {
    if (typeof st === 'function') st('No se pudo cargar la nube. Se conserva la copia local.');
    return;
  }
  if (data && data.plan && typeof data.plan === 'object') {
    const { overrides, sessions: s, results: r, templates: t, pullups: p } = unpackPlan(data.plan);
    ov = overrides;
    sessions = s;
    results = r;
    templates = t;
    pullups = p;
    localSave();
    if (typeof render === 'function') render();
    if (typeof renderTemplates === 'function') renderTemplates();
    if (typeof st === 'function') st('Planificación sincronizada con la nube');
  } else {
    await persist();
  }
}

async function persist() {
  localSave();
  if (!supabaseClient || !currentUser) {
    if (typeof st === 'function') st('Guardado en este dispositivo. Inicia sesión para sincronizar con la nube.');
    return;
  }
  if (typeof st === 'function') st('Guardando en la nube…');
  clearTimeout(persistTimer);
  persistTimer = setTimeout(async () => {
    isPersisting = true;
    const { error } = await supabaseClient.from('swim_plans').upsert({
      user_id: currentUser.id,
      plan: packPlan(),
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });
    if (typeof st === 'function') {
      st(error ? 'Error al sincronizar. Tus cambios siguen guardados en este dispositivo.' : 'Guardado y sincronizado');
    }
    setTimeout(() => { isPersisting = false; }, 1500);
  }, 500);
}

function subscribeRealtime(onAuthChange) {
  if (!supabaseClient || !currentUser) return;
  if (realtimeChannel) supabaseClient.removeChannel(realtimeChannel);
  realtimeChannel = supabaseClient.channel('swim-plan-' + currentUser.id).on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'swim_plans',
    filter: 'user_id=eq.' + currentUser.id
  }, payload => {
    if (isPersisting) return; // ignorar el eco de nuestro propio persist()
    const incoming = payload.new && payload.new.plan;
    if (!incoming) return;
    const { overrides, sessions: s, results: r, templates: t, pullups: p } = unpackPlan(incoming);
    ov = overrides;
    sessions = s;
    results = r;
    templates = t;
    pullups = p;
    localSave();
    if (typeof render === 'function') render();
    if (typeof renderTemplates === 'function') renderTemplates();
    if (typeof st === 'function') st('Cambios recibidos desde otro dispositivo');
  }).subscribe();
}

async function signUpUser(email, password) {
  if (!supabaseClient) return { error: { message: 'Supabase no inicializado' } };
  return await supabaseClient.auth.signUp({ email, password });
}

async function signInUser(email, password) {
  if (!supabaseClient) return { error: { message: 'Supabase no inicializado' } };
  return await supabaseClient.auth.signInWithPassword({ email, password });
}

async function signOutUser() {
  if (!supabaseClient) return;
  const { error } = await supabaseClient.auth.signOut();
  if (!error) {
    if (realtimeChannel) await supabaseClient.removeChannel(realtimeChannel);
    realtimeChannel = null;
    currentUser = null;
  }
  return error;
}