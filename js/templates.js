/* ================================================================
   SWIMTRACK — Biblioteca de plantillas (Fase 4)
   Render, filtros, buscador, crear, editar, duplicar, eliminar,
   ver detalle, usar en calendario.
   ================================================================ */

let tplState = {
  search: '',
  type: '',
  tag: ''
};

/* ============ Render ============ */

function renderTemplates() {
  const grid = document.getElementById('tplGrid');
  const empty = document.getElementById('tplEmpty');
  const tagFilter = document.getElementById('tplTagFilter');
  if (!grid) return;

  const allTags = new Set();
  (templates || []).forEach(t => (t.tags || []).forEach(tag => allTags.add(tag)));
  if (tagFilter) {
    const current = tagFilter.value;
    tagFilter.innerHTML = '<option value="">Todas las etiquetas</option>' +
      Array.from(allTags).sort().map(tag =>
        `<option value="${esc(tag)}" ${current === tag ? 'selected' : ''}>${esc(tag)}</option>`
      ).join('');
  }

  let list = (templates || []).slice();
  const q = tplState.search.trim().toLowerCase();
  if (q) {
    list = list.filter(t =>
      (t.title || '').toLowerCase().includes(q) ||
      (t.tags || []).some(tag => String(tag).toLowerCase().includes(q))
    );
  }
  if (tplState.type) list = list.filter(t => t.type === tplState.type);
  if (tplState.tag) list = list.filter(t => (t.tags || []).includes(tplState.tag));

  list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  if (!list.length) {
    grid.innerHTML = '';
    if (empty) empty.hidden = false;
    return;
  }
  if (empty) empty.hidden = true;

  grid.innerHTML = list.map(t => {
    const metros = (t.blocks || []).reduce((a, b) => a + (Number(b[2]) || 0), 0);
    const tags = (t.tags || []).map(tag => `<span class="tpl-tag">${esc(tag)}</span>`).join('');
    const notes = t.notes ? `<div class="tpl-notes">${esc(t.notes)}</div>` : '';
    return `
      <article class="tpl-card" data-id="${t.id}">
        <div class="tpl-card-head">
          <h3 class="tpl-title">${esc(t.title)}</h3>
          <span class="tpl-type" data-type="${t.type || 'training'}">${getDisplayTipo(t.type || 'training')}</span>
        </div>
        ${tags ? `<div class="tpl-tags">${tags}</div>` : ''}
        <div class="tpl-meta">
          <span>${metros} m</span>
          <span>${(t.blocks || []).length} bloques</span>
        </div>
        ${notes}
        <div class="tpl-actions">
          <button type="button" class="tpl-btn primary" data-act="use">Usar</button>
          <button type="button" class="tpl-btn icon" data-act="edit" title="Editar">✎</button>
          <button type="button" class="tpl-btn icon" data-act="dup" title="Duplicar">⧉</button>
          <button type="button" class="tpl-btn icon danger" data-act="del" title="Eliminar">✕</button>
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('.tpl-card').forEach(card => {
    const id = card.dataset.id;
    const tpl = (templates || []).find(t => t.id === id);
    if (!tpl) return;

    // Clic en la tarjeta (fuera de botones) → ver detalle
    card.addEventListener('click', (e) => {
      if (e.target.closest('.tpl-actions')) return;
      openTemplateDetail(tpl);
    });

    card.querySelector('[data-act="use"]').addEventListener('click', (e) => {
      e.stopPropagation();
      useTemplateInCalendar(tpl);
    });
    card.querySelector('[data-act="edit"]').addEventListener('click', (e) => {
      e.stopPropagation();
      openTemplateForm(tpl);
    });
    card.querySelector('[data-act="dup"]').addEventListener('click', (e) => {
      e.stopPropagation();
      duplicateTemplate(tpl);
    });
    card.querySelector('[data-act="del"]').addEventListener('click', (e) => {
      e.stopPropagation();
      if (!confirm(`¿Eliminar la plantilla "${tpl.title}"?`)) return;
      templates = templates.filter(x => x.id !== id);
      persist();
      renderTemplates();
    });
  });
}

/* ============ Detalle de plantilla ============ */

function openTemplateDetail(t) {
  closeDrawer();
  const { backdrop, drawer } = makeShell();

  const metros = (t.blocks || []).reduce((a, b) => a + (Number(b[2]) || 0), 0);
  const blocksHtml = (t.blocks || []).map(b => `
    <div class="cal-block">
      <b>${esc(b[0] || 'Bloque')}<span class="cal-block-m">${b[2] || 0} m</span></b>
      <p>${esc(b[1] || '')}</p>
    </div>
  `).join('');

  const tagsHtml = (t.tags || []).length
    ? `<div class="tpl-tags" style="margin-top:8px">${(t.tags || []).map(tag => `<span class="tpl-tag">${esc(tag)}</span>`).join('')}</div>`
    : '';

  drawer.innerHTML = `
    <div class="cal-drawer-head">
      <div>
        <div class="cal-drawer-date">${getDisplayTipo(t.type || 'training')}</div>
        <h3 class="cal-drawer-title">${esc(t.title)}</h3>
        <div class="cal-drawer-meta">
          <span>${metros} m</span>
          <span>·</span>
          <span>${(t.blocks || []).length} bloques</span>
        </div>
        ${tagsHtml}
      </div>
      <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
    </div>
    <div class="cal-drawer-body">
      ${blocksHtml || '<div class="cal-note">Esta plantilla no tiene bloques todavía.</div>'}
      ${t.notes ? `<div class="cal-note"><strong>Notas</strong>${esc(t.notes)}</div>` : ''}
    </div>
    <div class="cal-drawer-actions">
      <button type="button" class="primary" id="tplDetailUse">Usar en calendario</button>
      <button type="button" id="tplDetailEdit">Editar</button>
    </div>
  `;

  drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);
  drawer.querySelector('#tplDetailUse').addEventListener('click', () => useTemplateInCalendar(t));
  drawer.querySelector('#tplDetailEdit').addEventListener('click', () => openTemplateForm(t));

  mount(backdrop, drawer);
}

/* ============ Crear / editar ============ */

function openTemplateForm(existing) {
  closeDrawer();
  const { backdrop, drawer } = makeShell();
  const isEdit = !!existing;

  let tags = existing ? (existing.tags || []).slice() : [];
  let blocks = existing && existing.blocks
    ? existing.blocks.map(b => [b[0], b[1], b[2]])
    : [['Calentamiento', '', 0], ['Principal', '', 0]];

  const initialType = existing ? (existing.type || 'training') : 'training';

  drawer.innerHTML = `
    <div class="cal-drawer-head">
      <div>
        <div class="cal-drawer-date">${isEdit ? 'Editar plantilla' : 'Nueva plantilla'}</div>
        <h3 class="cal-drawer-title">${isEdit ? 'Editar' : 'Crear'}</h3>
      </div>
      <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
    </div>
    <form class="cal-form" id="tplForm">
      <label class="cal-field"><span>Título</span><input type="text" name="title" value="${isEdit ? esc(existing.title) : ''}" placeholder="Ej. USRPT libre 16×25" required></label>
      <label class="cal-field"><span>Tipo</span>
        <select name="type">
          <option value="training" ${initialType === 'training' ? 'selected' : ''}>Entrenamiento</option>
          <option value="test" ${initialType === 'test' ? 'selected' : ''}>Test</option>
          <option value="competition" ${initialType === 'competition' ? 'selected' : ''}>Competición</option>
        </select>
      </label>
      <div class="cal-field"><span>Etiquetas</span>
        <div id="tplTagList" class="tpl-field-tags"></div>
        <div style="display:flex;gap:6px;margin-top:6px">
          <input type="text" id="tplTagInput" placeholder="Añadir etiqueta…" style="flex:1;font:inherit;font-size:var(--fs-sm);background:var(--bg);color:var(--tx);border:1px solid var(--bd);border-radius:var(--r-sm);padding:8px 10px">
          <button type="button" class="cal-add-block" id="tplTagAdd" style="margin:0;padding:8px 12px">+</button>
        </div>
      </div>
      <div class="cal-field"><span>Bloques</span><div id="tplBlocks"></div>
        <button type="button" class="cal-add-block" id="tplAddBlock">+ Añadir bloque</button>
      </div>
      <label class="cal-field"><span>Notas</span><textarea name="notes" rows="2">${isEdit ? esc(existing.notes || '') : ''}</textarea></label>
      <div class="cal-form-actions">
        <button type="submit" class="primary">Guardar</button>
        <button type="button" id="tplCancel">Cancelar</button>
      </div>
    </form>
  `;

  const tagsEl = drawer.querySelector('#tplTagList');
  const blocksEl = drawer.querySelector('#tplBlocks');

  function renderTags() {
    tagsEl.innerHTML = tags.map((tag, i) =>
      `<span class="tpl-tag-input">${esc(tag)} <button type="button" data-i="${i}">✕</button></span>`
    ).join('');
    tagsEl.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        tags.splice(Number(b.dataset.i), 1);
        renderTags();
      });
    });
  }

  function addBlockRow(b) {
    const row = document.createElement('div');
    row.className = 'cal-block-row';
    row.innerHTML = `
      <input class="blk-name" type="text" placeholder="Nombre" value="${esc(b[0] || '')}">
      <input class="blk-m" type="number" placeholder="m" value="${b[2] || ''}" min="0">
      <input class="blk-desc" type="text" placeholder="Descripción" value="${esc(b[1] || '')}">
      <button type="button" class="cal-rm-block" aria-label="Quitar">✕</button>
    `;
    row.querySelector('.cal-rm-block').addEventListener('click', () => row.remove());
    blocksEl.appendChild(row);
  }

  renderTags();
  blocks.forEach(addBlockRow);

  drawer.querySelector('#tplTagAdd').addEventListener('click', () => {
    const inp = drawer.querySelector('#tplTagInput');
    const v = inp.value.trim().toLowerCase();
    if (v && !tags.includes(v)) { tags.push(v); renderTags(); }
    inp.value = '';
  });
  drawer.querySelector('#tplTagInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); drawer.querySelector('#tplTagAdd').click(); }
  });
  drawer.querySelector('#tplAddBlock').addEventListener('click', () => addBlockRow(['', '', 0]));
  drawer.querySelector('#tplCancel').addEventListener('click', closeDrawer);
  drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);

  drawer.querySelector('#tplForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const title = form.title.value.trim();
    const type = form.type.value;
    const notes = form.notes.value.trim();
    if (!title) return;
    const newBlocks = [...blocksEl.children].map(r => [
      r.querySelector('.blk-name').value.trim() || 'Bloque',
      r.querySelector('.blk-desc').value.trim(),
      +r.querySelector('.blk-m').value || 0
    ]);

    if (isEdit) {
      const t = templates.find(x => x.id === existing.id);
      if (t) { t.title = title; t.type = type; t.notes = notes; t.tags = tags.slice(); t.blocks = newBlocks; }
    } else {
      templates.push({
        id: newId(),
        title,
        type,
        tags: tags.slice(),
        blocks: newBlocks,
        notes,
        createdAt: new Date().toISOString()
      });
    }
    persist();
    closeDrawer();
    renderTemplates();
  });

  mount(backdrop, drawer);
}

/* ============ Usar en calendario ============ */

function useTemplateInCalendar(t) {
  closeDrawer();
  const { backdrop, drawer } = makeShell();
  const today = isoDate(new Date());

  drawer.innerHTML = `
    <div class="cal-drawer-head">
      <div>
        <div class="cal-drawer-date">Añadir al calendario</div>
        <h3 class="cal-drawer-title">${esc(t.title)}</h3>
      </div>
      <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
    </div>
    <form class="cal-form" id="tplUseForm">
      <label class="cal-field"><span>Fecha</span><input type="date" name="date" value="${today}" required></label>
      <p class="cal-hint" style="margin:0">Se creará una sesión en la fecha elegida con los bloques de esta plantilla.</p>
      <div class="cal-form-actions">
        <button type="submit" class="primary">Añadir</button>
        <button type="button" id="tplUseCancel">Cancelar</button>
      </div>
    </form>
  `;

  drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);
  drawer.querySelector('#tplUseCancel').addEventListener('click', closeDrawer);
  drawer.querySelector('#tplUseForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const dateVal = e.target.date.value;
    const newSession = {
      id: newId(),
      date: dateVal,
      type: t.type || 'training',
      title: t.title,
      blocks: (t.blocks || []).map(b => [b[0], b[1], b[2]]),
      notes: t.notes || ''
    };
    sessions.push(newSession);
    persist();
    closeDrawer();
    if (typeof renderCalendar === 'function') renderCalendar();
    const hint = document.getElementById('st');
    if (hint) hint.textContent = `Plantilla añadida el ${dateVal}`;
  });

  mount(backdrop, drawer);
}

/* ============ Duplicar ============ */

function duplicateTemplate(t) {
  templates.push({
    id: newId(),
    title: t.title + ' (copia)',
    type: t.type || 'training',
    tags: (t.tags || []).slice(),
    blocks: (t.blocks || []).map(b => [b[0], b[1], b[2]]),
    notes: t.notes || '',
    createdAt: new Date().toISOString()
  });
  persist();
  renderTemplates();
}

/* ============ Guardar una sesión como plantilla ============ */

function saveSessionAsTemplate(session) {
  if (!session) return;
  const title = prompt('Nombre de la plantilla:', session.title || 'Plantilla');
  if (!title) return;
  templates.push({
    id: newId(),
    title: title.trim(),
    type: session.type || 'training',
    tags: [],
    blocks: (session.blocks || []).map(b => [b[0], b[1], b[2]]),
    notes: session.notes || '',
    createdAt: new Date().toISOString()
  });
  persist();
  renderTemplates();
  alert('Plantilla guardada en la biblioteca.');
}

/* ============ Init ============ */

function initTemplates() {
  const search = document.getElementById('tplSearch');
  const typeF = document.getElementById('tplTypeFilter');
  const tagF = document.getElementById('tplTagFilter');
  const btnNew = document.getElementById('tplNew');

  if (search) search.addEventListener('input', () => {
    tplState.search = search.value;
    renderTemplates();
  });
  if (typeF) typeF.addEventListener('change', () => {
    tplState.type = typeF.value;
    renderTemplates();
  });
  if (tagF) tagF.addEventListener('change', () => {
    tplState.tag = tagF.value;
    renderTemplates();
  });
  if (btnNew) btnNew.addEventListener('click', () => openTemplateForm(null));

  renderTemplates();
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('sessionsPage')) initTemplates();
});