/* ================================================================
   SWIMTRACK — Análisis: tops + historial (Fase 3B)
   ================================================================ */

let anState = {
  tab: 'perf',
  topTab: 'splits',
  topFilters: { style: '', poolLength: '', start: '', splitDistance: '', sectorKey: '' },
  histFilters: { tipo: '', style: '', poolLength: '', start: '' },
  histSort: 'date-desc',
  histExpanded: new Set(),
  topInitialized: false
};

function getRankingsCached() {
  return calculateRankings(results || []);
}

function initAnalysis() {
  document.querySelectorAll('[data-an-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      anState.tab = btn.dataset.anTab;
      document.querySelectorAll('[data-an-tab]').forEach(b => {
        const on = b.dataset.anTab === anState.tab;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      document.getElementById('anCharts').hidden = anState.tab !== 'charts';
      document.getElementById('anCharts').classList.toggle('active', anState.tab === 'charts');
      document.getElementById('anPerf').hidden = anState.tab !== 'perf';
      document.getElementById('anPerf').classList.toggle('active', anState.tab === 'perf');
    });
  });

  document.querySelectorAll('[data-top-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      anState.topTab = btn.dataset.topTab;
      document.querySelectorAll('[data-top-tab]').forEach(b => b.classList.toggle('active', b.dataset.topTab === anState.topTab));
      renderTops();
    });
  });

  const toggle = document.getElementById('anHistoryToggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const body = document.getElementById('anHistoryBody');
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
      body.hidden = open;
      if (!open) renderHistory();
    });
  }

  const btn = document.getElementById('anNewResult');
  if (btn) btn.addEventListener('click', () => { if (typeof RF !== 'undefined') RF.open({}); });

  renderTops();
  renderHistory();
}

