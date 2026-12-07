/* ================================================================
   SWIMTRACK — Formulario de registro de resultados
   Parciales libres (distancia + tiempo), tiempo total, repeticiones.
   ================================================================ */

const RF = {
  open({ date, sessionId, resultId } = {}) {
    closeDrawer();
    const { backdrop, drawer } = makeShell();

    const today = date || isoDate(new Date());
    const existing = resultId ? (results || []).find(r => r.id === resultId) : null;

    let reps = existing ? [{
      distance: existing.distance,
      style: existing.style,
      poolLength: existing.poolLength,
      start: existing.start,
      series: existing.series || null,
      repetition: existing.repetition || null,
      time: existing.time,
      splits: Object.assign({}, existing.splits || {}),
      notes: existing.notes || ''
    }] : [newRep()];

    const initialTipo = existing ? existing.tipo : 'training';
    const initialCompetition = existing ? (existing.competition || '') : '';

    drawer.innerHTML = `
      <div class="cal-drawer-head">
        <div>
          <div class="cal-drawer-date">${existing ? 'Editar resultado' : 'Registrar resultados'}</div>
          <h3 class="cal-drawer-title">${existing ? 'Editar' : 'Nuevo registro'}</h3>
        </div>
        <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
      </div>
      <form class="cal-form" id="rfForm">
        <div class="rf-row-2">
          <label class="cal-field"><span>Fecha</span><input type="date" name="date" value="${existing ? existing.date : today}" required></label>
          <label class="cal-field"><span>Tipo</span>
            <select name="tipo">
              <option value="training" ${initialTipo === 'training' ? 'selected' : ''}>Entrenamiento</option>
              <option value="test" ${initialTipo === 'test' ? 'selected' : ''}>Test</option>
              <option value="competition" ${initialTipo === 'competition' ? 'selected' : ''}>Competición</option>
            </select>
          </label>
        </div>
        <label class="cal-field rf-comp-field" ${initialTipo === 'competition' ? '' : 'hidden'}><span>Competición</span><input type="text" name="competition" placeholder="Nombre del campeonato" value="${esc(initialCompetition)}"></label>
        <div class="cal-field"><span>Repeticiones</span><div id="rfReps"></div>
          ${existing ? '' : '<button type="button" class="cal-add-block" id="rfAddRep">+ Añadir repetición</button>'}
        </div>
        <div class="cal-form-actions">
          <button type="submit" class="primary">Guardar</button>
          <button type="button" id="rfCancel">Cancelar</button>
        </div>
      </form>
    `;

    const repsEl = drawer.querySelector('#rfReps');

    function renderReps() {
      repsEl.innerHTML = '';
      reps.forEach((r, i) => renderRep(r, i));
    }

    function renderRep(r, i) {
      const card = document.createElement('div');
      card.className = 'rf-rep';

      // Parciales ordenados por distancia
      const splitEntries = Object.entries(r.splits || {})
        .map(([d, t]) => [Number(d), Number(t)])
        .sort((a, b) => a[0] - b[0]);

      const splitRows = splitEntries.map(([d, t]) => {
        const tm = splitTime(t);
        return `
          <div class="rf-split-row" data-split-row="${d}">
            <select class="rf-split-dist">
              ${AVAILABLE_SPLITS.map(s => `<option value="${s}" ${s === d ? 'selected' : ''}>${s} m</option>`).join('')}
            </select>
            <span class="rf-split-time">
              <input type="number" inputmode="numeric" min="0" placeholder="min" class="rf-split-min" value="${tm.min}">
              <span>:</span>
              <input type="number" inputmode="decimal" min="0" step="0.01" placeholder="seg" class="rf-split-sec" value="${tm.sec}">
            </span>
            <button type="button" class="rf-split-rm" title="Quitar">✕</button>
          </div>
        `;
      }).join('');

      const total = splitTime(r.time);

      card.innerHTML = `
        <div class="rf-rep-head">
          <strong>Repetición ${i + 1}</strong>
          ${existing ? '' : `<button type="button" class="rf-rm" data-i="${i}">✕</button>`}
        </div>
        <div class="rf-row-2">
          <label class="cal-field"><span>Distancia</span>
            <select data-f="distance">
              ${[15,25,35,50,75,100,125,150,175,200].map(d => `<option value="${d}" ${r.distance==d?'selected':''}>${d} m</option>`).join('')}
            </select>
          </label>
          <label class="cal-field"><span>Estilo</span>
            <select data-f="style">
              ${STYLES.map(s => `<option value="${s}" ${r.style===s?'selected':''}>${getDisplayStyle(s)}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="rf-row-2">
          <label class="cal-field"><span>Piscina</span>
            <select data-f="poolLength">
              <option value="25" ${r.poolLength==25?'selected':''}>25 m</option>
              <option value="50" ${r.poolLength==50?'selected':''}>50 m (olímpica)</option>
            </select>
          </label>
          <label class="cal-field"><span>Salida</span>
            <select data-f="start">
              <option value="abajo" ${r.start==='abajo'?'selected':''}>Desde abajo</option>
              <option value="ponton" ${r.start==='ponton'?'selected':''}>Desde el pontón</option>
            </select>
          </label>
        </div>
        <div class="rf-row-2">
          <label class="cal-field"><span>Serie</span><input type="number" min="1" data-f="series" value="${r.series||''}"></label>
          <label class="cal-field"><span>Repetición (nº)</span><input type="number" min="1" data-f="repetition" value="${r.repetition||''}"></label>
        </div>
        <div class="cal-field"><span>Parciales (tiempo acumulado)</span>
          <div class="rf-splits" id="rfSplits-${i}">${splitRows || '<div class="rf-split-empty">Sin parciales. Añade uno si quieres comparar sectores.</div>'}</div>
          <button type="button" class="cal-add-block" data-add-split="${i}">+ Añadir parcial</button>
        </div>
        <label class="cal-field"><span>Tiempo total</span>
          <div class="rf-time">
            <input type="number" inputmode="numeric" min="0" placeholder="min" data-f="time-min" value="${total.min}">
            <span>:</span>
            <input type="number" inputmode="decimal" min="0" step="0.01" placeholder="seg" data-f="time-sec" value="${total.sec}">
          </div>
        </label>
        <label class="cal-field"><span>Notas</span><input type="text" data-f="notes" value="${esc(r.notes||'')}" placeholder="Opcional"></label>
      `;

      const rm = card.querySelector('.rf-rm');
      if (rm) {
        rm.addEventListener('click', () => {
          if (reps.length === 1) return;
          reps.splice(i, 1);
          renderReps();
        });
      }

      // Selects / inputs normales
      card.querySelectorAll('[data-f]').forEach(el => {
        el.addEventListener('change', () => {
          const f = el.dataset.f;
          if (f === 'distance' || f === 'poolLength' || f === 'series' || f === 'repetition') {
            r[f] = el.value === '' ? null : Number(el.value);
          } else if (f === 'time-min' || f === 'time-sec') {
            const minEl = card.querySelector('[data-f="time-min"]');
            const secEl = card.querySelector('[data-f="time-sec"]');
            r.time = combineTime(minEl.value, secEl.value);
          } else {
            r[f] = el.value;
          }
        });
      });

      // Añadir parcial
      const addBtn = card.querySelector('[data-add-split]');
      if (addBtn) {
        addBtn.addEventListener('click', () => {
          // Sugerir la siguiente distancia libre (múltiplo de 25 o la distancia total)
          const used = Object.keys(r.splits || {}).map(Number);
          const candidates = AVAILABLE_SPLITS.filter(s => !used.includes(s));
          const next = candidates[0] || r.distance;
          r.splits[next] = r.splits[next] != null ? r.splits[next] : 0;
          renderReps();
        });
      }

      // Filas de parciales: cambiar distancia, tiempo, borrar
      card.querySelectorAll('.rf-split-row').forEach(row => {
        const oldDist = Number(row.dataset.splitRow);
        const distSel = row.querySelector('.rf-split-dist');
        const minInp = row.querySelector('.rf-split-min');
        const secInp = row.querySelector('.rf-split-sec');
        const rmBtn = row.querySelector('.rf-split-rm');

        distSel.addEventListener('change', () => {
          const newDist = Number(distSel.value);
          if (newDist === oldDist) return;
          const v = r.splits[oldDist];
          delete r.splits[oldDist];
          r.splits[newDist] = v != null ? v : 0;
          renderReps();
        });
        minInp.addEventListener('input', () => {
          const v = combineTime(minInp.value, secInp.value);
          if (v == null) delete r.splits[oldDist];
          else r.splits[oldDist] = v;
        });
        secInp.addEventListener('input', () => {
          const v = combineTime(minInp.value, secInp.value);
          if (v == null) delete r.splits[oldDist];
          else r.splits[oldDist] = v;
        });
        rmBtn.addEventListener('click', () => {
          delete r.splits[oldDist];
          renderReps();
        });
      });

      repsEl.appendChild(card);
    }

    const addRepBtn = drawer.querySelector('#rfAddRep');
    if (addRepBtn) {
      addRepBtn.addEventListener('click', () => {
        reps.push(newRep());
        renderReps();
      });
    }

    drawer.querySelector('#rfCancel').addEventListener('click', closeDrawer);
    drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);
    drawer.querySelector('[name="tipo"]').addEventListener('change', (e) => {
      const comp = drawer.querySelector('.rf-comp-field');
      if (e.target.value === 'competition') comp.removeAttribute('hidden');
      else comp.setAttribute('hidden', '');
    });

    drawer.querySelector('#rfForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target;
      const dateVal = form.date.value;
      const tipo = form.tipo.value;
      const competition = form.competition ? form.competition.value.trim() : '';
      const now = new Date().toISOString();

      function finalizeSplits(r) {
        const splits = Object.assign({}, r.splits);
        const total = r.time != null ? r.time : (splits[r.distance] != null ? splits[r.distance] : null);
        // El parcial de la distancia total siempre está
        if (total != null && splits[r.distance] == null) {
          splits[r.distance] = total;
        }
        return { splits, total };
      }

      if (existing) {
        const r = reps[0];
        const { splits, total } = finalizeSplits(r);
        const updated = {
          date: dateVal,
          tipo,
          competition: tipo === 'competition' ? competition : undefined,
          poolLength: r.poolLength,
          distance: r.distance,
          style: r.style,
          start: r.start,
          series: r.series || undefined,
          repetition: r.repetition || undefined,
          time: total,
          splits,
          notes: r.notes || ''
        };
        const idx = results.findIndex(x => x.id === existing.id);
        if (idx >= 0) results[idx] = Object.assign({}, results[idx], updated);
      } else {
        const added = reps.map((r, idx) => {
          const { splits, total } = finalizeSplits(r);
          return {
            id: newId(),
            date: dateVal,
            sessionId: sessionId || null,
            tipo,
            competition: tipo === 'competition' ? competition : undefined,
            poolLength: r.poolLength,
            distance: r.distance,
            style: r.style,
            start: r.start,
            series: r.series || undefined,
            repetition: r.repetition || (idx + 1),
            time: total,
            splits,
            notes: r.notes || '',
            createdAt: now
          };
        });
        results.push(...added);
      }

      persist();
      closeDrawer();
      if (typeof renderCalendar === 'function') renderCalendar();
      if (typeof renderResultsTable === 'function') renderResultsTable();
    });

    renderReps();
    mount(backdrop, drawer);
  }
};

function newRep() {
  return {
    distance: 50,
    style: 'mariposa',
    poolLength: 25,
    start: 'ponton',
    series: null,
    repetition: null,
    time: null,
    splits: {},
    notes: ''
  };
}