/* ================================================================
   SWIMTRACK — Formulario de registro de resultados
   Drawer con repeticiones dinámicas. Tiempo en dos campos (min : seg).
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
      const splits = getSplitsForDistance(r.distance);

      const splitInputs = splits.map(s => {
        const t = splitTime(r.splits[s] != null ? r.splits[s] : null);
        return `
          <label class="rf-split">
            <input type="checkbox" data-split="${s}" ${r.splits[s] != null ? 'checked' : ''}>
            <span>${s} m</span>
            <span class="rf-split-time">
              <input type="number" inputmode="numeric" min="0" placeholder="min" data-split-min="${s}" value="${t.min}">
              <span>:</span>
              <input type="number" inputmode="decimal" min="0" step="0.01" placeholder="seg" data-split-sec="${s}" value="${t.sec}">
            </span>
          </label>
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
        <div class="cal-field"><span>Parciales (tiempo acumulado)</span><div class="rf-splits">${splitInputs}</div></div>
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

      // Campos de texto / select normales
      card.querySelectorAll('[data-f]').forEach(el => {
        el.addEventListener('change', () => {
          const f = el.dataset.f;
          if (f === 'distance' || f === 'poolLength' || f === 'series' || f === 'repetition') {
            r[f] = el.value === '' ? null : Number(el.value);
            if (f === 'distance') {
              const allowed = getSplitsForDistance(r.distance);
              Object.keys(r.splits).forEach(k => {
                if (!allowed.includes(Number(k))) delete r.splits[k];
              });
              renderReps();
            }
          } else if (f === 'time-min' || f === 'time-sec') {
            const minEl = card.querySelector('[data-f="time-min"]');
            const secEl = card.querySelector('[data-f="time-sec"]');
            r.time = combineTime(minEl.value, secEl.value);
          } else {
            r[f] = el.value;
          }
        });
      });

      // Checkboxes de parciales
      card.querySelectorAll('[data-split]').forEach(cb => {
        cb.addEventListener('change', () => {
          const s = Number(cb.dataset.split);
          if (cb.checked) {
            r.splits[s] = r.splits[s] != null ? r.splits[s] : 0;
          } else {
            delete r.splits[s];
          }
          renderReps();
        });
      });

      // Inputs min/seg de parciales
      card.querySelectorAll('[data-split-min]').forEach(inp => {
        inp.addEventListener('input', () => {
          const s = Number(inp.dataset.splitMin);
          const minEl = card.querySelector(`[data-split-min="${s}"]`);
          const secEl = card.querySelector(`[data-split-sec="${s}"]`);
          const v = combineTime(minEl.value, secEl.value);
          if (v == null) delete r.splits[s];
          else r.splits[s] = v;
        });
      });
      card.querySelectorAll('[data-split-sec]').forEach(inp => {
        inp.addEventListener('input', () => {
          const s = Number(inp.dataset.splitSec);
          const minEl = card.querySelector(`[data-split-min="${s}"]`);
          const secEl = card.querySelector(`[data-split-sec="${s}"]`);
          const v = combineTime(minEl.value, secEl.value);
          if (v == null) delete r.splits[s];
          else r.splits[s] = v;
        });
      });

      repsEl.appendChild(card);
    }

    const addBtn = drawer.querySelector('#rfAddRep');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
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

      // Asegura que el parcial de la distancia total esté en splits
      function finalizeSplits(r) {
        const splits = Object.assign({}, r.splits);
        const total = r.time != null ? r.time : (splits[r.distance] != null ? splits[r.distance] : null);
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