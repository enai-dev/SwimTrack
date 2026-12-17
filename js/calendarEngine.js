/* ============ Calendario — Fase 2B + 4 + 5 ============ */
/* Render por meses/semanas. Crea/edita/duplica/mueve/elimina sesiones.
   Competiciones con pruebas + flujo guiado. */

const CAL_START = new Date(2026, 10, 30); // lunes 30 nov 2026
const DAY_MS = 86400000;

const md = d => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
const sameDay = (a,b) => md(a).getTime() === md(b).getTime();
const fmtDayShort = d => d.toLocaleDateString('es-ES',{day:'numeric',month:'short'});
const fmtMonthYear = d => d.toLocaleDateString('es-ES',{month:'long',year:'numeric'});
const fmtFull = d => d.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});
const isoDate = d => {
  const x = md(d);
  const y = x.getFullYear();
  const m = String(x.getMonth() + 1).padStart(2, '0');
  const day = String(x.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const WD = ['L','M','X','J','V','S','D'];
const esc = x => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function overrideDate(w,d){
  const x = new Date(CAL_START);
  x.setDate(x.getDate() + w*7 + d*2);
  return md(x);
}

function buildOverridesIndex(){
  const idx = {};
  if (typeof ov === 'object' && ov){
    Object.keys(ov).forEach(key => {
      const [w,d] = key.split('-').map(Number);
      if (isNaN(w) || isNaN(d)) return;
      const o = ov[key];
      if (o.hidden) return;
      const date = overrideDate(w,d);
      const k = isoDate(date);
      if (!idx[k]) idx[k] = [];
      idx[k].push({
        kind:'override', key, w, d,
        title: o.t || 'Sesión',
        blocks: o.p || [],
        type: o.type,
        notes: o.notes
      });
    });
  }
  return idx;
}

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

function intensityOf(s){
  const t = (s.title || '').toLowerCase();
  if (t.includes('test') || t.includes('competici') || t.includes('activación')) return 'is-test';
  if (t.includes('usrpt') || t.includes('sprint') || t.includes('mariposa')) return 'is-intense';
  if (t.includes('lactato') || t.includes('tolerancia') || t.includes('resistida')) return 'is-mid';
  return 'is-easy';
}

function intensityLabel(s){
  const cls = intensityOf(s);
  if (cls === 'is-test') return 'Test / competición';
  if (cls === 'is-intense') return 'Intenso';
  if (cls === 'is-mid') return 'Medio';
  return 'Suave';
}

function newId(){
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8);
}

let calCursor = md(new Date());
let calView = 'month';

const $ = id => document.getElementById(id);
function setCalTitle(text){ const el=$('calTitle'); if (el) el.textContent = text; }

function startOfWeek(d){
  const x = md(d);
  const dow = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - dow);
  return x;
}
function startOfMonth(d){ const x = md(d); x.setDate(1); return x; }
function endOfMonth(d){ const x = startOfMonth(d); x.setMonth(x.getMonth()+1); x.setDate(0); return x; }

/* ---------- Render ---------- */

