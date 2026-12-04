/* ============ Calendario — Fase 2A ============ */
/* Render por meses/semanas. Lee overrides (legacy) + sessions (vacío).
   No edita nada todavía. */

const CAL_START = new Date(2026, 10, 30); // 30 nov 2026, lunes
const DAY_MS = 86400000;

// Normaliza a medianoche local
const md = d => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
const sameDay = (a,b) => md(a).getTime() === md(b).getTime();
const fmtDayShort = d => d.toLocaleDateString('es-ES',{day:'numeric',month:'short'});
const fmtMonthYear = d => d.toLocaleDateString('es-ES',{month:'long',year:'numeric'});
const fmtWeekday = d => d.toLocaleDateString('es-ES',{weekday:'long'});
const fmtFull = d => d.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});

const WD = ['L','M','X','J','V','S','D'];
const WD_FULL = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];

const esc = x => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const tot = s => (s && Array.isArray(s[1])) ? s[1].reduce((a,i)=>a+(+i[2]||0),0) : 0;

// Fecha "virtual" de un override legacy: semana w, día d (0=lun,1=mié,2=vie)
function overrideDate(w,d){
  const x = new Date(CAL_START);
  x.setDate(x.getDate() + w*7 + d*2);
  return md(x);
}

// Índice de overrides por fecha (YYYY-MM-DD)
function buildOverridesIndex(){
  const idx = {};
  // 1) Base: todas las sesiones de W (plan por defecto, 12 semanas × 3 días)
  if (typeof W !== 'undefined' && Array.isArray(W)){
    W.forEach((week, w) => {
      week.forEach((s, d) => {
        if (!s) return;
        const date = overrideDate(w, d);
        const k = date.toISOString().slice(0,10);
        if (!idx[k]) idx[k] = [];
        idx[k].push({ kind:'default', w, d, title: s[0], blocks: s[1] || [] });
      });
    });
  }
  // 2) Overrides del usuario: sustituyen al default en la misma fecha
  if (typeof ov === 'object' && ov){
    Object.keys(ov).forEach(key => {
      const [w,d] = key.split('-').map(Number);
      if (isNaN(w) || isNaN(d)) return;
      const date = overrideDate(w,d);
      const k = date.toISOString().slice(0,10);
      if (!idx[k]) idx[k] = [];
      // quitar el default que coincida con esta misma (w,d)
      idx[k] = idx[k].filter(x => !(x.kind === 'default' && x.w === w && x.d === d));
      const o = ov[key];
      idx[k].push({ kind:'override', key, w, d, title: o.t || 'Sesión', blocks: o.p || [] });
    });
  }
  return idx;
}

// Índice de sessions nuevas por fecha
function buildSessionsIndex(){
  const idx = {};
  if (!Array.isArray(sessions)) return idx;
  sessions.forEach(s => {
    if (!s || !s.date) return;
    const k = String(s.date).slice(0,10);
    if (!idx[k]) idx[k] = [];
    idx[k].push(Object.assign({ kind:'session' }, s));
  });
  return idx;
}

// Clasifica una sesión en intensidad (monocromo turquesa)
function intensityOf(s){
  const t = (s.title || '').toLowerCase();
  if (t.includes('test') || t.includes('competici') || t.includes('activación')) return 'is-test';
  if (t.includes('usrpt') || t.includes('sprint') || t.includes('mariposa')) return 'is-intense';
  if (t.includes('lactato') || t.includes('tolerancia') || t.includes('resistida')) return 'is-mid';
  return 'is-easy';
}

// Estado
let calCursor = md(new Date());  // fecha visible (día 1 del mes o lunes de la semana)
let calView = 'month';           // 'month' | 'week'
let calSelected = null;          // { date: 'YYYY-MM-DD', sessionIdx: n } o null

const $ = id => document.getElementById(id);

function setCalTitle(text){ const el=$('calTitle'); if (el) el.textContent = text; }

function startOfWeek(d){
  const x = md(d);
  const dow = (x.getDay() + 6) % 7; // lunes=0
  x.setDate(x.getDate() - dow);
  return x;
}
function startOfMonth(d){ const x = md(d); x.setDate(1); return x; }
function endOfMonth(d){ const x = startOfMonth(d); x.setMonth(x.getMonth()+1); x.setDate(0); return x; }

