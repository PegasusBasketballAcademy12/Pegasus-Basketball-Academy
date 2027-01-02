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
      err.code = data.code || '';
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
    verifyKta: (noKta) => request(`/api/verify/${encodeURIComponent(noKta)}`),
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
      request(`/api/admin/event-registrations/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin'),
    adminStorageUsage: () =>
      request('/api/admin/storage-usage', {}, 'admin')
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
    formatBytes(bytes) {
      const b = Number(bytes) || 0;
      if (b < 1024) return `${b} B`;
      if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
      if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(2)} MB`;
      return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    },
    compressImageForUpload(file, opts = {}) {
      const maxWidth = opts.maxWidth || 1200;
      const maxHeight = opts.maxHeight || 1200;
      const quality = opts.quality || 0.78;
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');

      if (isPdf) {
        return this.readFileAsDataUrl(file).then((dataUrl) => ({
          dataUrl,
          fileName: file.name || 'dokumen.pdf',
          originalBytes: file.size || 0,
          compressedBytes: file.size || 0,
          isCompressed: false
        }));
      }

      return new Promise((resolve, reject) => {
        const isHeic = /\.(heic|heif)$/i.test(file.name || '') || /image\/hei[cf]/i.test(file.type || '');
        const objUrl = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          try {
            let w = img.naturalWidth || img.width;
            let h = img.naturalHeight || img.height;
            const ratio = Math.min(1, maxWidth / w, maxHeight / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);

            // Smart compression: lower quality slightly if still > 220 KB
            let q = quality;
            let dataUrl = canvas.toDataURL('image/jpeg', q);
            const approxBytes = (du) => Math.round(((du.length - du.indexOf(',') - 1) * 3) / 4);
            while (approxBytes(dataUrl) > (opts.targetMaxBytes || 240 * 1024) && q > 0.45) {
              q -= 0.08;
              dataUrl = canvas.toDataURL('image/jpeg', q);
            }

            const baseName = String(file.name || 'gambar').replace(/\.[^.]+$/, '');
            const compressedBytes = approxBytes(dataUrl);
            URL.revokeObjectURL(objUrl);
            resolve({
              dataUrl,
              fileName: `${baseName}.jpg`,
              originalBytes: file.size || compressedBytes,
              compressedBytes,
              isCompressed: true
            });
          } catch (err) {
            URL.revokeObjectURL(objUrl);
            reject(new Error('Gagal mengompres gambar. Silakan pilih file JPG atau PNG.'));
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(objUrl);
          if (isHeic) {
            reject(new Error('Format foto HEIC (iPhone) tidak dapat dibaca oleh browser ini. Silakan ubah ke JPG/PNG (atau screenshot foto tersebut) lalu upload kembali.'));
          } else {
            reject(new Error('File gambar tidak valid atau rusak. Gunakan format JPG, PNG, atau WEBP.'));
          }
        };
        img.src = objUrl;
      });
    },
    preparePhotoForUpload(file, maxWidth = 640, maxHeight = 800) {
      return this.compressImageForUpload(file, {
        maxWidth,
        maxHeight,
        quality: 0.78,
        targetMaxBytes: 120 * 1024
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
