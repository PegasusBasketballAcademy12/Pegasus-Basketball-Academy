(function () {
  const esc = (s) => Utils.esc(s);

  function renderKtaCardHtml(p) {
    const isGirl = p.gender === 'Perempuan';
    const crestSrc = isGirl ? '/assets/pegasus-girls-crest.jpg' : '/assets/pegasus-crest.png';
    const initials = String(p.fullName || 'PB').split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
    return `
      <div class="kta-card ${isGirl ? 'kta-girl' : ''}">
        <div class="kta-head">
          <div class="kta-brand">
            <img src="${crestSrc}" alt="${isGirl ? 'Logo Pegasus Girls' : 'Logo Pegasus'}" />
            <div>
              <div class="kta-brand-title">${isGirl ? 'PEGASUS GIRLS' : 'PEGASUS BASKETBALL'}</div>
              <div class="kta-brand-sub">${isGirl ? 'BASKETBALL ACADEMY • TANAH BUMBU' : 'ACADEMY • TANAH BUMBU'}</div>
            </div>
          </div>
          <span class="kta-tag">KTA Digital</span>
        </div>

        <div class="kta-body">
          <div class="kta-photo-frame">
            ${p.photoPath ? `<img src="${esc(p.photoPath)}" alt="Foto ${esc(p.nickname)}" onerror="this.parentElement.innerHTML='<span>${esc(initials)}</span>'" />` : `<span>${esc(initials)}</span>`}
          </div>
          <div style="min-width:0;">
            <div class="kta-num-label">Nomor Kartu Tanda Anggota</div>
            <div class="kta-num">${esc(p.noKta)}</div>
            <div class="kta-name">${esc(p.fullName)}</div>
            <div class="kta-meta-grid">
              <div>Kelompok: <strong>${esc(p.ageGroup)}</strong></div>
              <div>Panggilan: <strong>${esc(p.nickname)}</strong></div>
              <div>TTL: <strong>${esc(p.birthPlace)}, ${esc(Utils.formatDate(p.birthDate))}</strong></div>
              <div>Jenis Kelamin: <strong>${esc(p.gender || 'Laki-laki')}</strong></div>
            </div>
          </div>
          <div class="kta-qr-box">
            ${PDF.qrSvg(`${p.noKta}|${p.username}`, 72)}
            <span>${esc(p.username)}</span>
          </div>
        </div>

        <div class="kta-foot">
          <span>${isGirl ? 'Pegasus Girls • Kartu Anggota Resmi' : 'One For All • Kartu Anggota Resmi'}</span>
          <span style="color:${isGirl ? '#f472b6' : 'var(--gold-400)'};font-weight:800;">STATUS: ${esc((p.status || 'AKTIF').toUpperCase())}</span>
        </div>
      </div>
    `;
  }

  function renderRaporSheetHtml(participant, grade) {
    const g = grade || {
      semester: '1',
      tahun: '2026/2027',
      gerakDasar: 'Sangat Baik',
      fundamental: 'Baik',
      psikologis: 'Baik',
      fisikLabel: 'Sangat Baik',
      deskripsiCapaian: 'Nilai rapor sedang menunggu evaluasi pelatih.',
      tanggalRapor: 'Tanah Bumbu, 12 Desember 2026',
      headCoach: 'Sofyan Noor'
    };
    const rows = [
      ['01', 'Gerak Dasar', 'Koordinasi dan penguasaan gerak dasar', g.gerakDasar || 'Baik'],
      ['02', 'Fundamental', 'Keterampilan dasar permainan bola basket', g.fundamental || 'Baik'],
      ['03', 'Psikologis', 'Sikap, disiplin, fokus, dan kerja sama', g.psikologis || 'Baik'],
      ['04', 'Fisik', 'Kebugaran dan kemampuan fisik', g.fisikLabel || 'Baik']
    ];
    return `
      <div class="rapor-sheet">
        <img src="/assets/pegasus-header.jpg" alt="Header Pegasus" class="rapor-sheet-banner" />
        <div class="rapor-sheet-body">
          <h3 class="rapor-title">RAPOR CAPAIAN</h3>
          <div class="rapor-id-box">
            <div>
              <div style="font-size:0.72rem;font-weight:800;color:#5b0b22;letter-spacing:0.06em;margin-bottom:4px;">IDENTITAS ATLET</div>
              <div><strong style="color:#5b0b22;">Nama :</strong> <strong style="text-transform:lowercase;">${esc(participant.fullName)}</strong></div>
              <div><strong style="color:#5b0b22;">TTL :</strong> <span style="text-transform:lowercase;">${esc(participant.birthPlace)}, ${esc(Utils.formatDate(participant.birthDate))}</span></div>
            </div>
            <div style="text-align:right;align-self:center;">
              <div><strong style="color:#5b0b22;">Semester :</strong> <strong>${esc(g.semester || '1')}</strong></div>
              <div><strong style="color:#5b0b22;">Tahun :</strong> <strong>${esc(g.tahun || '2026/2027')}</strong></div>
            </div>
          </div>

          <div style="font-family:var(--font-display);font-size:1.08rem;color:#5b0b22;text-transform:uppercase;margin-bottom:2px;">Penilaian Perkembangan</div>
          <div style="font-size:0.8rem;color:#64748b;font-style:italic;margin-bottom:8px;">Berikan nilai sesuai hasil pengamatan dan perkembangan atlet.</div>
          <table class="rapor-table">
            <thead>
              <tr><th>Aspek Capaian</th><th style="width:170px;text-align:center;">Nilai</th></tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  ([num, title, sub, val]) => `
                <tr>
                  <td><strong style="color:#d4a017;margin-right:8px;">${num}</strong><strong style="color:#5b0b22;">${esc(title)}</strong><div style="font-size:0.78rem;color:#64748b;padding-left:24px;">${esc(sub)}</div></td>
                  <td style="text-align:center;font-weight:800;color:#5b0b22;font-size:1rem;">${esc(val)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>

          <div style="font-family:var(--font-display);font-size:1.08rem;color:#5b0b22;text-transform:uppercase;margin-bottom:8px;">Deskripsi Capaian</div>
          <div class="rapor-desc-box">${esc(g.deskripsiCapaian || PDF.buildAutoDeskripsi(g))}</div>

          <div class="rapor-sign">
            <div>${esc(g.tanggalRapor || 'Tanah Bumbu, 12 Desember 2026')}</div>
            <div>Head Coach,</div>
            <div class="rapor-sign-line"></div>
            <strong>${esc(g.headCoach || 'Sofyan Noor')}</strong>
          </div>
        </div>
        <div class="rapor-foot">PEGASUS BASKETBALL ACADEMY • ONE FOR ALL</div>
      </div>
    `;
  }

  // ==================== REGISTRASI ====================
  function renderRegistration(container, state) {
    if (state.lastRegistration) {
      const { participant, initialPassword } = state.lastRegistration;
      container.innerHTML = `
        <div class="page-header-band">
          <div class="container">
            <div class="section-eyebrow">Pendaftaran Berhasil</div>
            <h1 class="section-title">Selamat Bergabung di Pegasus Basketball Academy!</h1>
            <p class="section-desc">Akun login dan Nomor KTA Digital Anda telah dibuat otomatis. Segera unduh file PDF Data Diri Anda.</p>
          </div>
        </div>

        <section class="section">
          <div class="container" style="max-width:860px;">
            <div class="card card-pad" style="border-top:5px solid #16a34a;">
              <div class="alert alert-success" style="margin-bottom:18px;">
                ${Icon('checkCircle', 22)}
                <div>
                  <strong>Registrasi atas nama ${esc(participant.fullName)} berhasil disimpan!</strong><br/>
                  Silakan simpan Username, Password Awal, dan Nomor KTA Digital di bawah ini.
                </div>
              </div>

              <div class="cred-grid">
                <div class="cred-box">
                  <div class="lbl">No. KTA Digital</div>
                  <div class="val">${esc(participant.noKta)}</div>
                </div>
                <div class="cred-box">
                  <div class="lbl">Username Login</div>
                  <div class="val">${esc(participant.username)}</div>
                </div>
                <div class="cred-box">
                  <div class="lbl">Password Awal</div>
                  <div class="val">${esc(initialPassword)}</div>
                </div>
              </div>

              <div style="display:flex;justify-content:center;margin:22px 0;">
                ${renderKtaCardHtml(participant)}
              </div>

              <div class="profile-kv" style="margin-bottom:22px;">
                <div class="kv-item"><div class="kv-label">Nama Lengkap</div><div class="kv-value">${esc(participant.fullName)}</div></div>
                <div class="kv-item"><div class="kv-label">NIK (Sesuai KIA)</div><div class="kv-value">${esc(participant.nik || '-')}</div></div>
                <div class="kv-item"><div class="kv-label">Jenis Kelamin</div><div class="kv-value">${esc(participant.gender || 'Laki-laki')}</div></div>
                <div class="kv-item"><div class="kv-label">Nama Panggilan</div><div class="kv-value">${esc(participant.nickname)}</div></div>
                <div class="kv-item"><div class="kv-label">Tempat, Tanggal Lahir</div><div class="kv-value">${esc(participant.birthPlace)}, ${esc(Utils.formatDate(participant.birthDate))}</div></div>
                <div class="kv-item"><div class="kv-label">Kelompok Umur</div><div class="kv-value">${esc(participant.ageGroup)}</div></div>
                <div class="kv-item"><div class="kv-label">No. WA Aktif</div><div class="kv-value">${esc(participant.phone)}</div></div>
                <div class="kv-item"><div class="kv-label">Dokumen Terupload</div><div class="kv-value">${esc(participant.docType)} — ${esc(participant.docFileName || 'Tersimpan')}</div></div>
              </div>

              <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
                <button type="button" class="btn btn-red btn-lg" id="btn-dl-reg-pdf">
                  ${Icon('download', 18)} Unduh PDF Data Diri & Akun
                </button>
                <button type="button" class="btn btn-gold btn-lg" id="btn-dl-reg-kta">
                  ${Icon('idCard', 18)} Unduh KTA Digital (PNG)
                </button>
                <button type="button" class="btn btn-blue btn-lg" id="btn-go-login">
                  ${Icon('user', 18)} Login ke Portal Peserta
                </button>
                <button type="button" class="btn btn-outline btn-lg" id="btn-reg-new">
                  Daftar Peserta Lain
                </button>
              </div>
            </div>
          </div>
        </section>
      `;

      container.querySelector('#btn-dl-reg-pdf').addEventListener('click', () => {
        PDF.downloadRegistrationPdf(participant, initialPassword, state.publicData.settings);
        Utils.toast('File PDF Data Diri berhasil diunduh.');
      });
      container.querySelector('#btn-dl-reg-kta').addEventListener('click', () => {
        PDF.downloadKtaPng(participant);
        Utils.toast('KTA Digital PNG berhasil diunduh.');
      });
      container.querySelector('#btn-go-login').addEventListener('click', () => {
        state.prefillUsername = participant.username;
        App.navigate('login');
      });
      container.querySelector('#btn-reg-new').addEventListener('click', () => {
        state.lastRegistration = null;
        renderRegistration(container, state);
      });
      return;
    }

    container.innerHTML = `
      <div class="page-header-band">
        <div class="container">
          <div class="section-eyebrow">Pendaftaran Atlet Baru</div>
          <h1 class="section-title">Formulir Registrasi Peserta</h1>
          <p class="section-desc">Lengkapi biodata dan upload dokumen KIA / Kartu Pelajar / Kartu Keluarga. Setelah mendaftar, Anda langsung menerima file PDF data diri berisi Username, Password awal (<strong>PBA123</strong>), dan No. KTA Digital (<strong>PBA...</strong>).</p>
        </div>
      </div>

      <section class="section">
        <div class="container">
          <div class="grid-2" style="grid-template-columns:1.55fr 1fr;align-items:start;">
            <div class="card card-pad">
              <h2 style="font-family:var(--font-display);font-size:1.5rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 6px;">Isi Data Diri Calon Peserta</h2>
              <p style="font-size:0.86rem;color:var(--ink-500);margin:0 0 20px;">Kolom bertanda <span style="color:var(--red-600);font-weight:700;">*</span> wajib diisi dengan benar.</p>

              <form id="register-form">
                <div class="form-grid">
                  <div class="form-group full">
                    <label for="reg-nik">NIK (Sesuai KIA / Kartu Keluarga — 16 Digit) <span class="req">*</span></label>
                    <input type="text" id="reg-nik" class="form-control" inputmode="numeric" maxlength="16" pattern="[0-9]{16}" placeholder="Contoh: 6310012508120001" required />
                    <span class="form-hint">Digunakan untuk mencegah pendaftaran ganda. Jika NIK sudah terdaftar, sistem akan menolak otomatis.</span>
                  </div>

                  <div class="form-group full">
                    <label for="reg-fullname">Nama Lengkap <span class="req">*</span></label>
                    <input type="text" id="reg-fullname" class="form-control" placeholder="Contoh: Muhammad Rizky Ramadhan" required />
                  </div>

                  <div class="form-group">
                    <label for="reg-nickname">Nama Panggilan <span class="req">*</span></label>
                    <input type="text" id="reg-nickname" class="form-control" placeholder="Contoh: Rizky" required />
                    <span class="form-hint">Digunakan untuk membuat Username otomatis + nomor unik.</span>
                  </div>

                  <div class="form-group">
                    <label for="reg-gender">Jenis Kelamin <span class="req">*</span></label>
                    <select id="reg-gender" class="form-control" required>
                      <option value="Laki-laki">Laki-laki (Pegasus)</option>
                      <option value="Perempuan">Perempuan (Pegasus Girls)</option>
                    </select>
                  </div>

                  <div class="form-group">
                    <label for="reg-phone">No. WA Aktif <span class="req">*</span></label>
                    <input type="tel" id="reg-phone" class="form-control" placeholder="Contoh: 081251234567" required />
                  </div>

                  <div class="form-group">
                    <label for="reg-birthplace">Tempat Lahir <span class="req">*</span></label>
                    <input type="text" id="reg-birthplace" class="form-control" placeholder="Contoh: Batulicin" required />
                  </div>

                  <div class="form-group">
                    <label for="reg-birthdate">Tanggal Lahir <span class="req">*</span></label>
                    <input type="date" id="reg-birthdate" class="form-control" required />
                  </div>

                  <div class="form-group">
                    <label for="reg-agegroup">Kelompok Umur (Otomatis)</label>
                    <select id="reg-agegroup" class="form-control">
                      <option value="U-8 / U-10">U-8 / U-10 (Grassroots)</option>
                      <option value="U-12">U-12 (Junior Mini)</option>
                      <option value="U-14" selected>U-14 (Cadet Development)</option>
                      <option value="U-16">U-16 (Youth Competitive)</option>
                      <option value="U-18">U-18 (Elite Performance)</option>
                    </select>
                  </div>

                  <div class="form-group">
                    <label for="reg-doctype">Jenis Dokumen <span class="req">*</span></label>
                    <select id="reg-doctype" class="form-control" required>
                      <option value="KIA">KIA (Kartu Identitas Anak)</option>
                      <option value="Kartu Pelajar">Kartu Pelajar</option>
                      <option value="Kartu Keluarga">Kartu Keluarga (KK)</option>
                    </select>
                  </div>

                  <div class="form-group full">
                    <label>Upload KIA / Kartu Pelajar / Kartu Keluarga <span class="req">*</span></label>
                    <label class="file-drop" for="reg-docfile">
                      <div style="color:var(--blue-600);">${Icon('upload', 28)}</div>
                      <div style="font-weight:700;color:var(--navy-900);">Klik untuk pilih file dokumen</div>
                      <div class="form-hint">Format: JPG, PNG, WEBP (otomatis dikompres hemat storage), atau PDF</div>
                      <div class="file-drop-name" id="reg-file-name">Belum ada file dipilih</div>
                      <input type="file" id="reg-docfile" accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf" required />
                    </label>
                  </div>

                  <div class="form-group full">
                    <label>Upload Foto Peserta <span class="req">*</span> <span style="color:var(--ink-500);font-weight:600;">(Wajib — ditampilkan di KTA Digital)</span></label>
                    <label class="file-drop" for="reg-photofile" style="padding:14px;">
                      <div style="color:var(--gold-600);">${Icon('image', 24)}</div>
                      <div style="font-weight:700;color:var(--navy-900);">Klik untuk pilih foto atlet (wajib)</div>
                      <div class="form-hint">Format yang didukung: JPG, PNG, atau WEBP (otomatis dikompres hemat storage, hindari HEIC iPhone)</div>
                      <div class="file-drop-name" id="reg-photo-name">Belum ada foto dipilih</div>
                      <input type="file" id="reg-photofile" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" required />
                    </label>
                  </div>
                </div>

                <div style="margin-top:22px;display:flex;justify-content:flex-end;gap:12px;flex-wrap:wrap;">
                  <button type="reset" class="btn btn-outline">Reset Form</button>
                  <button type="submit" class="btn btn-red btn-lg" id="reg-submit-btn">
                    ${Icon('checkCircle', 18)} Daftar & Buat PDF Data Diri
                  </button>
                </div>
              </form>
            </div>

            <div style="display:flex;flex-direction:column;gap:18px;">
              <div class="card card-pad" style="background:linear-gradient(155deg,#081e3f,#0d2f61);color:#fff;">
                <h3 style="font-family:var(--font-display);font-size:1.3rem;text-transform:uppercase;color:var(--gold-400);margin:0 0 12px;">Yang Didapat Setelah Registrasi</h3>
                <ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px;font-size:0.88rem;">
                  <li style="display:flex;gap:10px;align-items:flex-start;">
                    <span style="color:var(--gold-400);">${Icon('fileText', 18)}</span>
                    <div><strong>File PDF Data Diri</strong> resmi Pegasus Basketball Academy siap cetak & simpan.</div>
                  </li>
                  <li style="display:flex;gap:10px;align-items:flex-start;">
                    <span style="color:var(--gold-400);">${Icon('user', 18)}</span>
                    <div><strong>Username Otomatis</strong> dari nama panggilan + angka unik acak.</div>
                  </li>
                  <li style="display:flex;gap:10px;align-items:flex-start;">
                    <span style="color:var(--gold-400);">${Icon('key', 18)}</span>
                    <div><strong>Password Awal: PBA123</strong> (dapat diubah kapan saja setelah login).</div>
                  </li>
                  <li style="display:flex;gap:10px;align-items:flex-start;">
                    <span style="color:var(--gold-400);">${Icon('idCard', 18)}</span>
                    <div><strong>No. KTA Digital (PBA...)</strong> unik & kartu anggota digital yang bisa diunduh.</div>
                  </li>
                </ul>
              </div>

              <div class="card card-pad">
                <h3 style="font-family:var(--font-display);font-size:1.15rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 8px;">Butuh Bantuan Registrasi?</h3>
                <p style="font-size:0.85rem;color:var(--ink-500);margin:0 0 14px;">Tim admin Pegasus Tanah Bumbu siap membantu proses pendaftaran Anda via WhatsApp.</p>
                <a href="${esc(Utils.waLink(state.publicData.settings.adminPhone, 'Halo Admin PBA, saya butuh bantuan pendaftaran peserta.'))}" target="_blank" rel="noopener" class="btn btn-gold" style="width:100%;">
                  ${Icon('whatsapp', 17)} Chat Admin (${esc(state.publicData.settings.adminDisplayPhone)})
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    const nikInput = container.querySelector('#reg-nik');
    nikInput.addEventListener('input', () => {
      nikInput.value = nikInput.value.replace(/\D/g, '').slice(0, 16);
    });

    const birthInput = container.querySelector('#reg-birthdate');
    const ageGroupSelect = container.querySelector('#reg-agegroup');
    birthInput.addEventListener('change', () => {
      if (birthInput.value) {
        ageGroupSelect.value = Utils.calcAgeGroup(birthInput.value);
      }
    });

    const docInput = container.querySelector('#reg-docfile');
    const fileNameEl = container.querySelector('#reg-file-name');
    docInput.addEventListener('change', () => {
      const f = docInput.files[0];
      fileNameEl.textContent = f ? `${f.name} (${(f.size / 1024).toFixed(0)} KB)` : 'Belum ada file dipilih';
    });

    const photoInput = container.querySelector('#reg-photofile');
    const photoNameEl = container.querySelector('#reg-photo-name');
    photoInput.addEventListener('change', () => {
      const f = photoInput.files[0];
      photoNameEl.textContent = f ? `${f.name} (${(f.size / 1024).toFixed(0)} KB)` : 'Belum ada foto dipilih';
    });

    container.querySelector('#register-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = container.querySelector('#reg-submit-btn');
      const file = docInput.files[0];
      if (!file) {
        Utils.toast('Mohon upload file KIA / Kartu Pelajar / Kartu Keluarga.', 'error');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        Utils.toast('Ukuran file dokumen maksimal 5 MB.', 'error');
        return;
      }

      const nikVal = nikInput.value.replace(/\D/g, '').trim();
      if (nikVal.length !== 16) {
        Utils.toast('NIK wajib diisi tepat 16 digit angka sesuai KIA / KK.', 'error');
        nikInput.focus();
        return;
      }

      const pFile = photoInput.files[0];
      if (!pFile) {
        Utils.toast('Foto peserta wajib diupload (format JPG, PNG, atau WEBP).', 'error');
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Mengompres & memproses...';
      try {
        const docProcessed = await Utils.compressImageForUpload(file, {
          maxWidth: 1200,
          maxHeight: 1200,
          quality: 0.78,
          targetMaxBytes: 220 * 1024
        });
        const docDataUrl = docProcessed.dataUrl;
        const docFileName = docProcessed.fileName;
        let savedInfo = '';
        if (docProcessed.isCompressed && docProcessed.originalBytes > docProcessed.compressedBytes) {
          savedInfo = `Dokumen: ${Utils.formatBytes(docProcessed.originalBytes)} → ${Utils.formatBytes(docProcessed.compressedBytes)}`;
        }

        const processed = await Utils.preparePhotoForUpload(pFile);
        const photoFileName = processed.fileName;
        const photoDataUrl = processed.dataUrl;
        if (processed.isCompressed && processed.originalBytes > processed.compressedBytes) {
          savedInfo += `${savedInfo ? ' | ' : ''}Foto: ${Utils.formatBytes(processed.originalBytes)} → ${Utils.formatBytes(processed.compressedBytes)}`;
        }

        const res = await API.register({
          nik: nikVal,
          gender: container.querySelector('#reg-gender').value,
          fullName: container.querySelector('#reg-fullname').value.trim(),
          nickname: container.querySelector('#reg-nickname').value.trim(),
          phone: container.querySelector('#reg-phone').value.trim(),
          birthPlace: container.querySelector('#reg-birthplace').value.trim(),
          birthDate: birthInput.value,
          ageGroup: ageGroupSelect.value,
          docType: container.querySelector('#reg-doctype').value,
          docFileName,
          docDataUrl,
          photoFileName,
          photoDataUrl
        });

        state.lastRegistration = res;
        await App.refreshPublicData();
        Utils.toast(`Registrasi berhasil! No. KTA: ${res.participant.noKta}${savedInfo ? ` (${savedInfo})` : ''}`);
        // Auto-download PDF Data Diri
        try {
          await PDF.downloadRegistrationPdf(res.participant, res.initialPassword, state.publicData.settings);
        } catch (_) {}
        renderRegistration(container, state);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        if (err.status === 409 || err.code === 'DUPLICATE_NIK') {
          const waUrl = Utils.waLink(
            state.publicData.settings.adminPhone || '6281258482194',
            `Halo Admin Pegasus Basketball Academy, saya mencoba registrasi namun NIK ${nikVal} sudah terdaftar sebagai anggota PBA. Mohon bantuannya.`
          );
          Utils.openModal(`
            <div style="text-align:center;padding:8px 0;">
              <div style="width:64px;height:64px;border-radius:50%;background:#fef3c7;color:#b45309;display:flex;align-items:center;justify-content:center;margin:0 auto 14px;">
                ${Icon('shield', 32)}
              </div>
              <h2 style="font-family:var(--font-display);font-size:1.65rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 10px;">Anda Sudah Terdaftar!</h2>
              <p style="color:var(--ink-700);font-size:0.96rem;margin:0 0 20px;line-height:1.6;">
                <strong>Anda sudah terdaftar sebagai anggota PBA.</strong><br/>
                NIK <code>${esc(nikVal)}</code> sudah ada di database kami.<br/>
                Silakan hubungi admin jika perlu bantuan.
              </p>
              <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
                <a href="${esc(waUrl)}" target="_blank" rel="noopener" class="btn btn-gold btn-lg">${Icon('whatsapp', 18)} Hubungi Admin</a>
                <button type="button" class="btn btn-outline btn-lg" onclick="Utils.closeModal()">Tutup</button>
              </div>
            </div>
          `);
        } else {
          Utils.toast(err.message, 'error');
        }
        btn.disabled = false;
        btn.innerHTML = `${Icon('checkCircle', 18)} Daftar & Buat PDF Data Diri`;
      }
    });
  }

  // ==================== LOGIN & PORTAL PESERTA ====================
  function renderLoginPortal(container, state) {
    if (!state.participantSession) {
      container.innerHTML = `
        <div class="page-header-band">
          <div class="container">
            <div class="section-eyebrow">Portal Atlet</div>
            <h1 class="section-title">Login Peserta Pegasus</h1>
            <p class="section-desc">Masuk menggunakan Username dan Password dari file PDF registrasi untuk melihat Biodata, mengunduh KTA Digital, dan memantau Rapor Capaian.</p>
          </div>
        </div>

        <section class="section">
          <div class="container">
            <div class="login-shell">
              <div class="card card-pad" style="border-top:5px solid var(--red-600);">
                <div style="text-align:center;margin-bottom:20px;">
                  <img src="/assets/pegasus-crest.png" alt="Logo Pegasus" style="width:68px;height:68px;border-radius:12px;margin:0 auto 10px;border:2px solid var(--gold-500);" />
                  <h2 style="font-family:var(--font-display);font-size:1.55rem;text-transform:uppercase;margin:0;color:var(--navy-900);">Masuk Akun Peserta</h2>
                  <p style="font-size:0.84rem;color:var(--ink-500);margin:4px 0 0;">Password awal setelah registrasi: <strong>PBA123</strong></p>
                </div>

                <form id="participant-login-form">
                  <div class="form-group" style="margin-bottom:14px;">
                    <label for="pl-user">Username</label>
                    <input type="text" id="pl-user" class="form-control" value="${esc(state.prefillUsername || '')}" placeholder="Contoh: rafi2841" required autocomplete="username" />
                  </div>
                  <div class="form-group" style="margin-bottom:18px;">
                    <label for="pl-pass">Password</label>
                    <input type="password" id="pl-pass" class="form-control" placeholder="Masukkan password" required autocomplete="current-password" />
                  </div>
                  <button type="submit" class="btn btn-red btn-lg" style="width:100%;" id="pl-submit">
                    ${Icon('user', 18)} Masuk Portal Peserta
                  </button>
                </form>

                <div class="alert alert-info" style="margin-top:18px;">
                  ${Icon('key', 18)}
                  <div style="font-size:0.8rem;">
                    <strong>Akun Demo untuk Uji Coba:</strong><br/>
                    Username: <code>rafi2841</code> | Password: <code>PBA123</code><br/>
                    <span style="color:#475569;">(Tersedia juga: <code>nadia5912</code>, <code>bima7304</code>, <code>salsa4168</code>)</span>
                  </div>
                </div>

                <div style="text-align:center;margin-top:16px;font-size:0.86rem;color:var(--ink-500);">
                  Belum punya akun? <a href="#registrasi" data-nav="registrasi" style="color:var(--red-600);font-weight:700;">Registrasi Sekarang</a>
                </div>
              </div>
            </div>
          </div>
        </section>
      `;

      container.querySelector('#participant-login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = container.querySelector('#pl-submit');
        btn.disabled = true;
        btn.textContent = 'Memeriksa akun...';
        try {
          const data = await API.participantLogin(
            container.querySelector('#pl-user').value.trim(),
            container.querySelector('#pl-pass').value
          );
          API.setToken('participant', data.token);
          state.participantSession = data;
          state.participantTab = 'biodata';
          App.updateHeaderSession();
          Utils.toast(`Selamat datang, ${data.participant.nickname}!`);
          renderLoginPortal(container, state);
        } catch (err) {
          Utils.toast(err.message, 'error');
          btn.disabled = false;
          btn.innerHTML = `${Icon('user', 18)} Masuk Portal Peserta`;
        }
      });
      return;
    }

    // LOGGED IN PARTICIPANT PORTAL
    const { participant, attendance, grades } = state.participantSession;
    const activeTab = state.participantTab || 'biodata';
    const latestGrade = grades && grades.length ? grades[0] : null;

    container.innerHTML = `
      <div class="page-header-band">
        <div class="container" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px;">
          <div>
            <div class="section-eyebrow">Portal Peserta • ${esc(participant.noKta)}</div>
            <h1 class="section-title">Halo, ${esc(participant.fullName)}!</h1>
            <p class="section-desc">Kelompok Umur <strong>${esc(participant.ageGroup)}</strong> • Username: <strong>${esc(participant.username)}</strong> • Status: <span class="badge badge-gold">${esc(participant.status || 'Aktif')}</span></p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline" id="btn-p-refresh" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.4);">
              ${Icon('refresh', 16)} Muat Ulang Data
            </button>
            <button type="button" class="btn btn-red" id="btn-p-logout">
              ${Icon('logOut', 16)} Keluar
            </button>
          </div>
        </div>
      </div>

      <section class="section">
        <div class="container">
          <div class="tabs-bar" id="p-tabs">
            <button type="button" class="tab-btn ${activeTab === 'biodata' ? 'active' : ''}" data-ptab="biodata">${Icon('user', 17)} Biodata Peserta</button>
            <button type="button" class="tab-btn ${activeTab === 'kta' ? 'active' : ''}" data-ptab="kta">${Icon('idCard', 17)} KTA Digital (Unduh)</button>
            <button type="button" class="tab-btn ${activeTab === 'rapor' ? 'active' : ''}" data-ptab="rapor">${Icon('chart', 17)} Rapor Capaian</button>
            <button type="button" class="tab-btn ${activeTab === 'password' ? 'active' : ''}" data-ptab="password">${Icon('key', 17)} Ganti Password</button>
          </div>

          <div id="p-tab-content"></div>
        </div>
      </section>
    `;

    const tabContent = container.querySelector('#p-tab-content');

    if (activeTab === 'biodata') {
      tabContent.innerHTML = `
        <div class="card card-pad">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px;">
            <h2 style="font-family:var(--font-display);font-size:1.5rem;text-transform:uppercase;color:var(--navy-900);margin:0;">Biodata Resmi Peserta</h2>
            <button type="button" class="btn btn-blue btn-sm" id="btn-p-biodata-pdf">${Icon('download', 15)} Unduh PDF Data Diri</button>
          </div>
          <div class="profile-kv">
            <div class="kv-item"><div class="kv-label">No. KTA Digital</div><div class="kv-value" style="color:var(--red-600);">${esc(participant.noKta)}</div></div>
            <div class="kv-item"><div class="kv-label">NIK (Sesuai KIA)</div><div class="kv-value">${esc(participant.nik || '-')}</div></div>
            <div class="kv-item"><div class="kv-label">Jenis Kelamin</div><div class="kv-value">${esc(participant.gender || 'Laki-laki')}</div></div>
            <div class="kv-item"><div class="kv-label">Username Login</div><div class="kv-value">${esc(participant.username)}</div></div>
            <div class="kv-item"><div class="kv-label">Nama Lengkap</div><div class="kv-value">${esc(participant.fullName)}</div></div>
            <div class="kv-item"><div class="kv-label">Nama Panggilan</div><div class="kv-value">${esc(participant.nickname)}</div></div>
            <div class="kv-item"><div class="kv-label">Tempat Lahir</div><div class="kv-value">${esc(participant.birthPlace)}</div></div>
            <div class="kv-item"><div class="kv-label">Tanggal Lahir / Usia</div><div class="kv-value">${esc(Utils.formatDate(participant.birthDate))} (${esc(Utils.calcAge(participant.birthDate))} tahun)</div></div>
            <div class="kv-item"><div class="kv-label">Kelompok Umur</div><div class="kv-value">${esc(participant.ageGroup)}</div></div>
            <div class="kv-item"><div class="kv-label">No. WhatsApp Aktif</div><div class="kv-value">${esc(participant.phone)}</div></div>
            <div class="kv-item"><div class="kv-label">Dokumen Pendukung</div><div class="kv-value">${esc(participant.docType)} (${esc(participant.docFileName || 'Terverifikasi')})</div></div>
            <div class="kv-item"><div class="kv-label">Tanggal Registrasi</div><div class="kv-value">${esc(Utils.formatDate(participant.registeredAt))}</div></div>
          </div>
        </div>
      `;
      tabContent.querySelector('#btn-p-biodata-pdf').addEventListener('click', () => {
        PDF.downloadRegistrationPdf(participant, 'PBA123 / Sesuai akun', state.publicData.settings);
        Utils.toast('PDF Biodata Peserta berhasil diunduh.');
      });
    } else if (activeTab === 'kta') {
      tabContent.innerHTML = `
        <div class="card card-pad">
          <div style="text-align:center;max-width:600px;margin:0 auto;">
            <h2 style="font-family:var(--font-display);font-size:1.6rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 6px;">Kartu Tanda Anggota Digital</h2>
            <p style="color:var(--ink-500);font-size:0.88rem;margin:0 0 24px;">Gunakan KTA Digital ini sebagai identitas resmi anggota Pegasus Basketball Academy Tanah Bumbu.</p>
            <div style="display:flex;justify-content:center;margin-bottom:26px;">
              ${renderKtaCardHtml(participant)}
            </div>
            <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
              <button type="button" class="btn btn-gold btn-lg" id="btn-dl-kta-png">${Icon('download', 18)} Unduh KTA (PNG HD)</button>
              <button type="button" class="btn btn-red btn-lg" id="btn-dl-kta-pdf">${Icon('fileText', 18)} Unduh KTA (PDF)</button>
            </div>
          </div>
        </div>
      `;
      tabContent.querySelector('#btn-dl-kta-png').addEventListener('click', () => {
        PDF.downloadKtaPng(participant);
        Utils.toast('KTA Digital PNG berhasil diunduh.');
      });
      tabContent.querySelector('#btn-dl-kta-pdf').addEventListener('click', () => {
        PDF.downloadKtaPdf(participant);
        Utils.toast('KTA Digital PDF berhasil diunduh.');
      });
    } else if (activeTab === 'rapor') {
      tabContent.innerHTML = `
        <div class="grid-2" style="grid-template-columns:1.55fr 1fr;align-items:start;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
              <div>
                <h2 style="font-family:var(--font-display);font-size:1.5rem;text-transform:uppercase;color:var(--navy-900);margin:0;">Rapor Capaian Atlet</h2>
                <div style="font-size:0.83rem;color:var(--ink-500);">${latestGrade ? `Semester ${esc(latestGrade.semester)} • Tahun ${esc(latestGrade.tahun || '2026/2027')}` : 'Menunggu penilaian Head Coach'}</div>
              </div>
              <button type="button" class="btn btn-red" id="btn-dl-rapor-pdf">${Icon('download', 16)} Unduh Rapor PDF</button>
            </div>
            ${renderRaporSheetHtml(participant, latestGrade)}
          </div>

          <div class="card card-pad">
            <h2 style="font-family:var(--font-display);font-size:1.45rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 16px;">Rekap Presensi Kehadiran</h2>
            <div class="grid-4" style="grid-template-columns:repeat(2,1fr);margin-bottom:20px;">
              <div class="kv-item" style="text-align:center;"><div class="kv-label">Persentase Hadir</div><div class="kv-value" style="font-size:1.6rem;color:var(--blue-700);">${attendance?.percent || 0}%</div></div>
              <div class="kv-item" style="text-align:center;"><div class="kv-label">Hadir</div><div class="kv-value" style="font-size:1.6rem;color:#15803d;">${attendance?.hadir || 0}</div></div>
              <div class="kv-item" style="text-align:center;"><div class="kv-label">Izin / Sakit</div><div class="kv-value" style="font-size:1.6rem;color:#b45309;">${(attendance?.izin || 0) + (attendance?.sakit || 0)}</div></div>
              <div class="kv-item" style="text-align:center;"><div class="kv-label">Alpha</div><div class="kv-value" style="font-size:1.6rem;color:#dc2626;">${attendance?.alpha || 0}</div></div>
            </div>

            <h3 style="font-size:0.9rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 10px;">Riwayat Sesi Latihan</h3>
            ${
              attendance?.history?.length
                ? `<div class="table-wrap">
                    <table class="data-table" style="min-width:0;">
                      <thead><tr><th>Tanggal</th><th>Sesi</th><th>Status</th></tr></thead>
                      <tbody>
                        ${attendance.history
                          .map((h) => {
                            const cls =
                              h.status === 'Hadir'
                                ? 'badge-green'
                                : h.status === 'Izin'
                                ? 'badge-blue'
                                : h.status === 'Sakit'
                                ? 'badge-gold'
                                : 'badge-red';
                            return `<tr><td>${esc(Utils.formatDate(h.date))}</td><td>${esc(h.sessionName)}</td><td><span class="badge ${cls}">${esc(h.status)}</span></td></tr>`;
                          })
                          .join('')}
                      </tbody>
                    </table>
                  </div>`
                : `<div class="empty-state">Belum ada riwayat presensi tercatat.</div>`
            }
          </div>
        </div>
      `;

      tabContent.querySelector('#btn-dl-rapor-pdf').addEventListener('click', () => {
        PDF.downloadRaporPdf(participant, attendance, latestGrade, state.publicData.settings);
        Utils.toast('File PDF Rapor Capaian berhasil diunduh.');
      });
    } else if (activeTab === 'password') {
      tabContent.innerHTML = `
        <div class="card card-pad" style="max-width:500px;">
          <h2 style="font-family:var(--font-display);font-size:1.45rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 6px;">Ganti Password Akun</h2>
          <p style="font-size:0.85rem;color:var(--ink-500);margin:0 0 18px;">Password awal Anda adalah <strong>PBA123</strong>. Anda dapat menggantinya dengan password pilihan sendiri.</p>
          <form id="change-pw-form">
            <div class="form-group" style="margin-bottom:14px;">
              <label for="cp-old">Password Lama</label>
              <input type="password" id="cp-old" class="form-control" required />
            </div>
            <div class="form-group" style="margin-bottom:18px;">
              <label for="cp-new">Password Baru (min. 4 karakter)</label>
              <input type="password" id="cp-new" class="form-control" minlength="4" required />
            </div>
            <button type="submit" class="btn btn-blue">${Icon('key', 16)} Simpan Password Baru</button>
          </form>
        </div>
      `;
      tabContent.querySelector('#change-pw-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await API.participantChangePassword(
            tabContent.querySelector('#cp-old').value,
            tabContent.querySelector('#cp-new').value
          );
          Utils.toast('Password berhasil diperbarui!');
          e.target.reset();
        } catch (err) {
          Utils.toast(err.message, 'error');
        }
      });
    }

    container.querySelectorAll('#p-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.participantTab = btn.getAttribute('data-ptab');
        renderLoginPortal(container, state);
      });
    });

    container.querySelector('#btn-p-refresh').addEventListener('click', async () => {
      try {
        const fresh = await API.participantPortal();
        state.participantSession = fresh;
        Utils.toast('Data portal berhasil disegarkan.');
        renderLoginPortal(container, state);
      } catch (err) {
        Utils.toast(err.message, 'error');
      }
    });

    container.querySelector('#btn-p-logout').addEventListener('click', () => {
      API.setToken('participant', '');
      state.participantSession = null;
      App.updateHeaderSession();
      Utils.toast('Anda telah keluar dari portal peserta.', 'info');
      renderLoginPortal(container, state);
    });
  }

  window.ParticipantViews = {
    renderRegistration,
    renderLoginPortal
  };
})();
