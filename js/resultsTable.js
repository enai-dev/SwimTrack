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
        const champsEl = document.getElementById('anChamps');
        if (champsEl) {
        champsEl.hidden = anState.tab !== 'champs';
        champsEl.classList.toggle('active', anState.tab === 'champs');
        }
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
  if (document.getElementById('anChamps')) initChampionships();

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

/* ================================================================
   FASE 5: CAMPEONATOS
   Agrupación por competition + mes/año de la fecha mínima.
   ================================================================ */

function getChampionships() {
  const competitions = (results || []).filter(r => r && r.tipo === 'competition' && r.competition);
  if (!competitions.length) return [];

  // Agrupar por competition
  const byName = {};
  competitions.forEach(r => {
    const name = String(r.competition).trim();
    if (!byName[name]) byName[name] = [];
    byName[name].push(r);
  });

  const championships = [];

  Object.keys(byName).forEach(name => {
    const list = byName[name].slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    // Agrupar por mes/año de la fecha (clave YYYY-MM)
    const byMonth = {};
    list.forEach(r => {
      const k = (r.date || '').slice(0, 7);
      if (!byMonth[k]) byMonth[k] = [];
      byMonth[k].push(r);
    });

    Object.keys(byMonth).sort().forEach(monthKey => {
      const reps = byMonth[monthKey];
      const dates = reps.map(r => r.date).sort();
      const minDate = dates[0];
      const maxDate = dates[dates.length - 1];
      // Piscina: la del primer resultado (si hay varias, se queda con la primera)
      const poolLength = reps[0].poolLength;
      // Pruebas: cada result es una prueba
      const pruebas = reps.map(r => ({
        id: r.id,
        distance: r.distance,
        style: r.style,
        start: r.start,
        poolLength: r.poolLength,
        time: r.time,
        splits: r.splits || {},
        resultId: r.id
      }));
      championships.push({
        name,
        monthKey,
        minDate,
        maxDate,
        poolLength,
        pruebas,
        results: reps
      });
    });
  });

  // Ordenar por fecha descendente
  championships.sort((a, b) => (b.maxDate || '').localeCompare(a.maxDate || ''));
  return championships;
}

function renderChampionships() {
  const grid = document.getElementById('champGrid');
  const empty = document.getElementById('champEmpty');
  if (!grid) return;

  const championships = getChampionships();

  if (!championships.length) {
    grid.innerHTML = '';
    if (empty) empty.hidden = false;
    return;
  }
  if (empty) empty.hidden = true;

  grid.innerHTML = championships.map((c, idx) => {
    const fecha = c.minDate === c.maxDate
      ? fmtDayShort(new Date(c.minDate + 'T00:00:00'))
      : `${fmtDayShort(new Date(c.minDate + 'T00:00:00'))} – ${fmtDayShort(new Date(c.maxDate + 'T00:00:00'))}`;
    const pruebasHtml = c.pruebas.map(p => {
      const medal = (() => {
        const positions = checkTop3Positions(c.results.find(r => r.id === p.id), getRankingsCached());
        if (!positions) return '';
        const best = Math.min(...[
          ...Object.values(positions.splits || {}),
          ...Object.values(positions.sectors || {})
        ]);
        if (best === 1) return '<span class="an-medal gold">1</span>';
        if (best === 2) return '<span class="an-medal silver">2</span>';
        if (best === 3) return '<span class="an-medal bronze">3</span>';
        return '';
      })();
      return `
        <div class="champ-prueba">
          <div class="champ-prueba-name"><span class="dot"></span>${p.distance} m ${getDisplayStyle(p.style)}${medal ? ' ' + medal : ''}</div>
          <div class="champ-prueba-meta">${getDisplayStart(p.start)}</div>
          <div class="champ-prueba-time">${formatTime(p.time)}</div>
        </div>
      `;
    }).join('');

    return `
      <article class="champ-card" data-idx="${idx}">
        <div class="champ-card-head">
          <div>
            <h3 class="champ-name">${esc(c.name)}</h3>
            <div class="champ-meta">
              <span>${fecha}</span>
              <span>·</span>
              <span>Piscina ${c.poolLength} m</span>
              <span>·</span>
              <span>${c.pruebas.length} ${c.pruebas.length === 1 ? 'prueba' : 'pruebas'}</span>
            </div>
          </div>
        </div>
        <div class="champ-pruebas">${pruebasHtml}</div>
        <div class="champ-card-actions">
          <button type="button" class="champ-btn primary" data-act="compare">Comparar</button>
          <button type="button" class="champ-btn" data-act="detail">Ver detalle</button>
        </div>
      </article>
    `;
  }).join('');

  // Listeners
  grid.querySelectorAll('.champ-card').forEach(card => {
    const idx = Number(card.dataset.idx);
    const c = championships[idx];
    if (!c) return;

    card.querySelector('[data-act="compare"]').addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof openCompareDrawer === 'function') openCompareDrawer(c);
    });
    card.querySelector('[data-act="detail"]').addEventListener('click', (e) => {
      e.stopPropagation();
      openChampionshipDetail(c);
    });
  });
}

