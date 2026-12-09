const pageNames = { home: "Inicio", calendar: "Calendario", sessions: "Entrenamientos", analysis: "Análisis", apps: "Aplicaciones" };

function showPage(name) {
  document.querySelectorAll(".page").forEach(page => page.classList.remove("active"));
  const target = document.getElementById(name + "Page");
  if (target) target.classList.add("active");
  document.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });
  const title = document.getElementById("pageTitle");
  if (title) title.textContent = pageNames[name] || "Inicio";
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (name === 'analysis' && typeof initAnalysis === 'function') initAnalysis();
  if (name === 'sessions' && typeof renderTemplates === 'function') renderTemplates();
  if (name === 'home' && typeof renderHome === 'function') renderHome();
}

function setAuthMessage(message) {
  const el = document.getElementById('authmsg');
  if (el) el.textContent = message;
}

function setAuthState(user) {
  const logged = !!user;
  const authScreen = document.getElementById('authScreen');
  const planner = document.getElementById('planner');
  if (authScreen) authScreen.hidden = logged;
  if (planner) planner.hidden = !logged;
  if (logged) showPage("home");
  ['login','signup','email','password'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.hidden = logged;
  });
  const label = document.getElementById('accountLabel');
  if (label) label.textContent = logged ? 'Sesión iniciada: ' + user.email : '';
  if (!logged) setAuthMessage('Inicia sesión o crea una cuenta para acceder a tu planificación.');
}

async function handleSignUp() {
  const emailEl = document.getElementById('email');
  const passEl = document.getElementById('password');
  const email = emailEl ? emailEl.value.trim() : '';
  const password = passEl ? passEl.value : '';
  if (!email || password.length < 6) {
    setAuthMessage('Introduce un correo válido y una contraseña de al menos 6 caracteres.');
    return;
  }
  const { data, error } = await signUpUser(email, password);
  if (error) {
    setAuthMessage(error.message);
    return;
  }
  if (data.session) {
    setAuthState(data.user);
    await pullCloud();
  } else {
    setAuthMessage('Cuenta creada. Revisa tu correo para confirmar la dirección y después inicia sesión.');
  }
}

async function handleSignIn() {
  const emailEl = document.getElementById('email');
  const passEl = document.getElementById('password');
  const email = emailEl ? emailEl.value.trim() : '';
  const password = passEl ? passEl.value : '';
  const { data, error } = await signInUser(email, password);
  if (error) {
    setAuthMessage(error.message);
    return;
  }
  if (data.user) {
    setAuthState(data.user);
    await pullCloud();
  }
}

async function handleSignOut() {
  const error = await signOutUser();
  if (error) {
    setAuthMessage(error.message);
    return;
  }
  setAuthState(null);
}

