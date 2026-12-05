/* ================================================================
   SWIMTRACK — Formulario de registro de resultados
   Drawer con repeticiones dinámicas.
   ================================================================ */

const RF = {
  open({ date, sessionId } = {}) {
    closeDrawer();
    const { backdrop, drawer } = makeShell();

    const today = date || isoDate(new Date());
    let reps = [newRep()];

    drawer.innerHTML = `
      <div class="cal-drawer-head">
        <div>
          <div class="cal-drawer-date">Registrar resultados</div>
          <h3 class="cal-drawer-title">Nuevo registro</h3>
        </div>
        <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
      </div>
      <form class="cal-form" id="rfForm">
        <div class="rf-row-2">
          <label class="cal-field"><span>Fecha</span><input type="date" name="date" value="${today}" required></label>
          <label class="cal-field"><span>Tipo</span>
            <select name="tipo">
              <option value="training">Entrenamiento</option>
              <option value="test">Test</option>
              <option value="competition">Competición</option>
            </select>
          </label>
        </div>
        <label class="cal-field rf-comp-field" hidden><span>Competición</span><input type="text" name="competition" placeholder="Nombre del campeonato"></label>
        <div class="cal-field"><span>Repeticiones</span><div id="rfReps"></div>
          <button type="button" class="cal-add-block" id="rfAddRep">+ Añadir repetición</button>
        </div>
        <div class="cal-form-actions">
          <button type="submit" class="primary">Guardar</button>
          <button type="button" id="rfCancel">Cancelar</button>
        </div>
      </form>
    `;

    const repsEl = drawer.querySelector('#rfReps');
    function renderReps(){
      repsEl.innerHTML = '';
      reps.forEach((r, i) => renderRep(r, i));
    }

    function renderRep(r, i){
      const card = document.createElement('div');
      card.className = 'rf-rep';
      const splits = getSplitsForDistance(r.distance);
      const splitInputs = splits.map(s => `
        <label class="rf-split">
          <input type="checkbox" data-split="${s}" ${r.splits[s] != null ? 'checked' : ''}>
          <span>${s} m</span>
          <input type="number" step="0.01" min="0" placeholder="0.00" data-split-time="${s}" value="${r.splits[s] != null ? r.splits[s] : ''}">
        </label>
      `).join('');

      card.innerHTML = `
        <div class="rf-rep-head">
          <strong>Repetición ${i + 1}</strong>
          <button type="button" class="rf-rm" data-i="${i}">✕</button>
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
        <label class="cal-field"><span>Tiempo total (s)</span><input type="number" step="0.01" min="0" data-f="time" value="${r.time||''}" placeholder="Ej. 29.10"></label>
        <label class="cal-field"><span>Notas</span><input type="text" data-f="notes" value="${r.notes||''}" placeholder="Opcional"></label>
      `;

      card.querySelector('.rf-rm').addEventListener('click', () => {
        if (reps.length === 1) return;
        reps.splice(i, 1);
        renderReps();
      });

      card.querySelectorAll('[data-f]').forEach(el => {
        el.addEventListener('change', () => {
          const f = el.dataset.f;
          r[f] = (f === 'distance' || f === 'poolLength' || f === 'series' || f === 'repetition') ? Number(el.value) : el.value;
          if (f === 'distance') renderReps();
        });
      });

      card.querySelectorAll('[data-split]').forEach(cb => {
        cb.addEventListener('change', () => {
          const s = Number(cb.dataset.split);
          if (cb.checked) {
            r.splits[s] = r.splits[s] || 0;
          } else {
            delete r.splits[s];
          }
          renderReps();
        });
      });

      card.querySelectorAll('[data-split-time]').forEach(inp => {
        inp.addEventListener('input', () => {
          const s = Number(inp.dataset.splitTime);
          r.splits[s] = Number(inp.value) || 0;
        });
      });

      repsEl.appendChild(card);
    }

    drawer.querySelector('#rfAddRep').addEventListener('click', () => {
      reps.push(newRep());
      renderReps();
    });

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

      const added = reps.map((r, idx) => ({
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
        time: r.time || (r.splits[r.distance] || null),
        splits: r.splits,
        notes: r.notes || '',
        createdAt: now
      }));

      results.push(...added);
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