function openChampionshipDetail(c) {
  closeDrawer();
  const { backdrop, drawer } = makeShell();

  const fecha = c.minDate === c.maxDate
    ? fmtFull(new Date(c.minDate + 'T00:00:00'))
    : `${fmtFull(new Date(c.minDate + 'T00:00:00'))} – ${fmtFull(new Date(c.maxDate + 'T00:00:00'))}`;

  const pruebasHtml = c.pruebas.map(p => {
    const splits = p.splits || {};
    const sectors = calculateSectors(splits);
    const splitEntries = Object.entries(splits).sort((a, b) => Number(a[0]) - Number(b[0]));
    const sectorEntries = Object.entries(sectors).sort((a, b) => {
      const aStart = Number(a[0].split('-')[0]);
      const bStart = Number(b[0].split('-')[0]);
      return aStart - bStart;
    });

    const splitHtml = splitEntries.length
      ? `<div class="champ-detail-section"><b>Parciales</b>${splitEntries.map(([d, t]) => `<span>${d} m: ${formatTime(t)}</span>`).join('')}</div>`
      : '';
    const sectorHtml = sectorEntries.length
      ? `<div class="champ-detail-section"><b>Sectores</b>${sectorEntries.map(([k, t]) => `<span>${formatSectorKey(k)}: ${formatTime(t)}</span>`).join('')}</div>`
      : '';

    return `
      <div class="champ-detail-prueba">
        <div class="champ-detail-prueba-head">
          <div>
            <div class="champ-detail-prueba-title">${p.distance} m ${getDisplayStyle(p.style)}</div>
            <div class="champ-detail-prueba-meta">${getDisplayStart(p.start)} · Piscina ${p.poolLength} m</div>
          </div>
          <div class="champ-detail-prueba-time">${formatTime(p.time)}</div>
        </div>
        ${splitHtml}
        ${sectorHtml}
        <div class="champ-detail-prueba-actions">
          <button type="button" class="cal-row-btn" data-edit="${p.id}">✎ Editar</button>
          <button type="button" class="cal-row-btn danger" data-del="${p.id}">✕ Eliminar</button>
        </div>
      </div>
    `;
  }).join('');

  drawer.innerHTML = `
    <div class="cal-drawer-head">
      <div>
        <div class="cal-drawer-date">${fecha}</div>
        <h3 class="cal-drawer-title">${esc(c.name)}</h3>
        <div class="cal-drawer-meta">
          <span>Piscina ${c.poolLength} m</span>
          <span>·</span>
          <span>${c.pruebas.length} ${c.pruebas.length === 1 ? 'prueba' : 'pruebas'}</span>
        </div>
      </div>
      <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
    </div>
    <div class="cal-drawer-body">
      <div class="champ-detail-list">${pruebasHtml}</div>
    </div>
    <div class="cal-drawer-actions">
      <button type="button" class="primary" id="champDetailCompare">Comparar</button>
      <button type="button" id="champDetailClose">Cerrar</button>
    </div>
  `;

  drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);
  drawer.querySelector('#champDetailClose').addEventListener('click', closeDrawer);
  drawer.querySelector('#champDetailCompare').addEventListener('click', () => {
    if (typeof openCompareDrawer === 'function') openCompareDrawer(c);
  });

  // Editar / eliminar prueba
  drawer.querySelectorAll('[data-edit]').forEach(btn => {
    btn.addEventListener('click', () => {
      closeDrawer();
      if (typeof RF !== 'undefined') RF.open({ resultId: btn.dataset.edit });
    });
  });
  drawer.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!confirm('¿Eliminar esta prueba?')) return;
      const id = btn.dataset.del;
      results = results.filter(x => x.id !== id);
      persist();
      closeDrawer();
      renderChampionships();
      if (typeof renderResultsTable === 'function') renderResultsTable();
    });
  });

  mount(backdrop, drawer);
}