function renderCalendar(){
  const grid = $('calGrid');
  if (!grid) return;
  const ovIdx = buildOverridesIndex();
  const seIdx = buildSessionsIndex();
  const today = md(new Date());

  grid.className = 'cal-grid' + (calView === 'week' ? ' is-week' : '');
  grid.innerHTML = '';

  // Cabecera días de la semana
  WD.forEach((w,i) => {
    const h = document.createElement('div');
    h.className = 'cal-weekday';
    h.textContent = w;
    grid.appendChild(h);
  });

  let days = [];
  if (calView === 'month'){
    const first = startOfMonth(calCursor);
    const last = endOfMonth(calCursor);
    const gridStart = startOfWeek(first);
    const gridEnd = new Date(last);
    // completar hasta domingo
    const dowEnd = (gridEnd.getDay()+6)%7;
    gridEnd.setDate(gridEnd.getDate() + (6-dowEnd));
    for (let d = new Date(gridStart); d <= gridEnd; d.setDate(d.getDate()+1)){
      days.push(md(d));
    }
    setCalTitle(fmtMonthYear(calCursor));
  } else {
    const ws = startOfWeek(calCursor);
    for (let i=0;i<7;i++){
      const d = new Date(ws); d.setDate(d.getDate()+i);
      days.push(md(d));
    }
    const we = days[6];
    setCalTitle(fmtDayShort(days[0]) + ' – ' + fmtDayShort(we) + ' ' + we.getFullYear());
  }

  const monthRef = startOfMonth(calCursor).getMonth();

  days.forEach(d => {
    const k = d.toISOString().slice(0,10);
    const items = [].concat(ovIdx[k]||[], seIdx[k]||[]);
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'cal-cell';
    if (calView === 'month' && d.getMonth() !== monthRef) cell.classList.add('is-out');
    if (+d < +today) cell.classList.add('is-past');
    if (sameDay(d, today)) cell.classList.add('is-today');
    if (items.length) cell.classList.add('has-sessions');

    const num = d.getDate();
    const numHtml = `<div class="cal-daynum"><span class="cal-num">${num}</span></div>`;

    if (calView === 'month'){
      let pills = '';
      const max = 3;
      items.slice(0,max).forEach((s, i) => {
        const cls = 'cal-pill ' + intensityOf(s);
        const m = tot(s.blocks ? [s.title, s.blocks] : null) || (s.blocks||[]).reduce((a,b)=>a+(+b[2]||0),0);
        pills += `<span class="${cls}"><span class="cal-pill-title">${esc(s.title)}</span><span class="cal-pill-meta">${m} m</span></span>`;
      });
      if (items.length > max) pills += `<span class="cal-more">+${items.length-max} más</span>`;
      cell.innerHTML = numHtml + pills;
    } else {
      // vista semana: una pill por sesión
      let pills = '';
      items.forEach(s => {
        const cls = 'cal-pill ' + intensityOf(s);
        const m = (s.blocks||[]).reduce((a,b)=>a+(+b[2]||0),0);
        pills += `<span class="${cls}"><span class="cal-pill-title">${esc(s.title)}</span><span class="cal-pill-meta">${m} m</span></span>`;
      });
      cell.innerHTML = numHtml + (pills || '<span class="cal-pill-meta">Sin sesiones</span>');
    }

    cell.addEventListener('click', () => openDay(d, items));
    grid.appendChild(cell);
  });

  // Hint inferior
  const hint = $('calHint');
  if (hint){
    if (days.length && !Object.keys(ovIdx).length && !Object.keys(seIdx).length){
      hint.textContent = 'No hay sesiones en este periodo. Cuando crees sesiones aparecerán aquí.';
    } else {
      hint.textContent = 'Clic en un día para ver el detalle. Clic en una sesión para abrirla.';
    }
  }
}

function openDay(date, items){
  if (!items || !items.length){
    // día vacío: feedback simple
    const hint = $('calHint');
    if (hint) hint.textContent = 'Día sin sesiones: ' + fmtFull(date) + '. La creación de sesiones llega en la Fase 2B.';
    return;
  }
  // abrir drawer con la primera sesión (o lista si hay varias)
  openDrawer(date, items);
}