function renderCalendar(){
  const grid = $('calGrid');
  if (!grid) return;
  const ovIdx = buildOverridesIndex();
  const seIdx = buildSessionsIndex();
  const today = md(new Date());

  grid.className = 'cal-grid' + (calView === 'week' ? ' is-week' : '');
  grid.innerHTML = '';

  WD.forEach(w => {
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
    const k = isoDate(d);
    const items = [].concat(ovIdx[k]||[], seIdx[k]||[]);
    const cell = document.createElement('button');

    // Medalla: buscar el mejor top 3 de los results de este día
    let medal = null;
    if (typeof calculateRankings === 'function' && typeof checkTop3Positions === 'function' && (results||[]).length) {
      const dayResults = (results || []).filter(r => r && r.date === k && r.time != null);
      if (dayResults.length) {
        const rankings = getRankingsCached ? getRankingsCached() : calculateRankings(results);
        let bestPos = null;
        dayResults.forEach(r => {
          const pos = checkTop3Positions(r, rankings);
          if (!pos) return;
          const all = [...Object.values(pos.splits || {}), ...Object.values(pos.sectors || {})];
          if (all.length) {
            const min = Math.min(...all);
            if (bestPos == null || min < bestPos) bestPos = min;
          }
        });
        if (bestPos != null && bestPos <= 3) {
          medal = bestPos === 1 ? 'gold' : bestPos === 2 ? 'silver' : 'bronze';
        }
      }
    }

    cell.type = 'button';
    cell.className = 'cal-cell';
    if (calView === 'month' && d.getMonth() !== monthRef) cell.classList.add('is-out');
    if (+d < +today) cell.classList.add('is-past');
    if (sameDay(d, today)) cell.classList.add('is-today');
    if (items.length) cell.classList.add('has-sessions');

    const numHtml = `<div class="cal-daynum"><span class="cal-num">${d.getDate()}</span></div>`;

    if (calView === 'month'){
      let pills = '';
      const max = 3;
      items.slice(0,max).forEach(s => {
        const cls = 'cal-pill ' + intensityOf(s);
        const m = (s.blocks||[]).reduce((a,b)=>a+(+b[2]||0),0);
        pills += `<span class="${cls}"><span class="cal-pill-title">${esc(s.title)}</span><span class="cal-pill-meta">${m} m</span></span>`;
      });
      if (items.length > max) pills += `<span class="cal-more">+${items.length-max} más</span>`;
      cell.innerHTML = numHtml + pills;
    } else {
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

  const hint = $('calHint');
  if (hint){
    const hasOv = typeof ov === 'object' && ov && Object.keys(ov).length > 0;
    const hasSess = Array.isArray(sessions) && sessions.length > 0;
    if (!hasOv && !hasSess){
      hint.textContent = 'Empieza de cero: haz clic en un día para crear tu primera sesión o competición.';
    } else {
      hint.textContent = 'Clic en un día para ver o crear sesiones. Clic en una sesión para editarla.';
    }
  }
  if (medal) {
    cell.classList.add('has-medal');
    const medalEl = document.createElement('span');
    medalEl.className = 'cal-medal ' + medal;
    medalEl.textContent = medal === 'gold' ? '1' : medal === 'silver' ? '2' : '3';
    cell.appendChild(medalEl);
  }
}

/* ---------- Drawers ---------- */

function openDay(date, items){
  if (!items || !items.length){
    openEmptyDay(date);
    return;
  }
  if (items.length === 1){
    openDetail(date, items[0]);
    return;
  }
  openList(date, items);
}

function openEmptyDay(date){
  closeDrawer();
  const { backdrop, drawer } = makeShell();
  drawer.innerHTML = `
    <div class="cal-drawer-head">
      <div>
        <div class="cal-drawer-date">${esc(fmtFull(date))}</div>
        <h3 class="cal-drawer-title">Sin sesiones</h3>
      </div>
      <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
    </div>
    <div class="cal-drawer-body">
      <p class="cal-hint" style="margin:0 0 14px">¿Qué quieres crear para este día?</p>
      <div style="display:flex;flex-direction:column;gap:10px">
        <button type="button" class="cal-create-btn" id="calCreateSession">
          <span class="cal-create-icon">◈</span>
          <span>
            <strong>Nueva sesión</strong>
            <small>Entrenamiento o test con bloques</small>
          </span>
        </button>
        <button type="button" class="cal-create-btn" id="calCreateComp">
          <span class="cal-create-icon">🏁</span>
          <span>
            <strong>Nueva competición</strong>
            <small>Campeonato con pruebas</small>
          </span>
        </button>
      </div>
    </div>
  `;
  drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);
  drawer.querySelector('#calCreateSession').addEventListener('click', () => {
    openForm({ date: isoDate(date), mode: 'new' });
  });
  drawer.querySelector('#calCreateComp').addEventListener('click', () => {
    openCompetitionForm({ date: isoDate(date), mode: 'new' });
  });
  mount(backdrop, drawer);
}

function openList(date, items){
  closeDrawer();
  const { backdrop, drawer } = makeShell();
  let html = `
    <div class="cal-drawer-head">
      <div>
        <div class="cal-drawer-date">${esc(fmtFull(date))}</div>
        <h3 class="cal-drawer-title">${items.length} sesiones</h3>
      </div>
      <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
    </div>
    <div class="cal-drawer-body">
  `;
  items.forEach((s,i) => {
    const m = (s.blocks||[]).reduce((a,b)=>a+(+b[2]||0),0);
    html += `<div class="cal-list-item" data-idx="${i}">
      <div class="cal-list-title">${esc(s.title)}</div>
      <div class="cal-list-meta">${m} m · ${esc(intensityLabel(s))} · ${s.kind === 'default' ? 'Plan' : s.kind === 'override' ? 'Editada' : 'Nueva'}</div>
    </div>`;
  });
  html += `</div>
    <div class="cal-drawer-actions" style="flex-direction:column;gap:8px">
      <button type="button" class="primary" id="calNewHere">+ Nueva sesión</button>
      <button type="button" id="calNewCompHere">+ Nueva competición</button>
    </div>`;
  drawer.innerHTML = html;
  drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);
  drawer.querySelector('#calNewHere').addEventListener('click', () => openForm({ date: isoDate(date), mode: 'new' }));
  drawer.querySelector('#calNewCompHere').addEventListener('click', () => openCompetitionForm({ date: isoDate(date), mode: 'new' }));
  drawer.querySelectorAll('.cal-list-item').forEach(el => {
    el.addEventListener('click', () => openDetail(date, items[+el.dataset.idx]));
  });
  mount(backdrop, drawer);
}

function openDetail(date, s){
  closeDrawer();
  const { backdrop, drawer } = makeShell();
  const blocks = s.blocks || [];
  const totalM = blocks.reduce((a,b)=>a+(+b[2]||0),0);

  const linkedResults = s.kind === 'session'
    ? (results || []).filter(r => r.sessionId === s.id)
    : [];

  let html = `
    <div class="cal-drawer-head">
      <div>
        <div class="cal-drawer-date">${esc(fmtFull(date))}</div>
        <h3 class="cal-drawer-title">${esc(s.title)}</h3>
        <div class="cal-drawer-meta"><span>${totalM} m</span><span>·</span><span>${esc(intensityLabel(s))}</span>${s.kind === 'session' ? '<span>·</span><span>Nueva</span>' : s.kind === 'override' ? '<span>·</span><span>Editada</span>' : ''}</div>
      </div>
      <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
    </div>
    <div class="cal-drawer-body">
  `;

  blocks.forEach(b => {
    html += `<div class="cal-block"><b>${esc(b[0])}<span class="cal-block-m">${b[2]||0} m</span></b><p>${esc(b[1]||'')}</p></div>`;
  });

  if (s.type === 'competition' && Array.isArray(s.pruebas) && s.pruebas.length){
    html += `<div class="cal-block" style="border-top:1px solid var(--bd);padding-top:14px;margin-top:14px">
      <b>Pruebas · ${s.pruebas.length}</b>
      <div>${s.pruebas.map(p => `<div class="cal-list-meta" style="padding:4px 0">${p.distance} m ${getDisplayStyle(p.style)} · ${getDisplayStart(p.start)}</div>`).join('')}</div>
    </div>`;
  }

  if (s.kind !== 'session'){
    const why = (typeof WHY !== 'undefined' && WHY[Math.floor(s.w/4)]) ? WHY[Math.floor(s.w/4)][s.d] : null;
    if (why) html += `<div class="cal-note"><strong>Por qué:</strong> ${esc(why)}</div>`;
    if (typeof REG !== 'undefined' && REG[s.d]) html += `<div class="cal-note"><strong>Registra:</strong> ${esc(REG[s.d])}</div>`;
  }
  if (s.notes) html += `<div class="cal-note"><strong>Notas:</strong> ${esc(s.notes)}</div>`;

  if (linkedResults.length){
    html += `<div class="cal-block" style="border-top:1px solid var(--bd);padding-top:14px;margin-top:14px">
      <b style="color:var(--ac);font-size:10px;text-transform:uppercase;letter-spacing:.1em">Resultados registrados</b>
      <div id="calLinkedResults"></div>
    </div>`;
  }

  html += `</div>
    <div class="cal-drawer-actions">
      <button type="button" class="primary" id="calEdit">Editar</button>
      <button type="button" id="calDup">Duplicar</button>
      <button type="button" id="calRegister">Registrar</button>
      <button type="button" id="calSaveTpl">Plantilla</button>
    </div>`;

  drawer.innerHTML = html;
  drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);

  drawer.querySelector('#calEdit').addEventListener('click', () => {
    if (s.type === 'competition' && s.kind === 'session') {
      openCompetitionForm({ date: isoDate(date), mode: 'edit', item: s });
    } else {
      openForm({ date: isoDate(date), mode: 'edit', item: s });
    }
  });

  drawer.querySelector('#calDup').addEventListener('click', () => {
    if (s.type === 'competition' && s.kind === 'session') {
      openCompetitionForm({ date: isoDate(date), mode: 'dup', item: s });
    } else {
      openForm({ date: isoDate(date), mode: 'dup', item: s });
    }
  });

  const regBtn = drawer.querySelector('#calRegister');
  if (regBtn) {
    regBtn.addEventListener('click', () => {
      if (s.type === 'competition' && s.pruebas && s.pruebas.length && typeof CompetitionFlow !== 'undefined') {
        CompetitionFlow.open(s);
      } else {
        RF.open({ date: isoDate(date), sessionId: s.kind === 'session' ? s.id : null });
      }
    });
  }

  const saveTplBtn = drawer.querySelector('#calSaveTpl');
  if (saveTplBtn) {
    saveTplBtn.addEventListener('click', () => {
      if (typeof saveSessionAsTemplate === 'function') {
        saveSessionAsTemplate({
          title: s.title,
          type: s.type || 'training',
          blocks: s.blocks || [],
          notes: s.notes || ''
        });
      }
    });
  }

  const linkedEl = drawer.querySelector('#calLinkedResults');
  if (linkedEl) {
    linkedResults.forEach(r => {
      const row = document.createElement('div');
      row.className = 'cal-list-item';
      row.innerHTML = `
        <div class="cal-list-title">${esc(getDisplayTipo(r.tipo))} · ${r.distance} m ${esc(getDisplayStyle(r.style))}</div>
        <div class="cal-list-meta">${formatTime(r.time)} · ${esc(getDisplayStart(r.start))}${r.poolLength ? ' · Piscina ' + r.poolLength + ' m' : ''}</div>
        <div style="display:flex;gap:6px;margin-top:8px">
          <button type="button" class="cal-row-btn" data-edit="${r.id}">✎ Editar</button>
          <button type="button" class="cal-row-btn danger" data-del="${r.id}">✕ Eliminar</button>
        </div>
      `;
      row.querySelector('[data-edit]').addEventListener('click', (e) => {
        e.stopPropagation();
        closeDrawer();
        if (typeof RF !== 'undefined') RF.open({ resultId: r.id });
      });
      row.querySelector('[data-del]').addEventListener('click', (e) => {
        e.stopPropagation();
        if (!confirm('¿Eliminar este resultado?')) return;
        results = results.filter(x => x.id !== r.id);
        persist();
        closeDrawer();
        if (typeof renderCalendar === 'function') renderCalendar();
        if (typeof renderResultsTable === 'function') renderResultsTable();
      });
      linkedEl.appendChild(row);
    });
  }

  mount(backdrop, drawer);
}

