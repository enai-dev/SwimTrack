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