function openDrawer(date, items){
  closeDrawer();
  const backdrop = document.createElement('div');
  backdrop.className = 'cal-backdrop';
  backdrop.addEventListener('click', closeDrawer);

  const drawer = document.createElement('aside');
  drawer.className = 'cal-drawer';
  drawer.setAttribute('role','dialog');
  drawer.setAttribute('aria-modal','true');

  const first = items[0];
  const blocks = (first.blocks||[]);
  const totalM = blocks.reduce((a,b)=>a+(+b[2]||0),0);

  let html = `
    <div class="cal-drawer-head">
      <div>
        <div class="cal-drawer-date">${esc(fmtFull(date))}</div>
        <h3 class="cal-drawer-title">${esc(first.title)}</h3>
        <div class="cal-drawer-meta"><span>${totalM} m</span><span>·</span><span>${esc(intensityLabel(first))}</span></div>
      </div>
      <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
    </div>
    <div class="cal-drawer-body">
  `;

  blocks.forEach(b => {
    html += `<div class="cal-block"><b>${esc(b[0])}<span class="cal-block-m">${b[2]||0} m</span></b><p>${esc(b[1]||'')}</p></div>`;
  });

  if (items.length > 1){
    html += `<div class="cal-note"><strong>Más sesiones ese día:</strong> ${items.slice(1).map(x=>esc(x.title)).join(' · ')}</div>`;
  }

  const why = (typeof WHY !== 'undefined' && WHY[first.w] && first.d !== undefined) ? WHY[Math.floor(first.w/4)] : null;
  if (why){
    html += `<div class="cal-note"><strong>Por qué:</strong> ${esc(why[0])}</div>`;
  }
  if (typeof REG !== 'undefined' && first.d !== undefined && REG[first.d]){
    html += `<div class="cal-note"><strong>Registra:</strong> ${esc(REG[first.d])}</div>`;
  }

  html += `
    </div>
    <div class="cal-drawer-actions">
      <button type="button" disabled>Editar (2B)</button>
      <button type="button" disabled>Duplicar (2B)</button>
    </div>
  `;

  drawer.innerHTML = html;
  drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);

  document.body.appendChild(backdrop);
  document.body.appendChild(drawer);
  requestAnimationFrame(() => { backdrop.classList.add('open'); drawer.classList.add('open'); });
  document.addEventListener('keydown', onDrawerKey);
}

function intensityLabel(s){
  const cls = intensityOf(s);
  if (cls === 'is-test') return 'Test / competición';
  if (cls === 'is-intense') return 'Intenso';
  if (cls === 'is-mid') return 'Medio';
  return 'Suave';
}

function closeDrawer(){
  const b = document.querySelector('.cal-backdrop');
  const d = document.querySelector('.cal-drawer');
  if (b){ b.classList.remove('open'); setTimeout(()=>b.remove(), 200); }
  if (d){ d.classList.remove('open'); setTimeout(()=>d.remove(), 220); }
  document.removeEventListener('keydown', onDrawerKey);
}

function onDrawerKey(e){ if (e.key === 'Escape') closeDrawer(); }

function stepCalendar(dir){
  if (calView === 'month'){
    const x = new Date(calCursor);
    x.setMonth(x.getMonth() + dir);
    calCursor = x;
  } else {
    const x = new Date(calCursor);
    x.setDate(x.getDate() + dir*7);
    calCursor = x;
  }
  renderCalendar();
}

function goToday(){
  calCursor = md(new Date());
  renderCalendar();
}

function setView(v){
  calView = v === 'week' ? 'week' : 'month';
  document.querySelectorAll('.cal-view-btn').forEach(b => b.classList.toggle('active', b.dataset.view === calView));
  renderCalendar();
}

function initCalendar(){
  const prev = $('calPrev'), next = $('calNext'), today = $('calTodayBtn');
  if (prev) prev.addEventListener('click', () => stepCalendar(-1));
  if (next) next.addEventListener('click', () => stepCalendar(1));
  if (today) today.addEventListener('click', goToday);
  document.querySelectorAll('.cal-view-btn').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));

  // arranca en el mes de hoy
  calCursor = md(new Date());
  renderCalendar();
}

// Alias por compatibilidad: si algo llama a render() (pullCloud, addEdit), redirigimos
function render(){ renderCalendar(); }

// Mantener addEdit por si algo lo llama (Fase 2B lo usará)
function addEdit(){ /* noop en 2A */ }