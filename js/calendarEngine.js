const start = new Date(2026, 10, 30);
const fd = (w, d) => {
  const x = new Date(start);
  x.setDate(x.getDate() + w * 7 + d * 2);
  return x;
};
const fmt = x => x.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
const tot = s => s[1].reduce((a, i) => a + i[2], 0);
const now = new Date();
now.setHours(0, 0, 0, 0);

let sel = null;
let editing = null;

const dn = ["Lunes", "Miércoles", "Viernes"];
const ds = ["L", "X", "V"];
const cls = ["u", "l", "v"];
const esc = x => String(x).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

const S = (w, d) => {
  const o = ov[w + '-' + d];
  return o ? [o.t, o.p] : W[w][d];
};

const st = t => {
  const e = document.getElementById('st');
  if (e) e.textContent = t;
};

function addEdit(det, wi, di, s) {
  const k = wi + '-' + di;
  if (editing !== k) {
    const b = document.createElement('button');
    b.className = 'eb';
    b.textContent = 'Editar este entrenamiento';
    b.onclick = () => { editing = k; render(); };
    det.appendChild(b);
    return;
  }
  det.innerHTML = '';
  const ti = document.createElement('input');
  ti.className = 'in';
  ti.value = s[0];
  det.appendChild(ti);

  const list = document.createElement('div');
  det.appendChild(list);

  const row = it => {
    const r = document.createElement('div');
    r.className = 'er';
    const q = document.createElement('div');
    q.className = 'q';
    const l = document.createElement('input');
    l.className = 'in l';
    l.value = it[0];
    const m = document.createElement('input');
    m.className = 'in m';
    m.type = 'number';
    m.placeholder = 'm';
    m.value = it[2];
    q.append(l, m);
    const d = document.createElement('textarea');
    d.className = 'in d';
    d.rows = 2;
    d.value = it[1];
    const x = document.createElement('button');
    x.className = 'eb';
    x.textContent = 'Quitar bloque';
    x.onclick = () => r.remove();
    r.append(q, d, x);
    list.appendChild(r);
  };

  s[1].forEach(row);

  const btn = (t, c, f) => {
    const b = document.createElement('button');
    b.className = 'eb ' + c;
    b.textContent = t;
    b.onclick = f;
    det.appendChild(b);
  };

  btn('Añadir bloque', '', () => row(['Principal', '', 0]));
  btn('Guardar', 'pr', () => {
    ov[k] = {
      t: ti.value.trim() || s[0],
      p: [...list.children].map(r => [
        r.querySelector('.l').value,
        r.querySelector('.d').value,
        +r.querySelector('.m').value || 0
      ])
    };
    editing = null;
    persist();
    render();
  });
  btn('Cancelar', '', () => { editing = null; render(); });
  if (ov[k]) {
    btn('Restaurar original', '', () => {
      delete ov[k];
      editing = null;
      persist();
      render();
    });
  }
}

function render() {
  const app = document.getElementById("app");
  if (!app) return;
  app.innerHTML = "";
  W.forEach((wk, wi) => {
    const box = document.createElement("div");
    box.className = "wk";
    box.id = "w" + wi;
    const sum = wk.reduce((a, s, i) => a + tot(S(wi, i)), 0);
    box.innerHTML = `<div class="wh"><span>Semana ${wi + 1} · ${PH[wi] || 'Plan'}</span><span>${sum} m</span></div>`;
    const row = document.createElement("div");
    row.className = "row";
    wk.forEach((s0, di) => {
      const s = S(wi, di);
      const dt = fd(wi, di), b = document.createElement("button");
      b.className = "c " + cls[di] + (sel && sel[0] == wi && sel[1] == di ? " sel" : "") + (+dt == +now ? " today" : "");
      b.innerHTML = `<div class="d">${ds[di]} ${fmt(dt)}</div><div class="t">${esc(s[0])}</div><div class="m">${tot(s)} m</div>`;
      b.onclick = () => {
        sel = (sel && sel[0] == wi && sel[1] == di) ? null : [wi, di];
        render();
      };
      row.appendChild(b);
    });
    box.appendChild(row);
    if (sel && sel[0] == wi) {
      const s = S(wi, sel[1]), dt = fd(wi, sel[1]), det = document.createElement("div");
      det.className = "det";
      det.innerHTML = `<h2>${dn[sel[1]]} ${fmt(dt)} · ${esc(s[0])}</h2><div class="tot">Total: ${tot(s)} m</div>` +
        s[1].map(i => `<div class="it"><b>${esc(i[0])} · ${i[2]} m</b>${esc(i[1])}</div>`).join("") +
        `<div class="nt"><span>Por qué:</span> ${WHY[Math.floor(wi / 4)] ? WHY[Math.floor(wi / 4)][sel[1]] : 'Entrenamiento clave de natación.'}</div><div class="nt"><span>Registra:</span> ${REG[sel[1]] || 'Tiempos y sensaciones.'}</div>`;
      addEdit(det, wi, sel[1], s);
      box.appendChild(det);
    }
    app.appendChild(box);
  });
}

function initCalendar() {
  let f = [0, 0];
  outer: for (let w = 0; w < W.length; w++) {
    for (let d = 0; d < 3; d++) {
      if (+fd(w, d) >= +now) {
        f = [w, d];
        break outer;
      }
    }
  }
  if (+now > +fd(W.length - 1, 2)) f = [W.length - 1, 2];
  sel = f;
  render();
}