function renderTops() {
  const filtersEl = document.getElementById('anTopFilters');
  const listEl = document.getElementById('anTopList');
  if (!filtersEl || !listEl) return;

  const rankings = getRankingsCached();
  const isSplit = anState.topTab === 'splits';

  // Recalcular filtros SOLO con lo que existe para la combinación activa
  const filters = getAvailableFilters(rankings, {
    style: anState.topFilters.style,
    poolLength: anState.topFilters.poolLength,
    start: anState.topFilters.start
  });

  const options = isSplit ? filters.splitDistances : filters.sectorKeys;

  // Si el filtro actual ya no existe en las opciones, limpiarlo
  if (isSplit && anState.topFilters.splitDistance && !options.map(String).includes(String(anState.topFilters.splitDistance))) {
    anState.topFilters.splitDistance = '';
  }
  if (!isSplit && anState.topFilters.sectorKey && !options.map(String).includes(String(anState.topFilters.sectorKey))) {
    anState.topFilters.sectorKey = '';
  }

  filtersEl.innerHTML = `
    <div class="an-filter"><label>Estilo</label>
      <select data-f="style">
        <option value="">Todos</option>
        ${filters.styles.map(s => `<option value="${s}" ${anState.topFilters.style===s?'selected':''}>${getDisplayStyle(s)}</option>`).join('')}
      </select>
    </div>
    <div class="an-filter"><label>Piscina</label>
      <select data-f="poolLength">
        <option value="">Todas</option>
        ${filters.poolLengths.map(p => `<option value="${p}" ${String(anState.topFilters.poolLength)===String(p)?'selected':''}>${p} m</option>`).join('')}
      </select>
    </div>
    <div class="an-filter"><label>Salida</label>
      <select data-f="start">
        <option value="">Todas</option>
        ${filters.starts.map(s => `<option value="${s}" ${anState.topFilters.start===s?'selected':''}>${getDisplayStart(s)}</option>`).join('')}
      </select>
    </div>
    <div class="an-filter"><label>${isSplit ? 'Parcial' : 'Sector'}</label>
      <select data-f="${isSplit ? 'splitDistance' : 'sectorKey'}">
        <option value="">Todos</option>
        ${options.map(o => `<option value="${o}" ${String(anState.topFilters[isSplit?'splitDistance':'sectorKey'])===String(o)?'selected':''}>${isSplit ? o + ' m' : formatSectorKey(o)}</option>`).join('')}
      </select>
    </div>
  `;

  filtersEl.querySelectorAll('[data-f]').forEach(sel => {
    sel.addEventListener('change', () => {
      const f = sel.dataset.f;
      anState.topFilters[f] = sel.value;
      if (f === 'splitDistance' || f === 'sectorKey') {
        if (f === 'splitDistance') anState.topFilters.sectorKey = '';
        else anState.topFilters.splitDistance = '';
      }
      renderTops();
    });
  });

  // Buscar la categoría según los filtros actuales (sin sobrescribir filtros)
  let category;
  if (isSplit) {
    if (anState.topFilters.splitDistance && anState.topFilters.style && anState.topFilters.poolLength && anState.topFilters.start) {
      const k = `${normalizeStyle(anState.topFilters.style)}-${anState.topFilters.poolLength}-${anState.topFilters.start}-split-${anState.topFilters.splitDistance}`;
      category = rankings.splits[k];
    }
  } else {
    if (anState.topFilters.sectorKey && anState.topFilters.style && anState.topFilters.poolLength && anState.topFilters.start) {
      const k = `${normalizeStyle(anState.topFilters.style)}-${anState.topFilters.poolLength}-${anState.topFilters.start}-sector-${anState.topFilters.sectorKey}`;
      category = rankings.sectors[k];
    }
  }

  // Auto-elegir SOLO la primera vez, cuando el usuario aún no ha tocado filtros
  if (!anState.topInitialized && !category) {
    if (isSplit) {
      const firstKey = Object.keys(rankings.splits).sort()[0];
      if (firstKey) {
        category = rankings.splits[firstKey];
        anState.topFilters.style = category.style;
        anState.topFilters.poolLength = String(category.poolLength);
        anState.topFilters.start = category.start;
        anState.topFilters.splitDistance = String(category.splitDistance);
      }
    } else {
      const firstKey = Object.keys(rankings.sectors).sort()[0];
      if (firstKey) {
        category = rankings.sectors[firstKey];
        anState.topFilters.style = category.style;
        anState.topFilters.poolLength = String(category.poolLength);
        anState.topFilters.start = category.start;
        anState.topFilters.sectorKey = category.sectorKey;
      }
    }
    anState.topInitialized = true;
  }

  if (!category || !category.reps.length) {
    listEl.innerHTML = '<div class="an-empty">Aún no hay resultados registrados para esta combinación. Registra tiempos para ver tus tops.</div>';
    // Mantener los filtros como están (no sobrescribir)
    return;
  }

  if (!category || !category.reps.length) {
    listEl.innerHTML = '<div class="an-empty">Aún no hay resultados registrados para esta combinación. Registra tiempos para ver tus tops.</div>';
    filtersEl.querySelectorAll('[data-f]').forEach(sel => {
      const f = sel.dataset.f;
      if (anState.topFilters[f] != null && sel.querySelector(`option[value="${anState.topFilters[f]}"]`)) sel.value = anState.topFilters[f];
    });
    return;
  }

  listEl.innerHTML = category.reps.slice(0, 10).map((r, i) => {
    const rank = i + 1;
    const cls = rank <= 3 ? `rank-${rank}` : '';
    const meta = isSplit
      ? `${getDisplayStyle(category.style)} · ${category.poolLength} m · ${getDisplayStart(category.start)} · parcial ${category.splitDistance} m`
      : `${getDisplayStyle(category.style)} · ${category.poolLength} m · ${getDisplayStart(category.start)} · tramo ${formatSectorKey(category.sectorKey)}`;
    return `
      <div class="an-top-item ${cls}">
        <span class="an-top-pos">${rank}</span>
        <div class="an-top-main">
          <div class="an-top-time">${formatTime(r.time)}</div>
          <div class="an-top-meta">${meta}</div>
        </div>
        <div class="an-top-date">${fmtDayShort(new Date(r.fecha + 'T00:00:00'))}</div>
      </div>
    `;
  }).join('');
}

