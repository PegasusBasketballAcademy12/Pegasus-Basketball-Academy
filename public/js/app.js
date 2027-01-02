(function () {
  const esc = (s) => Utils.esc(s);

  const state = {
    route: 'beranda',
    publicData: {
      settings: {
        clubName: 'Pegasus Basketball Academy',
        region: 'Tanah Bumbu',
        tagline: 'One For All',
        adminPhone: '6281258482194',
        adminDisplayPhone: '081258482194',
        email: 'academypegasus9@gmail.com',
        address: 'Lapangan Semi Indoor Hutan Kota Batulicin\nLapangan Bima Sakti Kodeco Simpang Empat',
        officeHours: 'Senin – Minggu, 15.00 – 21.00 WITA',
        eventRegVisible: true,
        socialVisible: true,
        social: {},
        driveAlbums: []
      },
      eventRegConfig: null,
      programs: [],
      events: [],
      stats: { athletes: 0, programs: 0, events: 0, achievements: 0 }
    },
    homeEventFilter: 'Semua',
    galleryTab: 'semua',
    lastRegistration: null,
    prefillUsername: '',
    participantSession: null,
    participantTab: 'biodata',
    adminData: null,
    adminUser: null,
    adminTab: 'events',
    heroIndex: 0,
    heroTimer: null
  };

  function renderHeaderSocials() {
    const el = document.getElementById('topbar-socials');
    if (!el) return;
    if (state.publicData.settings.socialVisible === false) {
      el.innerHTML = '';
      el.classList.add('hidden');
      return;
    }
    el.classList.remove('hidden');
    const s = state.publicData.settings.social || {};
    const items = [
      ['facebook', s.facebook || 'https://facebook.com', 'Facebook'],
      ['instagram', s.instagram || 'https://instagram.com', 'Instagram'],
      ['youtube', s.youtube || 'https://youtube.com', 'YouTube'],
      ['tiktok', s.tiktok || 'https://tiktok.com', 'TikTok']
    ];
    el.innerHTML = items
      .map(
        ([icon, url, label]) =>
          `<a href="${esc(url)}" target="_blank" rel="noopener" class="social-circle" title="${label}" aria-label="${label}">${Icon(icon, 15)}</a>`
      )
      .join('');
  }

  function updateHeaderSession() {
    const loginBtn = document.getElementById('btn-top-login');
    if (!loginBtn) return;
    if (state.participantSession) {
      loginBtn.classList.add('active-session');
      loginBtn.innerHTML = `${Icon('user', 16)} <span>${esc(state.participantSession.participant.nickname)}</span>`;
    } else {
      loginBtn.classList.remove('active-session');
      loginBtn.innerHTML = `${Icon('user', 16)} <span>Login</span>`;
    }
  }

  // Hero Slider: Slide 1 = Official Pegasus Header (Image 2), Slide 2+ = Admin Events/Achievements
  function renderHeroSlider() {
    const region = document.getElementById('hero-region');
    const slider = document.getElementById('hero-slider');
    const controls = document.getElementById('hero-controls');
    if (!region || !slider || !controls) return;

    const isHome = state.route === 'beranda';
    region.classList.toggle('compact-hero', !isHome);

    const featuredEvents = isHome
      ? (state.publicData.events || []).filter((e) => e.showOnHome !== false && e.featuredSlide !== false).slice(0, 4)
      : [];

    const slides = [
      {
        type: 'banner',
        html: `<img src="/assets/pegasus-header.jpg" alt="Pegasus Basketball Academy Tanah Bumbu - One For All" class="hero-slide-banner-img" />`
      },
      ...featuredEvents.map((evt) => {
        const words = evt.title.split(' ');
        const mid = Math.ceil(words.length / 2);
        const firstHalf = words.slice(0, mid).join(' ');
        const secondHalf = words.slice(mid).join(' ');
        return {
          type: 'event',
          evt,
          html: `
            <img src="${esc(evt.imageUrl || '/assets/event-championship.jpg')}" alt="${esc(evt.title)}" class="hero-bg" />
            <div class="container" style="position:relative;z-index:2;">
              <div class="hero-event-content">
                <span class="hero-kicker">${Icon(evt.category === 'Prestasi' ? 'trophy' : 'calendar', 14)} ${esc(evt.resultBadge || evt.category)}</span>
                <h2 class="hero-event-title">${esc(firstHalf)} <span class="gold">${esc(secondHalf)}</span></h2>
                <p class="hero-event-desc">${esc((evt.description || '').slice(0, 165))}${(evt.description || '').length > 165 ? '...' : ''}</p>
                <div class="hero-event-meta">
                  <span>${Icon('calendar', 15)} ${esc(Utils.formatDate(evt.date))}</span>
                  ${evt.location ? `<span>${Icon('mapPin', 15)} ${esc(evt.location)}</span>` : ''}
                </div>
                <div class="hero-cta-row">
                  <button type="button" class="btn btn-blue btn-lg" data-hero-evt="${esc(evt.id)}">LIHAT DETAIL</button>
                  <button type="button" class="btn btn-gold btn-lg" data-nav="registrasi">DAFTAR SEKARANG</button>
                </div>
              </div>
            </div>
          `
        };
      })
    ];

    if (state.heroIndex >= slides.length) state.heroIndex = 0;

    slider.innerHTML = slides
      .map(
        (s, idx) =>
          `<div class="hero-slide ${s.type === 'event' ? 'hero-slide-event' : ''} ${idx === state.heroIndex ? 'active' : ''}">${s.html}</div>`
      )
      .join('');

    if (slides.length > 1) {
      slider.insertAdjacentHTML(
        'beforeend',
        `<button type="button" class="hero-arrow prev" id="hero-prev" aria-label="Slide Sebelumnya">${Icon('chevronLeft', 22)}</button>
         <button type="button" class="hero-arrow next" id="hero-next" aria-label="Slide Berikutnya">${Icon('chevronRight', 22)}</button>`
      );
      controls.innerHTML = slides
        .map(
          (_, idx) =>
            `<button type="button" class="hero-dot ${idx === state.heroIndex ? 'active' : ''}" data-dot="${idx}" aria-label="Slide ${idx + 1}"></button>`
        )
        .join('');
    } else {
      controls.innerHTML = '';
    }

    function setSlide(idx) {
      state.heroIndex = (idx + slides.length) % slides.length;
      slider.querySelectorAll('.hero-slide').forEach((el, i) => el.classList.toggle('active', i === state.heroIndex));
      controls.querySelectorAll('.hero-dot').forEach((el, i) => el.classList.toggle('active', i === state.heroIndex));
    }

    slider.querySelector('#hero-prev')?.addEventListener('click', () => setSlide(state.heroIndex - 1));
    slider.querySelector('#hero-next')?.addEventListener('click', () => setSlide(state.heroIndex + 1));
    controls.querySelectorAll('.hero-dot').forEach((dot) => {
      dot.addEventListener('click', () => setSlide(Number(dot.getAttribute('data-dot'))));
    });
    slider.querySelectorAll('[data-hero-evt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const evt = state.publicData.events.find((e) => e.id === btn.getAttribute('data-hero-evt'));
        if (evt) PublicViews.openEventModal(evt);
      });
    });

    if (state.heroTimer) clearInterval(state.heroTimer);
    if (slides.length > 1) {
      state.heroTimer = setInterval(() => setSlide(state.heroIndex + 1), 6500);
    }
  }

  function renderFooter() {
    const footer = document.getElementById('site-footer');
    if (!footer) return;
    const s = state.publicData.settings;
    const soc = s.social || {};
    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="brand-lockup" style="margin-bottom:14px;">
              <img src="/assets/pegasus-crest.png" alt="Logo Pegasus" class="brand-crest" />
              <div class="brand-text">
                <div class="brand-title"><span class="gold">PEGASUS</span> <span class="white">BASKETBALL</span></div>
                <div class="brand-sub-row"><span class="brand-sub">TANAH BUMBU • ONE FOR ALL</span></div>
              </div>
            </div>
            <p style="font-size:0.87rem;color:#cbd5e1;margin:0 0 14px;max-width:380px;">
              Akademi bola basket pembinaan usia dini hingga remaja di Tanah Bumbu. Membentuk atlet disiplin, berkarakter, dan berprestasi.
            </p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a href="${esc(Utils.waLink(s.adminPhone, 'Halo Admin Pegasus Basketball Academy, saya ingin bertanya tentang program latihan.'))}" target="_blank" rel="noopener" class="btn btn-gold btn-sm">
                ${Icon('whatsapp', 16)} Chat Admin Sekarang
              </a>
              <button type="button" class="btn btn-outline btn-sm" id="btn-install-pwa" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.4);">
                ${Icon('download', 15)} Pasang di HP / Tablet
              </button>
            </div>
          </div>

          <div>
            <h3 class="footer-heading">Menu Utama</h3>
            <ul class="footer-links">
              <li><a href="#beranda" data-nav="beranda">Beranda</a></li>
              <li><a href="#program" data-nav="program">Program Kami</a></li>
              <li><a href="#registrasi" data-nav="registrasi">Registrasi</a></li>
              <li><a href="#login" data-nav="login">Login Peserta</a></li>
              <li><a href="#galeri" data-nav="galeri">Galeri & Drive</a></li>
              <li><a href="#tentang" data-nav="tentang">Tentang Kami</a></li>
              ${s.eventRegVisible !== false ? '<li><a href="#pendaftaran-event" data-nav="pendaftaran-event">Pendaftaran Event</a></li>' : ''}
              <li><a href="#admin" data-nav="admin">Panel Admin</a></li>
            </ul>
          </div>

          <div>
            <h3 class="footer-heading">Hubungi Kami</h3>
            <ul class="footer-contact-list">
              <li>${Icon('phone', 17)} <div><strong>Admin / WhatsApp:</strong><br/><a href="${esc(Utils.waLink(s.adminPhone || '6281258482194', 'Halo Admin Pegasus Basketball Academy!'))}" target="_blank" rel="noopener" style="color:var(--gold-400);font-weight:700;">${esc(s.adminDisplayPhone || '081258482194')}</a></div></li>
              <li>${Icon('mail', 17)} <div>${esc(s.email || 'academypegasus9@gmail.com')}</div></li>
              <li>${Icon('mapPin', 17)} <div style="white-space:pre-line;">${esc(s.address || 'Lapangan Semi Indoor Hutan Kota Batulicin\nLapangan Bima Sakti Kodeco Simpang Empat')}</div></li>
            </ul>
            ${
              s.socialVisible !== false
                ? `<div class="footer-socials">
                    <a href="${esc(soc.instagram || 'https://instagram.com')}" target="_blank" rel="noopener" class="footer-social-btn">${Icon('instagram', 15)} Instagram</a>
                    <a href="${esc(soc.facebook || 'https://facebook.com')}" target="_blank" rel="noopener" class="footer-social-btn">${Icon('facebook', 15)} Facebook</a>
                    <a href="${esc(soc.youtube || 'https://youtube.com')}" target="_blank" rel="noopener" class="footer-social-btn">${Icon('youtube', 15)} YouTube</a>
                    <a href="${esc(soc.tiktok || 'https://tiktok.com')}" target="_blank" rel="noopener" class="footer-social-btn">${Icon('tiktok', 15)} TikTok</a>
                  </div>`
                : ''
            }
          </div>
        </div>
        <div class="footer-bottom">
          <div>© ${new Date().getFullYear()} <strong>Pegasus Basketball Academy Tanah Bumbu</strong>. All rights reserved.</div>
          <div>One For All • Sistem Informasi & Portal Atlet Digital</div>
        </div>
      </div>
    `;
    footer.querySelector('#btn-install-pwa')?.addEventListener('click', promptInstallApp);
  }

  let deferredInstallPrompt = null;

  function promptInstallApp() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(() => { deferredInstallPrompt = null; }).catch(() => {});
      return;
    }
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    Utils.openModal(`
      <div style="text-align:center;">
        <img src="/assets/icon-192.png" alt="Pegasus BA" style="width:76px;height:76px;border-radius:18px;margin:0 auto 12px;border:2px solid var(--gold-500);box-shadow:var(--shadow-md);" />
        <h2 style="font-family:var(--font-display);font-size:1.55rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 8px;">Pasang Shortcut Pegasus BA</h2>
        <p style="font-size:0.88rem;color:var(--ink-500);margin:0 0 18px;">Buka website seperti aplikasi langsung dari layar utama HP atau tablet Anda (mendukung auto-rotate).</p>
        <div style="text-align:left;display:flex;flex-direction:column;gap:12px;font-size:0.88rem;">
          <div class="kv-item" style="${isIos ? 'border-color:var(--gold-500);background:#fffbeb;' : ''}">
            <div class="kv-label" style="color:var(--navy-900);">iPhone / iPad (Safari)</div>
            <ol style="margin:6px 0 0;padding-left:18px;color:var(--ink-700);line-height:1.6;">
              <li>Buka website ini di browser <strong>Safari</strong>.</li>
              <li>Ketuk ikon <strong>Bagikan (Share / kotak panah atas)</strong> di bagian bawah/atas layar.</li>
              <li>Pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.</li>
              <li>Ketuk <strong>Tambah (Add)</strong> — ikon Pegasus BA langsung muncul!</li>
            </ol>
          </div>
          <div class="kv-item" style="${!isIos ? 'border-color:var(--blue-600);background:#eff6ff;' : ''}">
            <div class="kv-label" style="color:var(--navy-900);">Android / Tablet (Chrome / Edge)</div>
            <ol style="margin:6px 0 0;padding-left:18px;color:var(--ink-700);line-height:1.6;">
              <li>Buka website ini di browser <strong>Google Chrome</strong>.</li>
              <li>Ketuk ikon <strong>titik tiga (⋮)</strong> di pojok kanan atas.</li>
              <li>Pilih <strong>Tambahkan ke layar utama</strong> atau <strong>Instal aplikasi</strong>.</li>
              <li>Ketuk <strong>Instal</strong> — selesai!</li>
            </ol>
          </div>
        </div>
        <div style="margin-top:18px;">
          <button type="button" class="btn btn-navy" onclick="Utils.closeModal()">Mengerti</button>
        </div>
      </div>
    `);
  }

  function updateActiveNav() {
    const visible = state.publicData.settings.eventRegVisible !== false;
    const navEvtItem = document.getElementById('nav-item-pendaftaran-event');
    if (navEvtItem) navEvtItem.classList.toggle('hidden', !visible);

    document.querySelectorAll('#nav-links a').forEach((a) => {
      a.classList.toggle('active', a.getAttribute('data-nav') === state.route);
    });
    const admPill = document.getElementById('btn-top-admin');
    if (admPill) admPill.classList.toggle('active-nav', state.route === 'admin');
  }

  async function refreshPublicData() {
    const data = await API.bootstrap();
    state.publicData = data;
    updateActiveNav();
    renderHeaderSocials();
    renderFooter();
    renderHeroSlider();
  }

  async function navigate(rawRoute, pushHash = true) {
    const cleanHash = String(rawRoute || 'beranda').replace(/^#/, '');
    if (cleanHash.startsWith('verifikasi/')) {
      const ktaCode = decodeURIComponent(cleanHash.slice('verifikasi/'.length)).trim();
      state.route = 'verifikasi';
      if (pushHash && window.location.hash !== `#${cleanHash}`) {
        window.location.hash = `#${cleanHash}`;
      }
      document.getElementById('nav-links')?.classList.remove('open');
      updateActiveNav();
      renderHeroSlider();
      const main = document.getElementById('app-main');
      await PublicViews.renderVerifyKta(main, state, ktaCode);
      if (window.hydrateIcons) window.hydrateIcons(main);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const allowed = ['beranda', 'program', 'registrasi', 'login', 'admin', 'galeri', 'tentang', 'pendaftaran-event'];
    const target = allowed.includes(cleanHash) ? cleanHash : 'beranda';
    state.route = target;
    if (pushHash && window.location.hash !== `#${target}`) {
      window.location.hash = `#${target}`;
    }

    document.getElementById('nav-links')?.classList.remove('open');
    updateActiveNav();
    renderHeroSlider();

    const main = document.getElementById('app-main');
    if (target === 'beranda') PublicViews.renderHome(main, state);
    else if (target === 'program') PublicViews.renderPrograms(main, state);
    else if (target === 'galeri') PublicViews.renderGallery(main, state);
    else if (target === 'tentang') PublicViews.renderAbout(main, state);
    else if (target === 'pendaftaran-event') PublicViews.renderEventRegistration(main, state);
    else if (target === 'registrasi') ParticipantViews.renderRegistration(main, state);
    else if (target === 'login') ParticipantViews.renderLoginPortal(main, state);
    else if (target === 'admin') {
      if (API.getToken('admin') && !state.adminData) {
        try {
          state.adminData = await API.adminData();
        } catch (_) {
          API.setToken('admin', '');
          state.adminData = null;
        }
      }
      AdminViews.renderAdmin(main, state);
    }

    if (window.hydrateIcons) window.hydrateIcons(main);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function bindGlobalEvents() {
    // Delegated navigation click handler
    document.body.addEventListener('click', (e) => {
      const navEl = e.target.closest('[data-nav]');
      if (navEl) {
        e.preventDefault();
        navigate(navEl.getAttribute('data-nav'));
      }
    });

    // Mobile drawer toggle
    document.getElementById('mobile-menu-toggle')?.addEventListener('click', () => {
      document.getElementById('nav-links')?.classList.toggle('open');
    });

    // Search form
    document.getElementById('nav-search-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('nav-search-input').value.trim();
      if (q) PublicViews.showSearchResults(q, state);
    });

    // Modal close
    document.getElementById('modal-close')?.addEventListener('click', () => Utils.closeModal());
    document.getElementById('modal-root')?.addEventListener('click', (e) => {
      if (e.target.id === 'modal-root') Utils.closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') Utils.closeModal();
    });

    window.addEventListener('hashchange', () => {
      const h = window.location.hash.replace('#', '') || 'beranda';
      if (h !== state.route) navigate(h, false);
    });
  }

  async function init() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
    });

    if (window.hydrateIcons) window.hydrateIcons(document);
    bindGlobalEvents();

    try {
      await refreshPublicData();
    } catch (err) {
      Utils.toast('Gagal terhubung ke server localhost. Pastikan server berjalan.', 'error');
      renderHeaderSocials();
      renderFooter();
    }

    // Restore participant session if token exists
    if (API.getToken('participant')) {
      try {
        state.participantSession = await API.participantPortal();
      } catch (_) {
        API.setToken('participant', '');
        state.participantSession = null;
      }
    }
    updateHeaderSession();

    const initial = window.location.hash.replace('#', '') || 'beranda';
    navigate(initial, false);
  }

  window.App = {
    navigate,
    refreshPublicData,
    renderHeaderSocials,
    renderFooter,
    updateHeaderSession
  };

  document.addEventListener('DOMContentLoaded', init);
})();
