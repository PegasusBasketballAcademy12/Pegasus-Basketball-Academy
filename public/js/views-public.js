(function () {
  const esc = (s) => Utils.esc(s);

  function renderEventCard(evt) {
    const isPrestasi = evt.category === 'Prestasi';
    return `
      <article class="event-card" data-event-id="${esc(evt.id)}">
        <div class="event-card-media">
          <img src="${esc(evt.imageUrl || '/assets/event-championship.jpg')}" alt="${esc(evt.title)}" loading="lazy" />
          <span class="event-cat-pill ${isPrestasi ? 'prestasi' : 'event'}">${isPrestasi ? 'Prestasi' : 'Event'}</span>
          ${evt.resultBadge ? `<span class="event-result-pill">${esc(evt.resultBadge)}</span>` : ''}
        </div>
        <div class="event-card-body">
          <div class="event-meta">
            <span>${Icon('calendar', 14)} ${esc(Utils.formatDate(evt.date))}</span>
            ${evt.location ? `<span>${Icon('mapPin', 14)} ${esc(evt.location)}</span>` : ''}
          </div>
          <h3 class="event-card-title">${esc(evt.title)}</h3>
          <p class="event-card-desc">${esc(evt.description || '')}</p>
          <div class="event-card-foot">
            <span>Lihat Detail Lengkap</span>
            ${Icon('arrowRight', 16)}
          </div>
        </div>
      </article>
    `;
  }

  function openEventModal(evt) {
    const isPrestasi = evt.category === 'Prestasi';
    const html = `
      <div style="margin:-28px -28px 20px;overflow:hidden;border-radius:18px 18px 0 0;position:relative;aspect-ratio:16/9;background:#051329;">
        <img src="${esc(evt.imageUrl || '/assets/event-championship.jpg')}" alt="${esc(evt.title)}" style="width:100%;height:100%;object-fit:cover;" />
        <span class="event-cat-pill ${isPrestasi ? 'prestasi' : 'event'}" style="top:16px;left:16px;">${esc(evt.category)}</span>
        ${evt.resultBadge ? `<span class="event-result-pill" style="bottom:16px;right:16px;">${esc(evt.resultBadge)}</span>` : ''}
      </div>
      <div class="event-meta" style="margin-bottom:10px;">
        <span>${Icon('calendar', 15)} ${esc(Utils.formatDate(evt.date))}</span>
        ${evt.location ? `<span>${Icon('mapPin', 15)} ${esc(evt.location)}</span>` : ''}
      </div>
      <h2 style="font-family:var(--font-display);font-size:1.85rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 12px;line-height:1.12;">${esc(evt.title)}</h2>
      <p style="color:var(--ink-700);line-height:1.7;margin:0 0 22px;white-space:pre-line;">${esc(evt.description || 'Dokumentasi resmi kegiatan Pegasus Basketball Academy Tanah Bumbu.')}</p>
      <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">
        <button type="button" class="btn btn-outline" onclick="Utils.closeModal()">Tutup</button>
        <button type="button" class="btn btn-red" onclick="Utils.closeModal(); App.navigate('registrasi')">${Icon('userPlus', 16)} Daftar Sekarang</button>
      </div>
    `;
    Utils.openModal(html, true);
  }

  function renderProgramCard(prog) {
    return `
      <div class="program-card">
        <div class="program-top" style="background:linear-gradient(135deg, ${esc(prog.color || '#1565C0')} 0%, #071934 100%);">
          <span class="program-level">${esc(prog.level || 'Program')}</span>
          <div class="program-code">${esc(prog.code)}</div>
          <div class="program-name">${esc(prog.name)}</div>
        </div>
        <div class="program-body">
          <div class="program-info-row">${Icon('users', 16)} <div><strong>Kelompok Usia:</strong> ${esc(prog.ageRange)} (${esc(prog.quota || '20 Atlet')})</div></div>
          <div class="program-info-row">${Icon('calendar', 16)} <div><strong>Hari Latihan:</strong> ${esc(prog.days)}</div></div>
          <div class="program-info-row">${Icon('clock', 16)} <div><strong>Jam Latihan:</strong> ${esc(prog.time)}</div></div>
          <div class="program-info-row">${Icon('mapPin', 16)} <div><strong>Lokasi:</strong> ${esc(prog.location)}</div></div>
          <div class="program-info-row">${Icon('award', 16)} <div><strong>Pelatih:</strong> ${esc(prog.coach)}</div></div>
          <div class="program-focus">${esc(prog.focus)}</div>
          <div style="margin-top:auto;padding-top:8px;">
            <button type="button" class="btn btn-blue btn-sm" style="width:100%;" data-nav="registrasi">
              ${Icon('userPlus', 15)} Gabung Kelas ${esc(prog.code)}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function bindEventCards(container, events) {
    container.querySelectorAll('[data-event-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-event-id');
        const evt = events.find((e) => e.id === id);
        if (evt) openEventModal(evt);
      });
    });
  }

  // ==================== 1. BERANDA ====================
  function renderHome(container, state) {
    const { events, programs, stats, settings } = state.publicData;
    const homeEvents = events.filter((e) => e.showOnHome !== false);
    const activeFilter = state.homeEventFilter || 'Semua';
    const filteredEvents =
      activeFilter === 'Semua' ? homeEvents : homeEvents.filter((e) => e.category === activeFilter);
    const driveAlbums = settings.driveAlbums || [];

    container.innerHTML = `
      <div class="container stats-strip-wrap">
        <div class="stats-strip">
          <div class="stat-item">
            <div class="stat-icon blue">${Icon('users', 24)}</div>
            <div>
              <div class="stat-value">${stats.athletes}+</div>
              <div class="stat-label">Atlet Terdaftar</div>
            </div>
          </div>
          <div class="stat-item">
            <div class="stat-icon gold">${Icon('trophy', 24)}</div>
            <div>
              <div class="stat-value">${stats.achievements}</div>
              <div class="stat-label">Prestasi Klub</div>
            </div>
          </div>
          <div class="stat-item">
            <div class="stat-icon red">${Icon('calendar', 24)}</div>
            <div>
              <div class="stat-value">${stats.events}</div>
              <div class="stat-label">Event & Turnamen</div>
            </div>
          </div>
          <div class="stat-item">
            <div class="stat-icon navy">${Icon('target', 24)}</div>
            <div>
              <div class="stat-value">${stats.programs}</div>
              <div class="stat-label">Kelompok Umur</div>
            </div>
          </div>
        </div>
      </div>

      <!-- PRESTASI & EVENT TERBARU (AUTO-SYNC DARI MENU ADMIN) -->
      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <div class="section-eyebrow">Update Resmi Klub</div>
              <h2 class="section-title">Prestasi & Event Yang Diikuti</h2>
              <p class="section-desc">Menampilkan secara langsung seluruh prestasi, kejuaraan, dan event terbaru yang di-upload melalui panel Admin Pegasus Basketball Academy.</p>
            </div>
            <div class="filter-bar" id="home-event-filters">
              ${['Semua', 'Prestasi', 'Event']
                .map((f) => `<button type="button" class="filter-btn ${activeFilter === f ? 'active' : ''}" data-filter="${f}">${f}</button>`)
                .join('')}
            </div>
          </div>

          ${
            filteredEvents.length
              ? `<div class="grid-3">${filteredEvents.map(renderEventCard).join('')}</div>`
              : `<div class="empty-state">
                  <div style="margin-bottom:8px;color:var(--ink-400);">${Icon('trophy', 38)}</div>
                  <p>Belum ada data ${esc(activeFilter)} yang ditampilkan di beranda. Upload melalui menu <strong>Admin</strong>.</p>
                </div>`
          }
        </div>
      </section>

      <!-- PROGRAM & JADWAL PREVIEW -->
      <section class="section section-alt">
        <div class="container">
          <div class="section-head">
            <div>
              <div class="section-eyebrow">Pembinaan Berjenjang</div>
              <h2 class="section-title">Program & Kelompok Umur</h2>
              <p class="section-desc">Kurikulum latihan terstruktur mulai usia dini (U-8) hingga kompetitif elit (U-18) bersama pelatih berpengalaman Tanah Bumbu.</p>
            </div>
            <button type="button" class="btn btn-navy" data-nav="program">
              Lihat Semua Jadwal ${Icon('arrowRight', 16)}
            </button>
          </div>
          <div class="grid-3">
            ${programs.slice(0, 3).map(renderProgramCard).join('')}
          </div>
        </div>
      </section>

      <!-- CTA BERGABUNG -->
      <section class="section">
        <div class="container">
          <div class="cta-banner">
            <div>
              <h2>Siap Tumbuh Bersama <span>Pegasus?</span></h2>
              <p>Daftar online sekarang dalam 2 menit! Dapatkan <strong>Bukti PDF Data Diri</strong>, <strong>No. KTA Digital (PBA...)</strong>, serta akun login otomatis untuk memantau presensi dan rapor capaian latihan.</p>
            </div>
            <div class="cta-actions">
              <button type="button" class="btn btn-gold btn-lg" data-nav="registrasi">${Icon('userPlus', 18)} Daftar Sekarang</button>
              <a href="${esc(Utils.waLink(settings.adminPhone, 'Halo Admin Pegasus Basketball Academy, saya ingin informasi pendaftaran atlet baru.'))}" target="_blank" rel="noopener" class="btn btn-outline btn-lg" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.45);">
                ${Icon('whatsapp', 18)} Hubungi Admin
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- GALERI DOKUMENTASI GOOGLE DRIVE PREVIEW -->
      <section class="section section-alt">
        <div class="container">
          <div class="drive-banner" style="margin-bottom:0;">
            <div style="display:flex;align-items:center;gap:16px;">
              <div style="width:58px;height:58px;border-radius:14px;background:rgba(255,208,44,0.18);border:2px solid var(--gold-400);display:flex;align-items:center;justify-content:center;color:var(--gold-400);flex-shrink:0;">
                ${Icon('folder', 28)}
              </div>
              <div>
                <div style="font-size:0.74rem;font-weight:800;letter-spacing:0.12em;color:var(--gold-400);text-transform:uppercase;">Google Drive Integrated</div>
                <h2 style="font-family:var(--font-display);font-size:1.7rem;margin:2px 0 4px;text-transform:uppercase;color:#fff;">Galeri & Dokumentasi Klub</h2>
                <p style="margin:0;color:#cbd5e1;font-size:0.9rem;">Seluruh foto & video latihan serta turnamen tersimpan rapi di Google Drive resmi Pegasus Basketball Academy.</p>
              </div>
            </div>
            <button type="button" class="btn btn-gold" data-nav="galeri">
              ${Icon('folder', 16)} Buka Galeri Lengkap
            </button>
          </div>
        </div>
      </section>
    `;

    bindEventCards(container, events);
    container.querySelectorAll('#home-event-filters .filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.homeEventFilter = btn.getAttribute('data-filter');
        renderHome(container, state);
      });
    });
  }

  // ==================== 2. PROGRAM KAMI ====================
  function renderPrograms(container, state) {
    const { programs } = state.publicData;
    container.innerHTML = `
      <div class="page-header-band">
        <div class="container">
          <div class="section-eyebrow">Pegasus Basketball Academy</div>
          <h1 class="section-title">Program Kami — Jadwal Latihan & Kelompok Umur</h1>
          <p class="section-desc">Pilih kelompok umur yang sesuai dengan tahun kelahiran atlet. Saat mendaftar online, sistem otomatis menyesuaikan kelompok umur berdasarkan tanggal lahir.</p>
        </div>
      </div>

      <section class="section">
        <div class="container">
          <div class="grid-3" style="margin-bottom:44px;">
            ${programs.map(renderProgramCard).join('')}
          </div>

          <div class="section-head" style="margin-bottom:16px;">
            <div>
              <div class="section-eyebrow">Jadwal Mingguan</div>
              <h2 class="section-title">Tabel Jadwal Latihan Resmi</h2>
            </div>
            <button type="button" class="btn btn-red" data-nav="registrasi">${Icon('userPlus', 16)} Registrasi Peserta</button>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Kelompok Umur</th>
                  <th>Nama Program</th>
                  <th>Rentang Usia</th>
                  <th>Hari Latihan</th>
                  <th>Jam Latihan</th>
                  <th>Lokasi Lapangan</th>
                  <th>Pelatih</th>
                </tr>
              </thead>
              <tbody>
                ${programs
                  .map(
                    (p) => `
                  <tr>
                    <td><span class="badge badge-navy">${esc(p.code)}</span></td>
                    <td><strong>${esc(p.name)}</strong></td>
                    <td>${esc(p.ageRange)}</td>
                    <td>${esc(p.days)}</td>
                    <td>${esc(p.time)}</td>
                    <td>${esc(p.location)}</td>
                    <td>${esc(p.coach)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  // ==================== 3. GALERI & GOOGLE DRIVE ====================
  function renderGallery(container, state) {
    const { events, settings } = state.publicData;
    const activeTab = state.galleryTab || 'semua';
    const driveId = settings.googleDriveFolderId || '';
    const driveUrl = settings.googleDriveFolderUrl || 'https://drive.google.com/drive/folders/';
    const albums = settings.driveAlbums || [];

    const filtered =
      activeTab === 'semua'
        ? events
        : events.filter((e) => e.category.toLowerCase() === activeTab);

    container.innerHTML = `
      <div class="page-header-band">
        <div class="container">
          <div class="section-eyebrow">Dokumentasi & Momen</div>
          <h1 class="section-title">Galeri & Integrasi Google Drive</h1>
          <p class="section-desc">Kumpulan dokumentasi resmi event yang diikuti, prestasi tim, serta folder arsip foto dan video yang terintegrasi langsung dengan Google Drive klub.</p>
        </div>
      </div>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <div class="section-eyebrow">Arsip Pertandingan & Prestasi</div>
              <h2 class="section-title">Event Yang Diikuti</h2>
            </div>
            <div class="filter-bar" id="gal-filter-bar">
              <button type="button" class="filter-btn ${activeTab === 'semua' ? 'active' : ''}" data-gtab="semua">Semua</button>
              <button type="button" class="filter-btn ${activeTab === 'prestasi' ? 'active' : ''}" data-gtab="prestasi">Prestasi</button>
              <button type="button" class="filter-btn ${activeTab === 'event' ? 'active' : ''}" data-gtab="event">Event</button>
            </div>
          </div>

          ${
            filtered.length
              ? `<div class="grid-3" style="margin-bottom:50px;">${filtered.map(renderEventCard).join('')}</div>`
              : `<div class="empty-state" style="margin-bottom:50px;">Belum ada dokumentasi untuk kategori ini.</div>`
          }

          <!-- GOOGLE DRIVE INTEGRATION -->
          <div class="drive-banner">
            <div style="display:flex;align-items:center;gap:16px;">
              <div style="width:58px;height:58px;border-radius:14px;background:rgba(255,208,44,0.18);border:2px solid var(--gold-400);display:flex;align-items:center;justify-content:center;color:var(--gold-400);flex-shrink:0;">
                ${Icon('folder', 28)}
              </div>
              <div>
                <div style="font-size:0.74rem;font-weight:800;letter-spacing:0.12em;color:var(--gold-400);text-transform:uppercase;">Cloud Documentation</div>
                <h2 style="font-family:var(--font-display);font-size:1.75rem;margin:2px 0 4px;text-transform:uppercase;">Dokumentasi Terintegrasi Google Drive</h2>
                <p style="margin:0;color:#cbd5e1;font-size:0.9rem;">Seluruh foto resolusi tinggi & video pertandingan dapat diakses atau diunduh orang tua dan atlet melalui Google Drive resmi klub.</p>
              </div>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <a href="${esc(driveUrl)}" target="_blank" rel="noopener" class="btn btn-gold">
                ${Icon('externalLink', 16)} Buka Google Drive Klub
              </a>
            </div>
          </div>

          ${
            driveId
              ? `<div class="drive-frame-wrap">
                  <div style="background:var(--navy-900);color:#fff;padding:10px 16px;font-size:0.84rem;font-weight:700;display:flex;justify-content:space-between;align-items:center;">
                    <span>Preview Langsung Folder Google Drive (ID: ${esc(driveId)})</span>
                    <a href="https://drive.google.com/drive/folders/${esc(driveId)}" target="_blank" rel="noopener" style="color:var(--gold-400);">Buka Tab Baru ↗</a>
                  </div>
                  <iframe src="https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(driveId)}#grid" title="Google Drive Pegasus Basketball Academy" loading="lazy"></iframe>
                </div>`
              : ''
          }
        </div>
      </section>
    `;

    bindEventCards(container, events);
    container.querySelectorAll('#gal-filter-bar .filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.galleryTab = btn.getAttribute('data-gtab');
        renderGallery(container, state);
      });
    });
  }

  // ==================== 4. TENTANG KAMI ====================
  function renderAbout(container, state) {
    const { settings } = state.publicData;
    container.innerHTML = `
      <div class="page-header-band">
        <div class="container">
          <div class="section-eyebrow">Profil Klub</div>
          <h1 class="section-title">Tentang Pegasus Basketball Academy</h1>
          <p class="section-desc">Akademi bola basket pembinaan usia dini dan remaja di Kabupaten Tanah Bumbu, Kalimantan Selatan dengan semangat <strong>"One For All"</strong>.</p>
        </div>
      </div>

      <section class="section">
        <div class="container">
          <div class="grid-2" style="align-items:center;margin-bottom:44px;">
            <div>
              <img src="/assets/pegasus-header.jpg" alt="Pegasus Basketball Academy Tanah Bumbu" style="border-radius:16px;box-shadow:var(--shadow-lg);border:3px solid var(--gold-500);" />
            </div>
            <div>
              <div class="section-eyebrow">One For All</div>
              <h2 class="section-title" style="margin-bottom:14px;">Mencetak Generasi Basket Berkarakter & Berprestasi</h2>
              <p style="color:var(--ink-700);margin:0 0 14px;">
                <strong>Pegasus Basketball Academy Tanah Bumbu</strong> hadir sebagai wadah pembinaan bola basket modern yang terstruktur, disiplin, dan ramah anak. Kami percaya setiap atlet memiliki potensi besar ketika dibimbing dengan kurikulum yang tepat, pelatih berdedikasi, serta dukungan penuh dari orang tua.
              </p>
              <p style="color:var(--ink-700);margin:0 0 20px;">
                Dilengkapi sistem digital modern mulai dari <strong>Registrasi Online</strong>, <strong>KTA Digital</strong>, <strong>Presensi Terintegrasi</strong>, hingga <strong>Rapor Capaian Semester</strong> agar perkembangan teknik, fisik, dan sikap setiap pemain dapat dipantau secara transparan.
              </p>
              <div style="display:flex;gap:12px;flex-wrap:wrap;">
                <button type="button" class="btn btn-red" data-nav="registrasi">${Icon('userPlus', 16)} Gabung Sekarang</button>
                <a href="${esc(Utils.waLink(settings.adminPhone, 'Halo Admin Pegasus Basketball Academy!'))}" target="_blank" rel="noopener" class="btn btn-outline">${Icon('whatsapp', 16)} Hubungi Admin</a>
              </div>
            </div>
          </div>

          <div class="grid-3" style="margin-bottom:44px;">
            <div class="card card-pad" style="border-top:4px solid var(--blue-600);">
              <div style="color:var(--blue-600);margin-bottom:10px;">${Icon('target', 30)}</div>
              <h3 style="font-family:var(--font-display);font-size:1.35rem;text-transform:uppercase;margin:0 0 8px;">Visi Kami</h3>
              <p style="color:var(--ink-500);margin:0;font-size:0.9rem;">Menjadi akademi bola basket terdepan di Tanah Bumbu dan Kalimantan Selatan yang melahirkan atlet berprestasi, berakhlak mulia, dan menjunjung tinggi sportivitas.</p>
            </div>
            <div class="card card-pad" style="border-top:4px solid var(--red-600);">
              <div style="color:var(--red-600);margin-bottom:10px;">${Icon('star', 30)}</div>
              <h3 style="font-family:var(--font-display);font-size:1.35rem;text-transform:uppercase;margin:0 0 8px;">Misi Kami</h3>
              <p style="color:var(--ink-500);margin:0;font-size:0.9rem;">Menyediakan latihan fundamental berjenjang U-8 hingga U-18, rutin mengikuti kompetisi resmi, serta membangun mental juara dan solidaritas One For All.</p>
            </div>
            <div class="card card-pad" style="border-top:4px solid var(--gold-500);">
              <div style="color:var(--gold-600);margin-bottom:10px;">${Icon('shield', 30)}</div>
              <h3 style="font-family:var(--font-display);font-size:1.35rem;text-transform:uppercase;margin:0 0 8px;">Nilai Inti</h3>
              <p style="color:var(--ink-500);margin:0;font-size:0.9rem;"><strong>Disiplin</strong> dalam latihan, <strong>Respek</strong> terhadap pelatih & lawan, <strong>Kerja Sama</strong> tim yang solid, dan <strong>Pantang Menyerah</strong> di setiap laga.</p>
            </div>
          </div>

          <div class="card card-pad" style="background:linear-gradient(135deg,#081e3f,#0d2f61);color:#fff;">
            <h3 style="font-family:var(--font-display);font-size:1.55rem;text-transform:uppercase;color:var(--gold-400);margin:0 0 16px;">Informasi Markas & Kontak Resmi</h3>
            <div class="grid-3">
              <div>
                <div style="font-size:0.78rem;color:#cbd5e1;font-weight:700;text-transform:uppercase;">Alamat Latihan</div>
                <div style="margin-top:4px;font-weight:600;line-height:1.6;">
                  ${esc(settings.address || 'Lapangan Semi Indoor Hutan Kota Batulicin\nLapangan Bima Sakti Kodeco Simpang Empat')
                    .split(/\r?\n/)
                    .filter(Boolean)
                    .map((ln) => `<div>• ${ln.replace(/^[•\-]\s*/, '')}</div>`)
                    .join('')}
                </div>
              </div>
              <div>
                <div style="font-size:0.78rem;color:#cbd5e1;font-weight:700;text-transform:uppercase;">Nomor Admin / WhatsApp</div>
                <div style="margin-top:4px;font-weight:700;font-size:1.1rem;">
                  <a href="${esc(Utils.waLink(settings.adminPhone || '6281258482194', 'Halo Admin Pegasus Basketball Academy!'))}" target="_blank" rel="noopener" style="color:var(--gold-400);text-decoration:underline;">
                    ${esc(settings.adminDisplayPhone || '081258482194')}
                  </a>
                </div>
                <div style="font-size:0.82rem;color:#cbd5e1;">Klik nomor untuk chat WhatsApp pribadi Admin</div>
              </div>
              <div>
                <div style="font-size:0.78rem;color:#cbd5e1;font-weight:700;text-transform:uppercase;">Email Resmi</div>
                <div style="margin-top:4px;font-weight:600;">${esc(settings.email)}</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function showSearchResults(query, state) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return;
    const { events, programs } = state.publicData;
    const matchedEvents = events.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        (e.description || '').toLowerCase().includes(q) ||
        (e.category || '').toLowerCase().includes(q) ||
        (e.location || '').toLowerCase().includes(q)
    );
    const matchedPrograms = programs.filter(
      (p) =>
        p.code.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.coach.toLowerCase().includes(q) ||
        p.days.toLowerCase().includes(q)
    );

    const html = `
      <h2 style="font-family:var(--font-display);font-size:1.6rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 6px;">Hasil Pencarian: "${esc(query)}"</h2>
      <p style="color:var(--ink-500);margin:0 0 18px;font-size:0.88rem;">Ditemukan ${matchedEvents.length} event/prestasi dan ${matchedPrograms.length} program latihan.</p>

      ${
        matchedEvents.length
          ? `<h3 style="font-size:0.95rem;color:var(--navy-900);margin:0 0 10px;">Prestasi & Event</h3>
             <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:18px;">
               ${matchedEvents
                 .map(
                   (e) => `
                 <div class="card" style="padding:12px;display:flex;gap:12px;align-items:center;cursor:pointer;" data-sr-evt="${esc(e.id)}">
                   <img src="${esc(e.imageUrl)}" alt="" style="width:84px;height:56px;object-fit:cover;border-radius:6px;flex-shrink:0;" />
                   <div>
                     <span class="badge ${e.category === 'Prestasi' ? 'badge-gold' : 'badge-red'}">${esc(e.category)}</span>
                     <div style="font-weight:800;color:var(--navy-900);margin-top:3px;">${esc(e.title)}</div>
                     <div style="font-size:0.78rem;color:var(--ink-500);">${esc(Utils.formatDate(e.date))} • ${esc(e.location)}</div>
                   </div>
                 </div>
               `
                 )
                 .join('')}
             </div>`
          : ''
      }

      ${
        matchedPrograms.length
          ? `<h3 style="font-size:0.95rem;color:var(--navy-900);margin:0 0 10px;">Program & Kelompok Umur</h3>
             <div style="display:flex;flex-direction:column;gap:8px;">
               ${matchedPrograms
                 .map(
                   (p) => `
                 <div class="card" style="padding:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
                   <div>
                     <span class="badge badge-navy">${esc(p.code)}</span>
                     <strong style="margin-left:8px;">${esc(p.name)}</strong>
                     <div style="font-size:0.8rem;color:var(--ink-500);margin-top:2px;">${esc(p.days)} • ${esc(p.time)} • ${esc(p.location)}</div>
                   </div>
                   <button type="button" class="btn btn-sm btn-blue" onclick="Utils.closeModal();App.navigate('program')">Lihat</button>
                 </div>
               `
                 )
                 .join('')}
             </div>`
          : ''
      }

      ${
        !matchedEvents.length && !matchedPrograms.length
          ? `<div class="empty-state">Tidak ditemukan hasil yang cocok dengan "<strong>${esc(query)}</strong>".</div>`
          : ''
      }
    `;
    Utils.openModal(html, true);
    document.querySelectorAll('[data-sr-evt]').forEach((el) => {
      el.addEventListener('click', () => {
        const evt = events.find((e) => e.id === el.getAttribute('data-sr-evt'));
        if (evt) openEventModal(evt);
      });
    });
  }

  // ==================== 5. PENDAFTARAN EVENT ====================
  function renderEventRegistration(container, state) {
    const { settings, eventRegConfig } = state.publicData;
    const isVisible = settings.eventRegVisible !== false;
    const cfg = eventRegConfig || {
      eventName: 'Pegasus Cup Tanah Bumbu 2027',
      date: '2027-02-15',
      location: 'Lapangan Semi Indoor Hutan Kota Batulicin',
      fee: 'Sesuai Kategori',
      description: 'Daftarkan tim atau peserta Anda untuk mengikuti event resmi Pegasus Basketball Academy Tanah Bumbu.',
      categories: ['KU-10 (Mini)', 'KU-12 (SD)', 'KU-14 (SMP)', 'KU-16 (SMA)', 'KU-18 (Pelajar)', '3x3 Basketball']
    };

    if (!isVisible) {
      container.innerHTML = `
        <div class="page-header-band">
          <div class="container">
            <div class="section-eyebrow">Pendaftaran Event</div>
            <h1 class="section-title">Pendaftaran Event Ditutup Sementara</h1>
            <p class="section-desc">Saat ini menu pendaftaran event sedang disembunyikan / ditutup oleh Admin Pegasus Basketball Academy.</p>
          </div>
        </div>
        <section class="section">
          <div class="container" style="max-width:680px;">
            <div class="empty-state">
              <div style="color:var(--ink-400);margin-bottom:12px;">${Icon('calendar', 42)}</div>
              <h2 style="font-family:var(--font-display);text-transform:uppercase;color:var(--navy-900);margin:0 0 8px;">Belum Ada Event Dibuka</h2>
              <p style="margin:0 0 18px;">Pantau terus halaman Beranda atau hubungi Admin untuk informasi jadwal turnamen berikutnya.</p>
              <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
                <button type="button" class="btn btn-navy" data-nav="beranda">Kembali ke Beranda</button>
                <a href="${esc(Utils.waLink(settings.adminPhone, 'Halo Admin Pegasus, kapan pendaftaran event berikutnya dibuka?'))}" target="_blank" rel="noopener" class="btn btn-gold">${Icon('whatsapp', 16)} Hubungi Admin</a>
              </div>
            </div>
          </div>
        </section>
      `;
      return;
    }

    if (state.lastEventReg) {
      const r = state.lastEventReg;
      container.innerHTML = `
        <div class="page-header-band">
          <div class="container">
            <div class="section-eyebrow">Pendaftaran Berhasil</div>
            <h1 class="section-title">Terima Kasih Telah Mendaftar!</h1>
            <p class="section-desc">Data pendaftaran tim/peserta Anda untuk <strong>${esc(r.eventName)}</strong> telah diterima panitia.</p>
          </div>
        </div>
        <section class="section">
          <div class="container" style="max-width:740px;">
            <div class="card card-pad" style="border-top:5px solid #16a34a;">
              <div class="alert alert-success" style="margin-bottom:18px;">
                ${Icon('checkCircle', 22)}
                <div><strong>Pendaftaran event berhasil disimpan!</strong> Panitia akan menghubungi nomor WhatsApp Anda untuk konfirmasi lebih lanjut.</div>
              </div>
              <div class="cred-box" style="margin-bottom:20px;">
                <div class="lbl">Kode Pendaftaran Event</div>
                <div class="val">${esc(r.code)}</div>
              </div>
              <div class="profile-kv" style="margin-bottom:20px;">
                <div class="kv-item"><div class="kv-label">Nama Tim / Peserta</div><div class="kv-value">${esc(r.teamOrName)}</div></div>
                <div class="kv-item"><div class="kv-label">Kategori</div><div class="kv-value">${esc(r.category)}</div></div>
                <div class="kv-item"><div class="kv-label">Sekolah / Klub</div><div class="kv-value">${esc(r.schoolOrClub || '-')}</div></div>
                <div class="kv-item"><div class="kv-label">PIC / Pelatih & WA</div><div class="kv-value">${esc(r.contactPerson)} (${esc(r.phone)})</div></div>
              </div>
              <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
                <a href="${esc(Utils.waLink(settings.adminPhone, `Halo Admin Pegasus, saya telah mendaftar event ${r.eventName} dengan Kode ${r.code} atas nama ${r.teamOrName}.`))}" target="_blank" rel="noopener" class="btn btn-gold">${Icon('whatsapp', 17)} Konfirmasi via WhatsApp</a>
                <button type="button" class="btn btn-outline" id="btn-er-new">Daftarkan Tim / Peserta Lain</button>
              </div>
            </div>
          </div>
        </section>
      `;
      container.querySelector('#btn-er-new').addEventListener('click', () => {
        state.lastEventReg = null;
        renderEventRegistration(container, state);
      });
      return;
    }

    const categories = Array.isArray(cfg.categories) && cfg.categories.length
      ? cfg.categories
      : ['KU-10 (Mini)', 'KU-12 (SD)', 'KU-14 (SMP)', 'KU-16 (SMA)', 'KU-18 (Pelajar)', '3x3 Basketball'];

    container.innerHTML = `
      <div class="page-header-band">
        <div class="container">
          <div class="section-eyebrow">Registrasi Turnamen & Kejuaraan</div>
          <h1 class="section-title">Pendaftaran Event: ${esc(cfg.eventName)}</h1>
          <p class="section-desc">${esc(cfg.description || '')}</p>
        </div>
      </div>

      <section class="section">
        <div class="container">
          <div class="grid-2" style="grid-template-columns:1.5fr 1fr;align-items:start;">
            <div class="card card-pad" style="border-top:4px solid var(--red-600);">
              <h2 style="font-family:var(--font-display);font-size:1.5rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 6px;">Formulir Pendaftaran Event</h2>
              <p style="font-size:0.85rem;color:var(--ink-500);margin:0 0 18px;">Lengkapi data tim atau peserta di bawah ini untuk mengamankan slot.</p>
              <form id="event-reg-form">
                <div class="form-grid">
                  <div class="form-group full">
                    <label for="er-team">Nama Tim / Peserta <span class="req">*</span></label>
                    <input type="text" id="er-team" class="form-control" placeholder="Contoh: Pegasus Junior A / Nama Atlet" required />
                  </div>
                  <div class="form-group">
                    <label for="er-cat">Kategori Event <span class="req">*</span></label>
                    <select id="er-cat" class="form-control" required>
                      ${categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group">
                    <label for="er-club">Asal Sekolah / Klub</label>
                    <input type="text" id="er-club" class="form-control" placeholder="Contoh: SMPN 1 Batulicin" />
                  </div>
                  <div class="form-group">
                    <label for="er-pic">Nama PIC / Pelatih <span class="req">*</span></label>
                    <input type="text" id="er-pic" class="form-control" placeholder="Nama penanggung jawab" required />
                  </div>
                  <div class="form-group">
                    <label for="er-phone">No. WA Aktif <span class="req">*</span></label>
                    <input type="tel" id="er-phone" class="form-control" placeholder="Contoh: 081251234567" required />
                  </div>
                  <div class="form-group">
                    <label for="er-count">Jumlah Pemain</label>
                    <input type="number" min="1" max="30" id="er-count" class="form-control" value="12" />
                  </div>
                  <div class="form-group">
                    <label for="er-file">Upload Roster / Berkas (Opsional)</label>
                    <input type="file" id="er-file" class="form-control" accept=".jpg,.jpeg,.png,.webp,.pdf" />
                  </div>
                  <div class="form-group full">
                    <label for="er-notes">Catatan Tambahan</label>
                    <textarea id="er-notes" class="form-control" rows="2" placeholder="Opsional: warna jersey, info khusus, dll."></textarea>
                  </div>
                </div>
                <div style="margin-top:20px;display:flex;justify-content:flex-end;">
                  <button type="submit" class="btn btn-red btn-lg" id="er-submit-btn">
                    ${Icon('checkCircle', 18)} Kirim Pendaftaran Event
                  </button>
                </div>
              </form>
            </div>

            <div class="card card-pad" style="background:linear-gradient(155deg,#081e3f,#0d2f61);color:#fff;">
              <div class="badge badge-gold" style="margin-bottom:12px;">Informasi Event</div>
              <h3 style="font-family:var(--font-display);font-size:1.45rem;text-transform:uppercase;color:var(--gold-400);margin:0 0 14px;">${esc(cfg.eventName)}</h3>
              <ul style="list-style:none;margin:0 0 20px;padding:0;display:flex;flex-direction:column;gap:12px;font-size:0.9rem;">
                <li style="display:flex;gap:10px;align-items:flex-start;">${Icon('calendar', 18)}<div><strong style="color:#cbd5e1;font-size:0.76rem;display:block;text-transform:uppercase;">Tanggal Pelaksanaan</strong>${esc(Utils.formatDate(cfg.date))}</div></li>
                <li style="display:flex;gap:10px;align-items:flex-start;">${Icon('mapPin', 18)}<div><strong style="color:#cbd5e1;font-size:0.76rem;display:block;text-transform:uppercase;">Lokasi</strong>${esc(cfg.location || '-')}</div></li>
                <li style="display:flex;gap:10px;align-items:flex-start;">${Icon('award', 18)}<div><strong style="color:#cbd5e1;font-size:0.76rem;display:block;text-transform:uppercase;">Biaya Pendaftaran</strong>${esc(cfg.fee || 'Sesuai Kategori')}</div></li>
              </ul>
              <a href="${esc(Utils.waLink(settings.adminPhone, `Halo Admin Pegasus, saya ingin menanyakan info pendaftaran ${cfg.eventName}.`))}" target="_blank" rel="noopener" class="btn btn-gold" style="width:100%;">
                ${Icon('whatsapp', 17)} Tanya Panitia (${esc(settings.adminDisplayPhone)})
              </a>
            </div>
          </div>
        </div>
      </section>
    `;

    container.querySelector('#event-reg-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = container.querySelector('#er-submit-btn');
      btn.disabled = true;
      btn.textContent = 'Mengirim...';
      try {
        let docDataUrl = '';
        let docFileName = '';
        const f = container.querySelector('#er-file').files[0];
        if (f) {
          const processed = await Utils.compressImageForUpload(f, { maxWidth: 1200, maxHeight: 1200, quality: 0.78, targetMaxBytes: 220 * 1024 });
          docFileName = processed.fileName;
          docDataUrl = processed.dataUrl;
        }
        const res = await API.eventRegister({
          teamOrName: container.querySelector('#er-team').value.trim(),
          category: container.querySelector('#er-cat').value,
          schoolOrClub: container.querySelector('#er-club').value.trim(),
          contactPerson: container.querySelector('#er-pic').value.trim(),
          phone: container.querySelector('#er-phone').value.trim(),
          playerCount: Number(container.querySelector('#er-count').value) || 1,
          notes: container.querySelector('#er-notes').value.trim(),
          docFileName,
          docDataUrl
        });
        state.lastEventReg = res.registration;
        Utils.toast(res.message);
        renderEventRegistration(container, state);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        Utils.toast(err.message, 'error');
        btn.disabled = false;
        btn.innerHTML = `${Icon('checkCircle', 18)} Kirim Pendaftaran Event`;
      }
    });
  }

  // ==================== 6. VERIFIKASI KTA (BUKTI REGISTRASI & KARTU AKSES) ====================
  async function renderVerifyKta(container, state, noKta) {
    const { settings } = state.publicData;
    const cleanKta = String(noKta || '').trim().toUpperCase();

    container.innerHTML = `
      <div class="page-header-band">
        <div class="container">
          <div class="section-eyebrow">Verifikasi QR Code Resmi</div>
          <h1 class="section-title">Bukti Registrasi & Kartu Akses Peserta</h1>
          <p class="section-desc">Memeriksa keaslian Nomor KTA <strong>${esc(cleanKta)}</strong> pada database resmi Pegasus Basketball Academy.</p>
        </div>
      </div>
      <section class="section">
        <div class="container" style="max-width:780px;">
          <div class="card card-pad" style="text-align:center;color:var(--ink-500);">Memuat data anggota...</div>
        </div>
      </section>
    `;

    try {
      const res = await API.verifyKta(cleanKta);
      const p = res.participant;
      const isGirl = p.gender === 'Perempuan';
      const crestSrc = isGirl ? '/assets/pegasus-girls-crest.jpg' : '/assets/pegasus-crest.png';
      const accent = isGirl ? '#ec4899' : '#f5b800';
      const initials = String(p.fullName || 'PB').split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();

      container.innerHTML = `
        <div class="page-header-band" style="background:${isGirl ? 'linear-gradient(135deg,#090d24,#831843)' : 'linear-gradient(135deg,var(--navy-900),var(--navy-800))'};border-bottom-color:${accent};">
          <div class="container" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
            <img src="${crestSrc}" alt="Logo Pegasus" style="width:64px;height:64px;border-radius:12px;border:2px solid ${accent};object-fit:cover;" />
            <div>
              <div class="section-eyebrow" style="color:${accent};">${isGirl ? 'Pegasus Girls • Verifikasi Resmi' : 'Verifikasi Resmi PBA'}</div>
              <h1 class="section-title" style="font-size:clamp(1.45rem,3vw,2.1rem);">Bukti Registrasi & Kartu Akses Peserta</h1>
            </div>
          </div>
        </div>

        <section class="section">
          <div class="container" style="max-width:800px;">
            <div class="card card-pad" style="border-top:5px solid #16a34a;">
              <div class="alert alert-success" style="margin-bottom:20px;">
                ${Icon('checkCircle', 22)}
                <div>
                  <strong>ANGGOTA RESMI TERVERIFIKASI!</strong><br/>
                  Data di bawah ini terdaftar sah di sistem <strong>Pegasus Basketball Academy Tanah Bumbu</strong>.
                </div>
              </div>

              <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;background:linear-gradient(135deg,${isGirl ? '#1d1440,#831843' : '#081e3f,#0d2f61'});color:#fff;padding:22px;border-radius:14px;border:2px solid ${accent};margin-bottom:22px;">
                <div style="width:96px;height:124px;border-radius:10px;border:2.5px solid ${accent};overflow:hidden;background:#081e3f;display:flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:2rem;color:${accent};flex-shrink:0;">
                  ${p.photoPath ? `<img src="${esc(p.photoPath)}" alt="${esc(p.nickname)}" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.innerHTML='${esc(initials)}'" />` : esc(initials)}
                </div>
                <div style="flex:1;min-width:200px;">
                  <div style="font-size:0.74rem;letter-spacing:0.12em;color:#cbd5e1;text-transform:uppercase;font-weight:700;">Nomor KTA Digital</div>
                  <div style="font-family:var(--font-display);font-size:2rem;font-weight:700;color:${accent};line-height:1.1;">${esc(p.noKta)}</div>
                  <div style="font-size:1.25rem;font-weight:800;text-transform:uppercase;margin:6px 0 8px;">${esc(p.fullName)}</div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <span class="badge badge-green">STATUS: ${esc((p.status || 'Aktif').toUpperCase())}</span>
                    <span class="badge" style="background:${isGirl ? '#fce7f3' : '#dbeafe'};color:${isGirl ? '#be185d' : '#1d4ed8'};">${esc(p.gender || 'Laki-laki')}</span>
                    <span class="badge badge-gold">${esc(p.ageGroup)}</span>
                  </div>
                </div>
              </div>

              <div class="profile-kv" style="margin-bottom:22px;">
                <div class="kv-item"><div class="kv-label">No. KTA Digital</div><div class="kv-value" style="color:var(--red-600);">${esc(p.noKta)}</div></div>
                <div class="kv-item"><div class="kv-label">Username Login</div><div class="kv-value"><code>${esc(p.username)}</code></div></div>
                <div class="kv-item"><div class="kv-label">Nama Lengkap</div><div class="kv-value">${esc(p.fullName)}</div></div>
                <div class="kv-item"><div class="kv-label">Nama Panggilan</div><div class="kv-value">${esc(p.nickname)}</div></div>
                <div class="kv-item"><div class="kv-label">Jenis Kelamin</div><div class="kv-value">${esc(p.gender || 'Laki-laki')}</div></div>
                <div class="kv-item"><div class="kv-label">Kelompok Umur</div><div class="kv-value">${esc(p.ageGroup)}</div></div>
                <div class="kv-item"><div class="kv-label">Tempat, Tanggal Lahir</div><div class="kv-value">${esc(p.birthPlace)}, ${esc(Utils.formatDate(p.birthDate))}</div></div>
                <div class="kv-item"><div class="kv-label">Tanggal Registrasi</div><div class="kv-value">${esc(Utils.formatDate(p.registeredAt))}</div></div>
              </div>

              <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
                <button type="button" class="btn btn-red" id="btn-verify-pdf">${Icon('download', 16)} Unduh PDF Bukti Registrasi</button>
                <button type="button" class="btn btn-blue" data-nav="login">${Icon('user', 16)} Login Portal Peserta</button>
                <a href="${esc(Utils.waLink(settings.adminPhone || '6281258482194', `Halo Admin PBA, saya menanyakan verifikasi KTA ${p.noKta} (${p.fullName}).`))}" target="_blank" rel="noopener" class="btn btn-gold">${Icon('whatsapp', 16)} Hubungi Admin</a>
              </div>
              <p style="text-align:center;font-size:0.76rem;color:var(--ink-500);margin:14px 0 0;">Demi keamanan data pribadi, NIK, password, nomor telepon, dan dokumen KIA/KK tidak ditampilkan pada halaman verifikasi publik.</p>
            </div>
          </div>
        </section>
      `;

      container.querySelector('#btn-verify-pdf')?.addEventListener('click', () => {
        PDF.downloadRegistrationPdf(
          Object.assign({}, p, { nik: '(Privat)', phone: '(Privat)', docType: p.docType || 'Terverifikasi' }),
          '(Sesuai akun peserta)',
          settings
        );
        Utils.toast('PDF Bukti Registrasi berhasil diunduh.');
      });
    } catch (err) {
      container.innerHTML = `
        <div class="page-header-band">
          <div class="container">
            <div class="section-eyebrow">Verifikasi KTA</div>
            <h1 class="section-title">KTA Tidak Ditemukan</h1>
          </div>
        </div>
        <section class="section">
          <div class="container" style="max-width:640px;">
            <div class="empty-state">
              <div style="color:var(--red-600);margin-bottom:10px;">${Icon('shield', 40)}</div>
              <h2 style="font-family:var(--font-display);text-transform:uppercase;color:var(--navy-900);margin:0 0 8px;">Nomor KTA "${esc(cleanKta)}" Tidak Terdaftar</h2>
              <p style="margin:0 0 18px;">${esc(err.message || 'Pastikan QR code berasal dari KTA resmi Pegasus Basketball Academy.')}</p>
              <button type="button" class="btn btn-navy" data-nav="beranda">Kembali ke Beranda</button>
            </div>
          </div>
        </section>
      `;
    }
  }

  window.PublicViews = {
    renderHome,
    renderPrograms,
    renderGallery,
    renderAbout,
    renderEventRegistration,
    renderVerifyKta,
    showSearchResults,
    openEventModal
  };
})();