/* ---------- Formulario de sesión (training / test) ---------- */

function openForm({ date, mode, item }){
  closeDrawer();
  const { backdrop, drawer } = makeShell();
  const isNew = mode === 'new';
  const isDup = mode === 'dup';
  const canChangeDate = isNew || isDup || (item && item.kind === 'session');
  const initialDate = date || (item && item.kind === 'session' ? item.date : isoDate(new Date()));
  const initialTitle = item ? item.title : '';
  const initialType = item && item.type ? item.type : 'training';
  const initialBlocks = item && item.blocks ? item.blocks.map(b => [b[0], b[1], b[2]]) : [['Principal','',0]];
  const initialNotes = item && item.notes ? item.notes : '';

  let html = `
    <div class="cal-drawer-head">
      <div>
        <div class="cal-drawer-date">${isNew ? 'Nueva sesión' : isDup ? 'Duplicar sesión' : 'Editar sesión'}</div>
        <h3 class="cal-drawer-title">${isNew ? 'Crear' : isDup ? 'Duplicar' : 'Editar'}</h3>
      </div>
      <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
    </div>
    <form class="cal-form" id="calForm">
  `;

  if (canChangeDate){
    html += `<label class="cal-field"><span>Fecha</span><input type="date" name="date" value="${initialDate}" required></label>`;
  } else {
    html += `<label class="cal-field"><span>Fecha</span><input type="text" value="${esc(fmtFull(new Date(initialDate+'T00:00:00')))}" disabled></label>`;
  }

  html += `
    <label class="cal-field"><span>Título</span><input type="text" name="title" value="${esc(initialTitle)}" placeholder="Ej. USRPT libre" required></label>
    <label class="cal-field"><span>Tipo</span>
      <select name="type">
        <option value="training"${initialType==='training'?' selected':''}>Entrenamiento</option>
        <option value="test"${initialType==='test'?' selected':''}>Test</option>
      </select>
    </label>
    <div class="cal-field"><span>Bloques</span><div id="calBlocks"></div>
      <button type="button" class="cal-add-block" id="calAddBlock">+ Añadir bloque</button>
    </div>
    <label class="cal-field"><span>Notas</span><textarea name="notes" rows="2">${esc(initialNotes)}</textarea></label>
    <div class="cal-form-actions">
      <button type="submit" class="primary">Guardar</button>
      <button type="button" id="calCancel">Cancelar</button>
    </div>
    ${(!isNew && !isDup) ? `<div class="cal-form-extra">
      <button type="button" id="calDelete" class="danger">Eliminar sesión</button>
      ${item && item.kind === 'override' ? '<button type="button" id="calRestore">Restaurar original</button>' : ''}
    </div>` : ''}
  `;

  drawer.innerHTML = html;

  const blocksEl = drawer.querySelector('#calBlocks');

  function addBlockRow(b){
    const row = document.createElement('div');
    row.className = 'cal-block-row';
    row.innerHTML = `
      <input class="blk-name" type="text" placeholder="Nombre" value="${esc(b[0]||'')}">
      <input class="blk-m" type="number" placeholder="m" value="${b[2]||''}" min="0">
      <input class="blk-desc" type="text" placeholder="Descripción" value="${esc(b[1]||'')}">
      <button type="button" class="cal-rm-block" aria-label="Quitar">✕</button>
    `;
    row.querySelector('.cal-rm-block').addEventListener('click', () => row.remove());
    blocksEl.appendChild(row);
  }
  initialBlocks.forEach(addBlockRow);
  drawer.querySelector('#calAddBlock').addEventListener('click', () => addBlockRow(['','',0]));

  drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);
  drawer.querySelector('#calCancel').addEventListener('click', closeDrawer);

  drawer.querySelector('#calForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const dateVal = fd.get('date') || initialDate;
    const title = (fd.get('title') || '').trim();
    const type = fd.get('type') || 'training';
    const notes = (fd.get('notes') || '').trim();
    if (!title){ return; }
    const blocks = [...blocksEl.children].map(r => [
      r.querySelector('.blk-name').value.trim() || 'Bloque',
      r.querySelector('.blk-desc').value.trim(),
      +r.querySelector('.blk-m').value || 0
    ]);

    if (isNew || isDup){
      sessions.push({
        id: newId(),
        date: dateVal,
        type,
        title,
        blocks,
        notes
      });
    } else {
      if (item.kind === 'session'){
        const s = sessions.find(x => x.id === item.id);
        if (s){ s.date = dateVal; s.type = type; s.title = title; s.blocks = blocks; s.notes = notes; }
      } else if (item.kind === 'override'){
        ov[item.key] = { t: title, p: blocks, type, notes };
      } else if (item.kind === 'default'){
        ov[item.w + '-' + item.d] = { t: title, p: blocks, type, notes };
      }
    }
    persist();
    closeDrawer();
    renderCalendar();
  });

  const delBtn = drawer.querySelector('#calDelete');
  if (delBtn){
    delBtn.addEventListener('click', () => {
      if (!confirm('¿Eliminar esta sesión?')) return;
      if (item.kind === 'session'){
        sessions = sessions.filter(x => x.id !== item.id);
      } else if (item.kind === 'override'){
        ov[item.key] = Object.assign({}, ov[item.key] || {}, { hidden: true });
      } else if (item.kind === 'default'){
        ov[item.w + '-' + item.d] = { hidden: true };
      }
      persist();
      closeDrawer();
      renderCalendar();
    });
  }

  const restoreBtn = drawer.querySelector('#calRestore');
  if (restoreBtn && item.kind === 'override'){
    restoreBtn.addEventListener('click', () => {
      if (!confirm('¿Restaurar la sesión original del plan?')) return;
      delete ov[item.key];
      persist();
      closeDrawer();
      renderCalendar();
    });
  }

  mount(backdrop, drawer);
}