function renderHistory() {
  const filtersEl = document.getElementById('anHistFilters');
  const tableEl = document.getElementById('anHistTable');
  const emptyEl = document.getElementById('anHistEmpty');
  if (!filtersEl || !tableEl) return;

  // En el historial mostramos TODOS los filtros disponibles (sin active),
  // para que el usuario pueda explorar todo lo registrado.
  const filters = getAvailableFilters(getRankingsCached(), {});

  filtersEl.innerHTML = `
    <div class="an-filter"><label>Tipo</label>
      <select data-hf="tipo">
        <option value="">Todos</option>
        <option value="training" ${anState.histFilters.tipo==='training'?'selected':''}>Entrenamiento</option>
        <option value="test" ${anState.histFilters.tipo==='test'?'selected':''}>Test</option>
        <option value="competition" ${anState.histFilters.tipo==='competition'?'selected':''}>Competición</option>
      </select>
    </div>
    <div class="an-filter"><label>Estilo</label>
      <select data-hf="style">
        <option value="">Todos</option>
        ${filters.styles.map(s => `<option value="${s}" ${anState.histFilters.style===s?'selected':''}>${getDisplayStyle(s)}</option>`).join('')}
      </select>
    </div>
    <div class="an-filter"><label>Piscina</label>
      <select data-hf="poolLength">
        <option value="">Todas</option>
        ${filters.poolLengths.map(p => `<option value="${p}" ${String(anState.histFilters.poolLength)===String(p)?'selected':''}>${p} m</option>`).join('')}
      </select>
    </div>
    <div class="an-filter"><label>Salida</label>
      <select data-hf="start">
        <option value="">Todas</option>
        ${filters.starts.map(s => `<option value="${s}" ${anState.histFilters.start===s?'selected':''}>${getDisplayStart(s)}</option>`).join('')}
      </select>
    </div>
    <div class="an-filter"><label>Orden</label>
      <select data-hf="sort">
        <option value="date-desc" ${anState.histSort==='date-desc'?'selected':''}>Fecha ↓</option>
        <option value="date-asc" ${anState.histSort==='date-asc'?'selected':''}>Fecha ↑</option>
        <option value="time-asc" ${anState.histSort==='time-asc'?'selected':''}>Mejor tiempo</option>
        <option value="distance-asc" ${anState.histSort==='distance-asc'?'selected':''}>Distancia</option>
      </select>
    </div>
  `;

  filtersEl.querySelectorAll('[data-hf]').forEach(sel => {
    sel.addEventListener('change', () => {
      const f = sel.dataset.hf;
      if (f === 'sort') anState.histSort = sel.value;
      else anState.histFilters[f] = sel.value;
      renderHistory();
    });
  });

  let list = (results || []).filter(r => r && r.time != null);
  const f = anState.histFilters;
  if (f.tipo) list = list.filter(r => r.tipo === f.tipo);
  if (f.style) list = list.filter(r => normalizeStyle(r.style) === f.style);
  if (f.poolLength) list = list.filter(r => String(r.poolLength) === String(f.poolLength));
  if (f.start) list = list.filter(r => r.start === f.start);

  switch (anState.histSort) {
    case 'date-asc': list.sort((a, b) => (a.date || '').localeCompare(b.date || '')); break;
    case 'time-asc': list.sort((a, b) => a.time - b.time); break;
    case 'distance-asc': list.sort((a, b) => a.distance - b.distance || a.time - b.time); break;
    default: list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }

  const tbody = tableEl.querySelector('tbody');
  tbody.innerHTML = '';

  if (!list.length) {
    if (emptyEl) emptyEl.hidden = false;
    tableEl.hidden = true;
    return;
  }
  if (emptyEl) emptyEl.hidden = true;
  tableEl.hidden = false;

  const rankings = getRankingsCached();

  list.forEach(r => {
    const positions = checkTop3Positions(r, rankings);
    const bestPos = positions ? Math.min(...[
      ...Object.values(positions.splits || {}),
      ...Object.values(positions.sectors || {})
    ]) : null;

    const tr = document.createElement('tr');
    tr.dataset.id = r.id;
    const medalCls = bestPos === 1 ? 'gold' : bestPos === 2 ? 'silver' : bestPos === 3 ? 'bronze' : '';
    const medal = medalCls ? `<span class="an-medal ${medalCls}">${bestPos}</span>` : '';

    tr.innerHTML = `
      <td>${fmtDayShort(new Date(r.date + 'T00:00:00'))}</td>
      <td>${getDisplayTipo(r.tipo)}</td>
      <td>${r.distance} m</td>
      <td>${getDisplayStyle(r.style)}</td>
      <td>${r.poolLength} m</td>
      <td>${getDisplayStart(r.start)}</td>
      <td class="an-t-time">${formatTime(r.time)}</td>
      <td>${medal}</td>
      <td class="an-t-actions">
        <button type="button" class="an-row-btn" data-act="edit" title="Editar">✎</button>
        <button type="button" class="an-row-btn danger" data-act="del" title="Eliminar">✕</button>
      </td>
    `;
    tbody.appendChild(tr);

    if (anState.histExpanded.has(r.id)) {
      const detail = document.createElement('tr');
      detail.className = 'an-row-detail';
      detail.innerHTML = `<td colspan="9">${renderDetail(r)}</td>`;
      tbody.appendChild(detail);
    }

    tr.addEventListener('click', (e) => {
      if (e.target.closest('.an-t-actions')) return;
      if (anState.histExpanded.has(r.id)) anState.histExpanded.delete(r.id);
      else anState.histExpanded.add(r.id);
      renderHistory();
    });

    const editBtn = tr.querySelector('[data-act="edit"]');
    const delBtn = tr.querySelector('[data-act="del"]');
    if (editBtn) {
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof RF !== 'undefined') RF.open({ resultId: r.id });
      });
    }
    if (delBtn) {
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!confirm('¿Eliminar este resultado?')) return;
        results = results.filter(x => x.id !== r.id);
        persist();
        renderResultsTable();
      });
    }
  });
}