/* Inicializar la pestaña de campeonatos */
function initChampionships() {
  // Botón "Comparar campeonatos" en la cabecera
  const btn = document.getElementById('champCompare');
  if (btn) {
    btn.addEventListener('click', () => {
      if (typeof openCompareDrawer === 'function') openCompareDrawer(null);
    });
  }
  renderChampionships();
}

/* ================================================================
   FASE 5B: COMPARACIÓN VISUAL DE CAMPEONATOS
   ================================================================ */

function openCompareDrawer(preselected) {
  closeDrawer();
  const { backdrop, drawer } = makeShell();

  const championships = getChampionships();
  if (championships.length < 2) {
    alert('Necesitas al menos 2 campeonatos para comparar.');
    return;
  }

  const champA = preselected || championships[0];
  const champB = championships.find(c => c !== champA) || championships[1];

  function renderContent(a, b, selectedPrueba) {
    const pruebasA = a.pruebas || [];
    const pruebasB = b.pruebas || [];

    // Pruebas comunes (misma distancia + estilo + salida + piscina)
    const keyOf = p => `${p.distance}-${normalizeStyle(p.style)}-${p.start}-${p.poolLength}`;
    const mapA = {};
    pruebasA.forEach(p => { mapA[keyOf(p)] = p; });
    const mapB = {};
    pruebasB.forEach(p => { mapB[keyOf(p)] = p; });

    const allKeys = Array.from(new Set([...Object.keys(mapA), ...Object.keys(mapB)]));

    // Filtrar por prueba seleccionada
    const filteredKeys = selectedPrueba && selectedPrueba !== 'all'
      ? allKeys.filter(k => k === selectedPrueba)
      : allKeys;

    // Calcular diferencias
    let totalDiff = 0;
    let mejoras = 0;
    let empeoras = 0;
    let iguales = 0;

    const rows = filteredKeys.map(key => {
      const pa = mapA[key];
      const pb = mapB[key];
      const ta = pa ? pa.time : null;
      const tb = pb ? pb.time : null;
      let diff = null;
      if (ta != null && tb != null) {
        diff = Number((tb - ta).toFixed(2));
        totalDiff += diff;
        if (diff < 0) mejoras++;
        else if (diff > 0) empeoras++;
        else iguales++;
      }
      return { key, pa, pb, ta, tb, diff };
    });

    // Máximo tiempo para escalar barras
    const maxTime = Math.max(
      ...rows.flatMap(r => [r.ta, r.tb]).filter(t => t != null),
      1
    );

    const diffColor = d => d == null ? 'var(--mu)' : d < 0 ? 'var(--green)' : d > 0 ? 'var(--l)' : 'var(--mu)';
    const diffArrow = d => d == null ? '' : d < 0 ? '▼' : d > 0 ? '▲' : '=';
    const diffText = d => d == null ? '—' : (d > 0 ? '+' : '') + d.toFixed(2) + ' ' + diffArrow(d);

    // Resumen global
    const fechaA = a.minDate === a.maxDate
      ? fmtDayShort(new Date(a.minDate + 'T00:00:00'))
      : `${fmtDayShort(new Date(a.minDate + 'T00:00:00'))} – ${fmtDayShort(new Date(a.maxDate + 'T00:00:00'))}`;
    const fechaB = b.minDate === b.maxDate
      ? fmtDayShort(new Date(b.minDate + 'T00:00:00'))
      : `${fmtDayShort(new Date(b.minDate + 'T00:00:00'))} – ${fmtDayShort(new Date(b.maxDate + 'T00:00:00'))}`;

    const totalColor = totalDiff < 0 ? 'var(--green)' : totalDiff > 0 ? 'var(--l)' : 'var(--mu)';
    const totalArrow = totalDiff < 0 ? '▼' : totalDiff > 0 ? '▲' : '=';

    // Filas de barras
    const rowsHtml = rows.map(r => {
      const nameA = r.pa ? `${r.pa.distance} m ${getDisplayStyle(r.pa.style)}` : '—';
      const nameB = r.pb ? `${r.pb.distance} m ${getDisplayStyle(r.pb.style)}` : '—';
      const widthA = r.ta != null ? (r.ta / maxTime) * 100 : 0;
      const widthB = r.tb != null ? (r.tb / maxTime) * 100 : 0;
      const barACls = r.diff != null && r.diff > 0 ? 'worse' : '';
      const barBCls = r.diff != null && r.diff > 0 ? 'worse' : '';
      return `
        <div class="cmp-row">
          <div class="cmp-row-head">
            <div class="cmp-row-name">${nameA !== '—' ? nameA : nameB}</div>
            <div class="cmp-row-diff" style="color:${diffColor(r.diff)}">${diffText(r.diff)}</div>
          </div>
          <div class="cmp-bar-row">
            <div class="cmp-bar-label">A</div>
            <div class="cmp-bar-track"><div class="cmp-bar a ${barACls}" style="width:${widthA}%"></div></div>
            <div class="cmp-bar-time">${r.ta != null ? formatTime(r.ta) : '—'}</div>
          </div>
          <div class="cmp-bar-row">
            <div class="cmp-bar-label">B</div>
            <div class="cmp-bar-track"><div class="cmp-bar b ${barBCls}" style="width:${widthB}%"></div></div>
            <div class="cmp-bar-time">${r.tb != null ? formatTime(r.tb) : '—'}</div>
          </div>
        </div>
      `;
    }).join('');

    // Si hay una prueba específica, detalle por parcial/sector
    let detailHtml = '';
    if (selectedPrueba && selectedPrueba !== 'all') {
      const r = rows[0];
      if (r && r.pa && r.pb) {
        const splitsA = r.pa.splits || {};
        const splitsB = r.pb.splits || {};
        const allSplits = Array.from(new Set([
          ...Object.keys(splitsA).map(Number),
          ...Object.keys(splitsB).map(Number)
        ])).sort((x, y) => x - y);

        const sectorsA = calculateSectors(splitsA);
        const sectorsB = calculateSectors(splitsB);
        const allSectors = Array.from(new Set([
          ...Object.keys(sectorsA),
          ...Object.keys(sectorsB)
        ])).sort((x, y) => {
          const aS = Number(x.split('-')[0]);
          const bS = Number(y.split('-')[0]);
          if (aS !== bS) return aS - bS;
          return Number(x.split('-')[1]) - Number(y.split('-')[1]);
        });

        const splitsHtml = allSplits.map(d => {
          const ta = splitsA[d] != null ? splitsA[d] : null;
          const tb = splitsB[d] != null ? splitsB[d] : null;
          const diff = (ta != null && tb != null) ? Number((tb - ta).toFixed(2)) : null;
          return `
            <div class="cmp-detail-row">
              <span class="cmp-detail-label">${d} m</span>
              <span class="cmp-detail-val">${ta != null ? formatTime(ta) : '—'}</span>
              <span class="cmp-detail-arrow">→</span>
              <span class="cmp-detail-val">${tb != null ? formatTime(tb) : '—'}</span>
              <span class="cmp-detail-diff" style="color:${diffColor(diff)}">${diffText(diff)}</span>
            </div>
          `;
        }).join('');

        const sectorsHtml = allSectors.map(k => {
          const ta = sectorsA[k] != null ? sectorsA[k] : null;
          const tb = sectorsB[k] != null ? sectorsB[k] : null;
          const diff = (ta != null && tb != null) ? Number((tb - ta).toFixed(2)) : null;
          return `
            <div class="cmp-detail-row">
              <span class="cmp-detail-label">${formatSectorKey(k)}</span>
              <span class="cmp-detail-val">${ta != null ? formatTime(ta) : '—'}</span>
              <span class="cmp-detail-arrow">→</span>
              <span class="cmp-detail-val">${tb != null ? formatTime(tb) : '—'}</span>
              <span class="cmp-detail-diff" style="color:${diffColor(diff)}">${diffText(diff)}</span>
            </div>
          `;
        }).join('');

        // Gráfico de diferencia por tramo (sectores)
        const chartData = allSectors
          .map(k => {
            const ta = sectorsA[k];
            const tb = sectorsB[k];
            if (ta == null || tb == null) return null;
            return { label: formatSectorKey(k), value: Number((tb - ta).toFixed(2)) };
          })
          .filter(Boolean);

        const chartHtml = chartData.length
          ? renderDiffChart(chartData)
          : '';

        detailHtml = `
          <div class="cmp-detail">
            <div class="cmp-detail-section">
              <b>Parciales</b>
              ${splitsHtml || '<span class="cmp-detail-empty">Sin parciales</span>'}
            </div>
            <div class="cmp-detail-section">
              <b>Sectores</b>
              ${sectorsHtml || '<span class="cmp-detail-empty">Sin sectores</span>'}
            </div>
            ${chartHtml ? `<div class="cmp-detail-section"><b>Diferencia por tramo</b>${chartHtml}</div>` : ''}
          </div>
        `;
      }
    }

    // Selector de prueba
    const pruebaOptions = allKeys.map(k => {
      const p = mapA[k] || mapB[k];
      const label = `${p.distance} m ${getDisplayStyle(p.style)} · ${getDisplayStart(p.start)} · ${p.poolLength} m`;
      return `<option value="${k}" ${selectedPrueba === k ? 'selected' : ''}>${label}</option>`;
    }).join('');

    return `
      <div class="cal-drawer-head">
        <div>
          <div class="cal-drawer-date">Comparar campeonatos</div>
          <h3 class="cal-drawer-title">${esc(a.name)} vs ${esc(b.name)}</h3>
        </div>
        <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
      </div>
      <div class="cal-drawer-body">
        <div class="cmp-selectors">
          <label class="cal-field"><span>Campeonato A</span>
            <select id="cmpA">
              ${championships.map((c, i) => `<option value="${i}" ${c === a ? 'selected' : ''}>${esc(c.name)} · ${fmtDayShort(new Date(c.minDate + 'T00:00:00'))}</option>`).join('')}
            </select>
          </label>
          <label class="cal-field"><span>Campeonato B</span>
            <select id="cmpB">
              ${championships.map((c, i) => `<option value="${i}" ${c === b ? 'selected' : ''}>${esc(c.name)} · ${fmtDayShort(new Date(c.minDate + 'T00:00:00'))}</option>`).join('')}
            </select>
          </label>
        </div>

        <div class="cmp-summary">
          <div class="cmp-summary-col">
            <div class="cmp-summary-name">A · ${esc(a.name)}</div>
            <div class="cmp-summary-date">${fechaA}</div>
            <div class="cmp-summary-count">${a.pruebas.length} ${a.pruebas.length === 1 ? 'prueba' : 'pruebas'}</div>
          </div>
          <div class="cmp-summary-total">
            <div class="cmp-summary-total-value" style="color:${totalColor}">${totalDiff > 0 ? '+' : ''}${totalDiff.toFixed(2)}s ${totalArrow}</div>
            <div class="cmp-summary-total-label">Diferencia total</div>
            <div class="cmp-summary-breakdown">${mejoras} mejoras · ${empeoras} empeoras · ${iguales} iguales</div>
          </div>
          <div class="cmp-summary-col">
            <div class="cmp-summary-name">B · ${esc(b.name)}</div>
            <div class="cmp-summary-date">${fechaB}</div>
            <div class="cmp-summary-count">${b.pruebas.length} ${b.pruebas.length === 1 ? 'prueba' : 'pruebas'}</div>
          </div>
        </div>

        <div class="cal-field" style="margin-top:14px">
          <span>Prueba</span>
          <select id="cmpPrueba">
            <option value="all" ${!selectedPrueba || selectedPrueba === 'all' ? 'selected' : ''}>Todas las pruebas</option>
            ${pruebaOptions}
          </select>
        </div>

        <div class="cmp-rows">${rowsHtml}</div>
        ${detailHtml}
      </div>
    `;
  }

  let state = {
    a: champA,
    b: champB,
    prueba: 'all'
  };

  function rerender() {
    drawer.innerHTML = renderContent(state.a, state.b, state.prueba);
    attachListeners();
  }

  function attachListeners() {
    drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);

    const selA = drawer.querySelector('#cmpA');
    const selB = drawer.querySelector('#cmpB');
    const selP = drawer.querySelector('#cmpPrueba');

    if (selA) selA.addEventListener('change', () => {
      state.a = championships[Number(selA.value)];
      state.prueba = 'all';
      rerender();
    });
    if (selB) selB.addEventListener('change', () => {
      state.b = championships[Number(selB.value)];
      state.prueba = 'all';
      rerender();
    });
    if (selP) selP.addEventListener('change', () => {
      state.prueba = selP.value;
      rerender();
    });
  }

  drawer.innerHTML = renderContent(state.a, state.b, state.prueba);
  attachListeners();
  mount(backdrop, drawer);
}