/* ---------- Formulario de competición ---------- */

function openCompetitionForm({ date, mode, item }){
  closeDrawer();
  const { backdrop, drawer } = makeShell();
  const isNew = mode === 'new';
  const isDup = mode === 'dup';
  const initialDate = date || (item ? item.date : isoDate(new Date()));
  const initialName = item ? (item.competition || item.title || '') : '';
  const initialPool = item && item.poolLength ? item.poolLength : 25;
  const initialPruebas = (item && Array.isArray(item.pruebas)) ? item.pruebas.map(p => ({ distance: p.distance, style: p.style, start: p.start })) : [];
  const initialNotes = item && item.notes ? item.notes : '';

  let pruebas = initialPruebas.slice();

  drawer.innerHTML = `
    <div class="cal-drawer-head">
      <div>
        <div class="cal-drawer-date">${isNew ? 'Nueva competición' : isDup ? 'Duplicar competición' : 'Editar competición'}</div>
        <h3 class="cal-drawer-title">${isNew ? 'Crear' : isDup ? 'Duplicar' : 'Editar'}</h3>
      </div>
      <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
    </div>
    <form class="cal-form" id="compForm">
      <label class="cal-field"><span>Fecha</span><input type="date" name="date" value="${initialDate}" required></label>
      <label class="cal-field"><span>Nombre</span><input type="text" name="name" value="${esc(initialName)}" placeholder="Ej. Campeonato autonómico" required></label>
      <label class="cal-field"><span>Piscina</span>
        <select name="poolLength">
          <option value="25" ${initialPool==25?'selected':''}>25 m</option>
          <option value="50" ${initialPool==50?'selected':''}>50 m (olímpica)</option>
        </select>
      </label>
      <div class="cal-field"><span>Pruebas</span>
        <div id="compPruebasList"></div>
        <button type="button" class="cal-add-block" id="compAddPrueba">+ Añadir prueba</button>
      </div>
      <label class="cal-field"><span>Notas</span><textarea name="notes" rows="2">${esc(initialNotes)}</textarea></label>
      <div class="cal-form-actions">
        <button type="submit" class="primary">Guardar</button>
        <button type="button" id="compCancel">Cancelar</button>
      </div>
      ${(!isNew && !isDup) ? `<div class="cal-form-extra">
        <button type="button" id="compDelete" class="danger">Eliminar competición</button>
      </div>` : ''}
    </form>
  `;

  const pruebasEl = drawer.querySelector('#compPruebasList');

  function renderPruebas(){
    pruebasEl.innerHTML = '';
    pruebas.forEach((p, i) => {
      const row = document.createElement('div');
      row.className = 'cal-block-row';
      row.style.gridTemplateColumns = '1fr 1fr 1fr 36px';
      row.innerHTML = `
        <select class="blk-name prueba-dist">
          ${[15,25,35,50,75,100,125,150,175,200].map(d => `<option value="${d}" ${p.distance==d?'selected':''}>${d} m</option>`).join('')}
        </select>
        <select class="blk-name prueba-style">
          ${STYLES.map(s => `<option value="${s}" ${p.style===s?'selected':''}>${getDisplayStyle(s)}</option>`).join('')}
        </select>
        <select class="blk-name prueba-start">
          <option value="abajo" ${p.start==='abajo'?'selected':''}>Desde abajo</option>
          <option value="ponton" ${p.start==='ponton'?'selected':''}>Desde el pontón</option>
        </select>
        <button type="button" class="cal-rm-block" aria-label="Quitar">✕</button>
      `;
      row.querySelector('.prueba-dist').addEventListener('change', (e) => { pruebas[i].distance = Number(e.target.value); });
      row.querySelector('.prueba-style').addEventListener('change', (e) => { pruebas[i].style = e.target.value; });
      row.querySelector('.prueba-start').addEventListener('change', (e) => { pruebas[i].start = e.target.value; });
      row.querySelector('.cal-rm-block').addEventListener('click', () => { pruebas.splice(i, 1); renderPruebas(); });
      pruebasEl.appendChild(row);
    });
  }
  renderPruebas();

  drawer.querySelector('#compAddPrueba').addEventListener('click', () => {
    pruebas.push({ distance: 50, style: 'crol', start: 'ponton' });
    renderPruebas();
  });
  drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);
  drawer.querySelector('#compCancel').addEventListener('click', closeDrawer);

  drawer.querySelector('#compForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const dateVal = fd.get('date');
    const name = (fd.get('name') || '').trim();
    const poolLength = Number(fd.get('poolLength')) || 25;
    const notes = (fd.get('notes') || '').trim();
    if (!name) return;

    if (isNew || isDup){
      sessions.push({
        id: newId(),
        date: dateVal,
        type: 'competition',
        title: name,
        competition: name,
        poolLength,
        pruebas: pruebas.slice(),
        blocks: [],
        notes
      });
    } else if (item && item.kind === 'session'){
      const s = sessions.find(x => x.id === item.id);
      if (s){
        s.date = dateVal;
        s.title = name;
        s.competition = name;
        s.poolLength = poolLength;
        s.pruebas = pruebas.slice();
        s.notes = notes;
      }
    }
    persist();
    closeDrawer();
    renderCalendar();
  });

  const delBtn = drawer.querySelector('#compDelete');
  if (delBtn){
    delBtn.addEventListener('click', () => {
      if (!confirm('¿Eliminar esta competición?')) return;
      if (item && item.kind === 'session'){
        sessions = sessions.filter(x => x.id !== item.id);
      }
      persist();
      closeDrawer();
      renderCalendar();
    });
  }

  mount(backdrop, drawer);
}