function renderHome() {
  const statsEl = document.getElementById('homeStats');
  if (!statsEl) return;

  const greetEl = document.getElementById('homeGreet');
  if (greetEl) {
    if (currentUser && currentUser.email) {
      greetEl.textContent = currentUser.email.split('@')[0];
    } else {
      greetEl.textContent = 'nadador';
    }
  }

  const today = new Date();
  today.setHours(0,0,0,0);
  const todayIso = today.toISOString().slice(0,10);
  const thisMonth = today.getFullYear() + '-' + String(today.getMonth()+1).padStart(2,'0');

  const sesionesMes = (sessions||[]).filter(s => s && (s.date||'').startsWith(thisMonth)).length;
  const totalResults = (results||[]).length;
  const comps = (results||[]).filter(r => r && r.tipo === 'competition').length;

  // Oros (top 1) — calculado con los rankings
  let oros = 0;
  if (typeof calculateRankings === 'function' && (results||[]).length && typeof checkTop3Positions === 'function') {
    const rk = calculateRankings(results);
    (results||[]).forEach(r => {
      if (!r || r.time == null) return;
      const pos = checkTop3Positions(r, rk);
      if (!pos) return;
      const all = [...Object.values(pos.splits||{}), ...Object.values(pos.sectors||{})];
      if (all.includes(1)) oros++;
    });
  }

  statsEl.innerHTML = `
    <article class="home-stat">
      <div class="home-stat-icon cyan">▦</div>
      <div class="home-stat-value">${sesionesMes}</div>
      <div class="home-stat-label">Sesiones este mes</div>
    </article>
    <article class="home-stat">
      <div class="home-stat-icon green">◈</div>
      <div class="home-stat-value">${totalResults}</div>
      <div class="home-stat-label">Resultados</div>
    </article>
    <article class="home-stat">
      <div class="home-stat-icon orange">🏆</div>
      <div class="home-stat-value">${oros}</div>
      <div class="home-stat-label">Oros (Top 1)</div>
    </article>
    <article class="home-stat">
      <div class="home-stat-icon purple">🏁</div>
      <div class="home-stat-value">${comps}</div>
      <div class="home-stat-label">Competiciones</div>
    </article>
  `;

  // Próximos días
  const upEl = document.getElementById('homeUpcoming');
  if (upEl) {
    const upcoming = (sessions||[])
      .filter(s => s && s.date && s.date >= todayIso)
      .sort((a,b) => a.date.localeCompare(b.date))
      .slice(0,3);
    if (!upcoming.length) {
      upEl.innerHTML = '<div class="an-empty">No tienes sesiones próximas. Crea una en el calendario.</div>';
    } else {
      upEl.innerHTML = upcoming.map(s => {
        const d = new Date(s.date + 'T00:00:00');
        const dateStr = d.toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'short'});
        const isComp = s.type === 'competition';
        const title = s.title || (isComp ? 'Competición' : 'Sesión');
        const meta = isComp
          ? `${dateStr} · ${(s.pruebas||[]).length} pruebas`
          : `${dateStr}${s.blocks && s.blocks.length ? ' · ' + s.blocks.length + ' bloques' : ''}`;
        return `
          <div class="home-row">
            <div class="home-row-icon ${isComp ? 'purple' : 'cyan'}">${isComp ? '🏁' : '◈'}</div>
            <div class="home-row-main">
              <div class="home-row-title">${esc(title)}</div>
              <div class="home-row-meta">${meta}</div>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // Últimos resultados
  const recEl = document.getElementById('homeRecent');
  if (recEl) {
    const recent = (results||[])
      .filter(r => r && r.time != null)
      .sort((a,b) => (b.createdAt||b.date||'').localeCompare(a.createdAt||a.date||''))
      .slice(0,3);
    if (!recent.length) {
      recEl.innerHTML = '<div class="an-empty">Aún no tienes resultados. Pulsa "+ Nuevo resultado" para empezar.</div>';
    } else {
      recEl.innerHTML = recent.map(r => {
        const d = new Date(r.date + 'T00:00:00');
        const dateStr = d.toLocaleDateString('es-ES',{day:'numeric',month:'short'});
        return `
          <div class="home-row">
            <div class="home-row-icon cyan">◷</div>
            <div class="home-row-main">
              <div class="home-row-title">${r.distance} m ${getDisplayStyle(r.style)}</div>
              <div class="home-row-meta">${dateStr} · ${getDisplayStart(r.start)} · ${r.poolLength} m</div>
            </div>
            <div class="home-row-time">${formatTime(r.time)}</div>
          </div>
        `;
      }).join('');
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.page));
  });
  document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.go));
  });
  const signupBtn = document.getElementById('signup');
  const loginBtn = document.getElementById('login');
  const logoutBtn = document.getElementById('logoutPlanner');
  const homeNewResult = document.getElementById('homeNewResult');
  if (homeNewResult) {
    homeNewResult.addEventListener('click', () => {
      if (typeof RF !== 'undefined') RF.open({});
    });
  }
  if (signupBtn) signupBtn.addEventListener('click', handleSignUp);
  if (loginBtn) loginBtn.addEventListener('click', handleSignIn);
  if (logoutBtn) logoutBtn.addEventListener('click', handleSignOut);

  initSupabaseAuth(user => {
    setAuthState(user);
    if (user) initCalendar();
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