function renderDiffChart(data) {
  // data: [{label, value}]
  if (!data.length) return '';
  const maxAbs = Math.max(...data.map(d => Math.abs(d.value)), 0.01);
  const barW = 50;
  const gap = 14;
  const chartH = 140;
  const zeroY = chartH / 2;
  const totalW = data.length * (barW + gap) + gap;

  const bars = data.map((d, i) => {
    const x = gap + i * (barW + gap);
    const h = (Math.abs(d.value) / maxAbs) * (chartH / 2 - 20);
    const y = d.value < 0 ? zeroY : zeroY - h;
    const color = d.value < 0 ? 'var(--green)' : d.value > 0 ? 'var(--l)' : 'var(--mu)';
    const label = d.value < 0 ? `▼ ${d.value.toFixed(2)}` : d.value > 0 ? `▲ +${d.value.toFixed(2)}` : '=';
    const labelY = d.value < 0 ? y + h + 14 : y - 6;
    return `
      <rect x="${x}" y="${y}" width="${barW}" height="${h}" fill="${color}" rx="3" opacity="0.85"/>
      <text x="${x + barW / 2}" y="${labelY}" text-anchor="middle" font-size="9" font-weight="700" fill="${color}">${label}</text>
      <text x="${x + barW / 2}" y="${chartH + 14}" text-anchor="middle" font-size="9" fill="var(--mu)">${d.label}</text>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 ${totalW} ${chartH + 24}" class="cmp-chart" preserveAspectRatio="xMidYMid meet">
      <line x1="0" y1="${zeroY}" x2="${totalW}" y2="${zeroY}" stroke="var(--bd)" stroke-width="1" stroke-dasharray="3 3"/>
      ${bars}
    </svg>
  `;
}