/* ---------- Shell del drawer ---------- */

function makeShell(){
  const backdrop = document.createElement('div');
  backdrop.className = 'cal-backdrop';
  backdrop.addEventListener('click', closeDrawer);
  const drawer = document.createElement('aside');
  drawer.className = 'cal-drawer';
  drawer.setAttribute('role','dialog');
  drawer.setAttribute('aria-modal','true');
  return { backdrop, drawer };
}

function mount(backdrop, drawer){
  document.body.appendChild(backdrop);
  document.body.appendChild(drawer);
  requestAnimationFrame(() => { backdrop.classList.add('open'); drawer.classList.add('open'); });
  document.addEventListener('keydown', onDrawerKey);
}

function closeDrawer(){
  const b = document.querySelector('.cal-backdrop');
  const d = document.querySelector('.cal-drawer');
  if (b){ b.classList.remove('open'); setTimeout(()=>b.remove(), 200); }
  if (d){ d.classList.remove('open'); setTimeout(()=>d.remove(), 220); }
  document.removeEventListener('keydown', onDrawerKey);
}
function onDrawerKey(e){ if (e.key === 'Escape') closeDrawer(); }

/* ---------- Navegación ---------- */

function stepCalendar(dir){
  if (calView === 'month'){
    const x = new Date(calCursor); x.setMonth(x.getMonth() + dir); calCursor = x;
  } else {
    const x = new Date(calCursor); x.setDate(x.getDate() + dir*7); calCursor = x;
  }
  renderCalendar();
}
function goToday(){ calCursor = md(new Date()); renderCalendar(); }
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
  calCursor = md(new Date());
  renderCalendar();
}

function render(){ renderCalendar(); }
function addEdit(){ /* legacy noop */ }