function renderDetail(r) {
  const splits = r.splits || {};
  const sectors = calculateSectors(splits);
  const splitEntries = Object.entries(splits).sort((a, b) => Number(a[0]) - Number(b[0]));
  const sectorEntries = Object.entries(sectors).sort((a, b) => {
    const aStart = Number(a[0].split('-')[0]);
    const bStart = Number(b[0].split('-')[0]);
    return aStart - bStart;
  });
  return `
    <div class="an-detail-grid">
      <div class="an-detail-block">
        <b>Parciales (acumulado)</b>
        ${splitEntries.length ? splitEntries.map(([d, t]) => `<span>${d} m: ${formatTime(t)}</span>`).join('') : '<span>Sin parciales</span>'}
      </div>
      <div class="an-detail-block">
        <b>Sectores (por tramo)</b>
        ${sectorEntries.length ? sectorEntries.map(([k, t]) => `<span>${formatSectorKey(k)}: ${formatTime(t)}</span>`).join('') : '<span>Sin sectores</span>'}
      </div>
    </div>
    ${r.notes ? `<div class="an-detail-block" style="margin-top:10px"><b>Notas</b><span>${esc(r.notes)}</span></div>` : ''}
  `;
}

function renderResultsTable() {
  renderTops();
  const body = document.getElementById('anHistoryBody');
  if (body && !body.hidden) renderHistory();
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('analysisPage')) initAnalysis();
});