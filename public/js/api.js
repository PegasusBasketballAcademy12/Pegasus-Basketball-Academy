(function () {
  const TOKEN_KEYS = {
    participant: 'pba_participant_token',
    admin: 'pba_admin_token'
  };

  async function request(url, options = {}, authRole = null) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    if (authRole && TOKEN_KEYS[authRole]) {
      const tok = localStorage.getItem(TOKEN_KEYS[authRole]);
      if (tok) headers['X-Auth-Token'] = tok;
    }
    const res = await fetch(url, Object.assign({}, options, { headers }));
    let data = {};
    try {
      data = await res.json();
    } catch (_) {
      data = {};
    }
    if (!res.ok) {
      const err = new Error(data.error || `Request gagal (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  window.API = {
    getToken: (role) => localStorage.getItem(TOKEN_KEYS[role]) || '',
    setToken: (role, tok) => {
      if (tok) localStorage.setItem(TOKEN_KEYS[role], tok);
      else localStorage.removeItem(TOKEN_KEYS[role]);
    },
    bootstrap: () => request('/api/bootstrap'),
    register: (payload) => request('/api/register', { method: 'POST', body: JSON.stringify(payload) }),
    participantLogin: (username, password) =>
      request('/api/participant/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
    participantPortal: () => request('/api/participant/portal', {}, 'participant'),
    participantChangePassword: (oldPassword, newPassword) =>
      request('/api/participant/change-password', { method: 'POST', body: JSON.stringify({ oldPassword, newPassword }) }, 'participant'),
    adminLogin: (username, password) =>
      request('/api/admin/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
    adminData: () => request('/api/admin/data', {}, 'admin'),
    adminUpdateParticipant: (id, payload) =>
      request(`/api/admin/participants/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }, 'admin'),
    adminDeleteParticipant: (id) =>
      request(`/api/admin/participants/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin'),
    adminResetPassword: (id) =>
      request(`/api/admin/participants/${encodeURIComponent(id)}/reset-password`, { method: 'POST' }, 'admin'),
    adminSaveAttendance: (payload) =>
      request('/api/admin/attendance', { method: 'POST', body: JSON.stringify(payload) }, 'admin'),
    adminDeleteAttendance: (id) =>
      request(`/api/admin/attendance/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin'),
    adminSaveGrade: (payload) =>
      request('/api/admin/grades', { method: 'POST', body: JSON.stringify(payload) }, 'admin'),
    adminDeleteGrade: (id) =>
      request(`/api/admin/grades/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin'),
    adminCreateEvent: (payload) =>
      request('/api/admin/events', { method: 'POST', body: JSON.stringify(payload) }, 'admin'),
    adminUpdateEvent: (id, payload) =>
      request(`/api/admin/events/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }, 'admin'),
    adminDeleteEvent: (id) =>
      request(`/api/admin/events/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin'),
    adminCreateProgram: (payload) =>
      request('/api/admin/programs', { method: 'POST', body: JSON.stringify(payload) }, 'admin'),
    adminDeleteProgram: (id) =>
      request(`/api/admin/programs/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin'),
    adminSaveSettings: (payload) =>
      request('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }, 'admin'),
    eventRegister: (payload) =>
      request('/api/event-register', { method: 'POST', body: JSON.stringify(payload) }),
    adminCreateParticipant: (payload) =>
      request('/api/admin/participants', { method: 'POST', body: JSON.stringify(payload) }, 'admin'),
    adminToggleSocial: (visible) =>
      request('/api/admin/social-toggle', { method: 'POST', body: JSON.stringify({ visible }) }, 'admin'),
    adminToggleEventReg: (visible) =>
      request('/api/admin/event-reg-toggle', { method: 'POST', body: JSON.stringify({ visible }) }, 'admin'),
    adminSaveEventRegConfig: (payload) =>
      request('/api/admin/event-reg-config', { method: 'PUT', body: JSON.stringify(payload) }, 'admin'),
    adminDeleteEventReg: (id) =>
      request(`/api/admin/event-registrations/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin')
  };

  window.Utils = {
    esc(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },
    formatDate(dateStr) {
      if (!dateStr) return '-';
      const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
      if (Number.isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    },
    calcAgeGroup(birthDateStr) {
      if (!birthDateStr) return 'U-14';
      const bd = new Date(`${birthDateStr}T00:00:00`);
      if (Number.isNaN(bd.getTime())) return 'U-14';
      const today = new Date();
      let age = today.getFullYear() - bd.getFullYear();
      const m = today.getMonth() - bd.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < bd.getDate())) age--;
      if (age <= 10) return 'U-8 / U-10';
      if (age <= 12) return 'U-12';
      if (age <= 14) return 'U-14';
      if (age <= 16) return 'U-16';
      return 'U-18';
    },
    calcAge(birthDateStr) {
      if (!birthDateStr) return '-';
      const bd = new Date(`${birthDateStr}T00:00:00`);
      if (Number.isNaN(bd.getTime())) return '-';
      const today = new Date();
      let age = today.getFullYear() - bd.getFullYear();
      const m = today.getMonth() - bd.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < bd.getDate())) age--;
      return age;
    },
    calcAvg(g) {
      if (!g) return 0;
      const vals = [g.dribbling, g.passing, g.shooting, g.defense, g.fisik, g.disiplin].map(Number);
      return Math.round((vals.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0) / vals.length) * 10) / 10;
    },
    predikat(score) {
      if (score >= 90) return { label: 'A (Sangat Baik)', cls: 'badge-gold' };
      if (score >= 82) return { label: 'B+ (Baik Sekali)', cls: 'badge-blue' };
      if (score >= 75) return { label: 'B (Baik)', cls: 'badge-green' };
      if (score >= 65) return { label: 'C (Cukup)', cls: 'badge-gray' };
      return { label: 'D (Perlu Latihan)', cls: 'badge-red' };
    },
    readFileAsDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Gagal membaca file.'));
        reader.readAsDataURL(file);
      });
    },
    waLink(phone, text = '') {
      const digits = String(phone || '').replace(/\D/g, '');
      const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
      return `https://wa.me/${normalized}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
    },
    toast(message, type = 'success') {
      const container = document.getElementById('toast-container');
      if (!container) return;
      const el = document.createElement('div');
      el.className = `toast toast-${type}`;
      el.innerHTML = `<span class="toast-dot"></span><span>${this.esc(message)}</span>`;
      container.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      setTimeout(() => {
        el.classList.remove('show');
        setTimeout(() => el.remove(), 260);
      }, 3600);
    },
    openModal(html, wide = false) {
      const backdrop = document.getElementById('modal-root');
      const dialog = document.getElementById('modal-dialog');
      const body = document.getElementById('modal-body');
      if (!backdrop || !body) return;
      dialog.classList.toggle('modal-wide', wide);
      body.innerHTML = html;
      backdrop.classList.remove('hidden');
      document.body.classList.add('modal-open');
      if (window.hydrateIcons) window.hydrateIcons(body);
    },
    closeModal() {
      const backdrop = document.getElementById('modal-root');
      if (!backdrop) return;
      backdrop.classList.add('hidden');
      document.body.classList.remove('modal-open');
    }
  };
})();
