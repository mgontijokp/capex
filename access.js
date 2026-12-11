(() => {
  'use strict';
  const users = [{ login: 'kpmg', salt: '6d228cc63df162f5100e8e607853557d', hash: 'fff2f2fd9665bc29f6e72edcb4daf57011a123ef7ef5d4b5a5d8dc6ab09f03a0', name: 'KPMG' }, { login: 'jmendes', salt: '593a45959eb500c4bc6406fbb75aa512', hash: '70f0f9a8b0fc10ccdd446376daaf44c7595db203bd51c87cb5a07ac83c24cf43', name: 'J. Mendes' }];
  const sessionKey = 'capex-demo-session-v1', historyKey = 'capex-demo-access-history-v1';
  const $ = id => document.getElementById(id);
  const screen = $('access-screen'), shell = $('app-shell'), dialog = $('access-history');
  function readHistory() { try { const value = JSON.parse(localStorage.getItem(historyKey) || '[]'); return Array.isArray(value) ? value : []; } catch (_) { return []; } }
  function saveHistory(user) {
    try { const history = readHistory(); history.unshift({ login: user.login, name: user.name, at: new Date().toISOString() }); localStorage.setItem(historyKey, JSON.stringify(history.slice(0, 100))); return true; } catch (_) { return false; }
  }
  function showApp(user) { screen.hidden = true; shell.hidden = false; $('access-current-user').textContent = user.name; }
  function showLogin() { shell.hidden = true; screen.hidden = false; $('access-password').value = ''; $('access-error').hidden = true; $('access-user').focus(); }
  function renderHistory() {
    const list = $('access-history-list'); list.replaceChildren(); const history = readHistory();
    if (!history.length) { const empty = document.createElement('p'); empty.className = 'access-empty'; empty.textContent = 'Nenhum acesso registrado neste navegador.'; list.appendChild(empty); return; }
    const table = document.createElement('table'), header = document.createElement('tr');
    ['Usu\u00e1rio', 'Login', 'Data e hora'].forEach(value => { const th = document.createElement('th'); th.textContent = value; header.appendChild(th); }); table.appendChild(header);
    history.forEach(entry => { const row = document.createElement('tr'); const date = new Date(entry.at); [entry.name, entry.login, Number.isNaN(date.getTime()) ? '\u2014' : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'America/Sao_Paulo' }).format(date)].forEach(value => { const cell = document.createElement('td'); cell.textContent = value; row.appendChild(cell); }); table.appendChild(row); });
    const scroll = document.createElement('div'); scroll.className = 'scroll'; scroll.appendChild(table); list.appendChild(scroll);
  }
  function closeHistory() { dialog.hidden = true; $('access-history-button').focus(); }
  async function deriveHash(password, saltHex) {
    const salt = Uint8Array.from(saltHex.match(/.{2}/g), value => parseInt(value, 16));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 150000 }, key, 256);
    return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
  }
  $('access-form').addEventListener('submit', async event => {
    event.preventDefault(); const login = $('access-user').value.trim().toLowerCase(), password = $('access-password').value;
    const submit = event.currentTarget.querySelector('button[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      const user = users.find(item => item.login === login);
      if (!crypto.subtle) throw new Error('Web Crypto unavailable');
      if (!user || await deriveHash(password, user.salt) !== user.hash) { $('access-error').textContent = 'Login ou senha inv\u00e1lidos.'; $('access-error').hidden = false; $('access-password').value = ''; $('access-password').focus(); return; }
      const saved = saveHistory(user); try { sessionStorage.setItem(sessionKey, user.login); } catch (_) {}
      $('access-error').hidden = true; $('access-password').value = ''; showApp(user);
      if (!saved) { $('access-storage-warning').hidden = false; }
    } catch (_) {
      $('access-error').textContent = 'N\u00e3o foi poss\u00edvel validar a senha. Abra o sistema pelo servidor local ou por HTTPS.'; $('access-error').hidden = false;
    } finally { submit.disabled = false; }
  });
  $('access-history-button').addEventListener('click', () => { renderHistory(); dialog.hidden = false; $('access-history-close').focus(); });
  $('access-history-close').addEventListener('click', closeHistory);
  dialog.addEventListener('click', event => { if (event.target === dialog) closeHistory(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !dialog.hidden) closeHistory(); });
  $('access-logout').addEventListener('click', () => { try { sessionStorage.removeItem(sessionKey); } catch (_) {} showLogin(); });
  let login; try { login = sessionStorage.getItem(sessionKey); } catch (_) {} const user = users.find(item => item.login === login); if (user) showApp(user); else showLogin();
})();
