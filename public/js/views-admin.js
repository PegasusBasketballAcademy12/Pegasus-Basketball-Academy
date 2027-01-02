(function () {
  const esc = (s) => Utils.esc(s);

  function renderAdminLogin(container, state) {
    container.innerHTML = `
      <div class="page-header-band">
        <div class="container">
          <div class="section-eyebrow">Panel Manajemen</div>
          <h1 class="section-title">Login Admin Pegasus</h1>
          <p class="section-desc">Kelola presensi kehadiran, data peserta registrasi, nilai semester, reset password, upload event/prestasi beranda, dan integrasi Google Drive.</p>
        </div>
      </div>

      <section class="section">
        <div class="container">
          <div class="login-shell">
            <div class="card card-pad" style="border-top:5px solid var(--navy-900);">
              <div style="text-align:center;margin-bottom:20px;">
                <div style="width:62px;height:62px;border-radius:14px;background:var(--navy-900);color:var(--gold-400);display:flex;align-items:center;justify-content:center;margin:0 auto 10px;">
                  ${Icon('shield', 32)}
                </div>
                <h2 style="font-family:var(--font-display);font-size:1.55rem;text-transform:uppercase;margin:0;color:var(--navy-900);">Akses Administrator</h2>
              </div>

              <form id="admin-login-form">
                <div class="form-group" style="margin-bottom:14px;">
                  <label for="adm-user">Username Admin</label>
                  <input type="text" id="adm-user" class="form-control" placeholder="Masukkan username admin" required autocomplete="username" />
                </div>
                <div class="form-group" style="margin-bottom:18px;">
                  <label for="adm-pass">Password Admin</label>
                  <input type="password" id="adm-pass" class="form-control" placeholder="Masukkan password admin" required autocomplete="current-password" />
                </div>
                <button type="submit" class="btn btn-navy btn-lg" style="width:100%;" id="adm-submit">
                  ${Icon('shield', 18)} Masuk Panel Admin
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    `;

    container.querySelector('#admin-login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = container.querySelector('#adm-submit');
      btn.disabled = true;
      btn.textContent = 'Memverifikasi...';
      try {
        const res = await API.adminLogin(
          container.querySelector('#adm-user').value.trim(),
          container.querySelector('#adm-pass').value
        );
        API.setToken('admin', res.token);
        state.adminUser = res.admin;
        state.adminData = await API.adminData();
        state.adminTab = state.adminTab || 'events';
        Utils.toast('Berhasil masuk ke Panel Admin.');
        renderAdmin(container, state);
      } catch (err) {
        Utils.toast(err.message, 'error');
        btn.disabled = false;
        btn.innerHTML = `${Icon('shield', 18)} Masuk Panel Admin`;
      }
    });
  }

  async function refreshAdminData(state) {
    state.adminData = await API.adminData();
    await App.refreshPublicData();
  }

  // ==================== TAB: PRESENSI KEHADIRAN ====================
  function renderAttendanceTab(el, state, reRender) {
    const { participants, attendance } = state.adminData;
    const today = new Date().toISOString().slice(0, 10);
    const recordsDraft = {};
    participants.forEach((p) => (recordsDraft[p.id] = 'Hadir'));

    el.innerHTML = `
      <div class="card card-pad" style="margin-bottom:24px;">
        <h2 style="font-family:var(--font-display);font-size:1.45rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 14px;">Catat Presensi Kehadiran Latihan</h2>
        <form id="att-form">
          <div class="form-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:16px;">
            <div class="form-group">
              <label for="att-date">Tanggal Sesi</label>
              <input type="date" id="att-date" class="form-control" value="${today}" required />
            </div>
            <div class="form-group">
              <label for="att-session">Nama / Materi Sesi</label>
              <input type="text" id="att-session" class="form-control" placeholder="Contoh: Fundamental Dribble & Shooting" value="Latihan Rutin" required />
            </div>
            <div class="form-group">
              <label for="att-group">Kelompok Umur</label>
              <select id="att-group" class="form-control">
                <option value="Semua">Semua Kelompok</option>
                <option value="U-8 / U-10">U-8 / U-10</option>
                <option value="U-12">U-12</option>
                <option value="U-14">U-14</option>
                <option value="U-16">U-16</option>
                <option value="U-18">U-18</option>
              </select>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
            <div style="font-size:0.86rem;font-weight:700;color:var(--ink-700);">Pilih status kehadiran setiap peserta:</div>
            <button type="button" class="btn btn-outline btn-sm" id="att-mark-all">Tandai Semua Hadir</button>
          </div>

          <div class="table-wrap" style="margin-bottom:18px;">
            <table class="data-table">
              <thead><tr><th>No. KTA</th><th>Nama Peserta</th><th>Kelompok</th><th>Status Kehadiran</th></tr></thead>
              <tbody id="att-rows"></tbody>
            </table>
          </div>

          <button type="submit" class="btn btn-red btn-lg">${Icon('checkCircle', 18)} Simpan Presensi Kehadiran</button>
        </form>
      </div>

      <div class="card card-pad">
        <h3 style="font-family:var(--font-display);font-size:1.3rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 12px;">Riwayat Presensi Tersimpan (${attendance.length})</h3>
        ${
          attendance.length
            ? `<div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Tanggal</th><th>Sesi Latihan</th><th>Kelompok</th><th>Ringkasan</th><th>Aksi</th></tr></thead>
                  <tbody>
                    ${attendance
                      .map((a) => {
                        const vals = Object.values(a.records || {});
                        const h = vals.filter((v) => v === 'Hadir').length;
                        const iz = vals.filter((v) => v === 'Izin').length;
                        const s = vals.filter((v) => v === 'Sakit').length;
                        const al = vals.filter((v) => v === 'Alpha').length;
                        return `
                          <tr>
                            <td><strong>${esc(Utils.formatDate(a.date))}</strong></td>
                            <td>${esc(a.sessionName)}</td>
                            <td><span class="badge badge-navy">${esc(a.ageGroup)}</span></td>
                            <td>
                              <span class="badge badge-green">H: ${h}</span>
                              <span class="badge badge-blue">I: ${iz}</span>
                              <span class="badge badge-gold">S: ${s}</span>
                              <span class="badge badge-red">A: ${al}</span>
                            </td>
                            <td><button type="button" class="btn btn-sm btn-outline" data-del-att="${esc(a.id)}">${Icon('trash', 14)} Hapus</button></td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="empty-state">Belum ada sesi presensi yang dicatat.</div>`
        }
      </div>
    `;

    const groupFilter = el.querySelector('#att-group');
    const tbody = el.querySelector('#att-rows');

    function drawRows() {
      const grp = groupFilter.value;
      const list = grp === 'Semua' ? participants : participants.filter((p) => p.ageGroup === grp);
      if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--ink-500);padding:20px;">Tidak ada peserta di kelompok ${esc(grp)}.</td></tr>`;
        return;
      }
      tbody.innerHTML = list
        .map((p) => {
          const cur = recordsDraft[p.id] || 'Hadir';
          return `
            <tr>
              <td><span class="badge badge-navy">${esc(p.noKta)}</span></td>
              <td><strong>${esc(p.fullName)}</strong><br/><span style="font-size:0.76rem;color:var(--ink-500);">${esc(p.username)}</span></td>
              <td>${esc(p.ageGroup)}</td>
              <td>
                <div class="att-choices" data-pid="${esc(p.id)}">
                  ${['Hadir', 'Izin', 'Sakit', 'Alpha']
                    .map(
                      (st) => `<button type="button" class="att-choice ${cur === st ? 'active-' + st : ''}" data-st="${st}">${st}</button>`
                    )
                    .join('')}
                </div>
              </td>
            </tr>
          `;
        })
        .join('');

      tbody.querySelectorAll('.att-choices').forEach((wrap) => {
        const pid = wrap.getAttribute('data-pid');
        wrap.querySelectorAll('.att-choice').forEach((btn) => {
          btn.addEventListener('click', () => {
            recordsDraft[pid] = btn.getAttribute('data-st');
            drawRows();
          });
        });
      });
    }

    drawRows();
    groupFilter.addEventListener('change', drawRows);

    el.querySelector('#att-mark-all').addEventListener('click', () => {
      participants.forEach((p) => (recordsDraft[p.id] = 'Hadir'));
      drawRows();
    });

    el.querySelector('#att-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const grp = groupFilter.value;
        const filteredRecords = {};
        participants
          .filter((p) => grp === 'Semua' || p.ageGroup === grp)
          .forEach((p) => (filteredRecords[p.id] = recordsDraft[p.id] || 'Hadir'));
        await API.adminSaveAttendance({
          date: el.querySelector('#att-date').value,
          sessionName: el.querySelector('#att-session').value.trim(),
          ageGroup: grp,
          records: filteredRecords
        });
        await refreshAdminData(state);
        Utils.toast('Presensi kehadiran berhasil disimpan & tersinkron ke Rapor Peserta!');
        reRender();
      } catch (err) {
        Utils.toast(err.message, 'error');
      }
    });

    el.querySelectorAll('[data-del-att]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Hapus sesi presensi ini?')) return;
        try {
          await API.adminDeleteAttendance(btn.getAttribute('data-del-att'));
          await refreshAdminData(state);
          Utils.toast('Sesi presensi dihapus.');
          reRender();
        } catch (err) {
          Utils.toast(err.message, 'error');
        }
      });
    });
  }

  // ==================== TAB: DATA PESERTA (MANUAL ADD, EXCEL, UNDUH KTA/KIA/FOTO) ====================
  function openAddParticipantModal(state, reRender) {
    const html = `
      <h2 style="font-family:var(--font-display);font-size:1.55rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 6px;">Tambah Peserta Manual</h2>
      <p style="font-size:0.84rem;color:var(--ink-500);margin:0 0 16px;">Admin dapat menambahkan atlet baru secara manual. No. KTA (<code>PBA...</code>), Username, dan Password awal (<code>PBA123</code>) otomatis dibuat.</p>
      <form id="adm-add-p-form">
        <div class="form-grid">
          <div class="form-group full"><label>NIK (Sesuai KIA — 16 Digit, Opsional untuk Manual)</label><input type="text" id="ap-nik" class="form-control" inputmode="numeric" maxlength="16" placeholder="16 digit angka" /></div>
          <div class="form-group full"><label>Nama Lengkap <span class="req">*</span></label><input type="text" id="ap-name" class="form-control" required /></div>
          <div class="form-group"><label>Nama Panggilan <span class="req">*</span></label><input type="text" id="ap-nick" class="form-control" required /></div>
          <div class="form-group"><label>Jenis Kelamin <span class="req">*</span></label><select id="ap-gender" class="form-control"><option value="Laki-laki">Laki-laki (Pegasus)</option><option value="Perempuan">Perempuan (Pegasus Girls)</option></select></div>
          <div class="form-group"><label>No. WA Aktif <span class="req">*</span></label><input type="tel" id="ap-phone" class="form-control" required /></div>
          <div class="form-group"><label>Tempat Lahir <span class="req">*</span></label><input type="text" id="ap-bp" class="form-control" required /></div>
          <div class="form-group"><label>Tanggal Lahir <span class="req">*</span></label><input type="date" id="ap-bd" class="form-control" required /></div>
          <div class="form-group">
            <label>Kelompok Umur</label>
            <select id="ap-grp" class="form-control">
              <option value="U-8 / U-10">U-8 / U-10</option>
              <option value="U-12">U-12</option>
              <option value="U-14" selected>U-14</option>
              <option value="U-16">U-16</option>
              <option value="U-18">U-18</option>
            </select>
          </div>
          <div class="form-group">
            <label>Jenis Dokumen</label>
            <select id="ap-dt" class="form-control">
              <option value="KIA">KIA</option>
              <option value="Kartu Pelajar">Kartu Pelajar</option>
              <option value="Kartu Keluarga">Kartu Keluarga</option>
            </select>
          </div>
          <div class="form-group"><label>Upload KIA / KK / Kartu Pelajar (Opsional)</label><input type="file" id="ap-doc" class="form-control" accept=".jpg,.jpeg,.png,.webp,.pdf" /></div>
          <div class="form-group"><label>Upload Foto Peserta (Opsional)</label><input type="file" id="ap-photo" class="form-control" accept="image/*" /></div>
        </div>
        <div style="margin-top:18px;display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-outline" onclick="Utils.closeModal()">Batal</button>
          <button type="submit" class="btn btn-red" id="ap-submit">${Icon('plus', 16)} Simpan Peserta</button>
        </div>
      </form>
    `;
    Utils.openModal(html, true);

    const bdEl = document.getElementById('ap-bd');
    const grpEl = document.getElementById('ap-grp');
    bdEl.addEventListener('change', () => { if (bdEl.value) grpEl.value = Utils.calcAgeGroup(bdEl.value); });

    document.getElementById('adm-add-p-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('ap-submit');
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';
      try {
        let docDataUrl = '', docFileName = '', photoDataUrl = '', photoFileName = '';
        const df = document.getElementById('ap-doc').files[0];
        if (df) {
          const dp = await Utils.compressImageForUpload(df, { maxWidth: 1200, maxHeight: 1200, quality: 0.78, targetMaxBytes: 220 * 1024 });
          docFileName = dp.fileName;
          docDataUrl = dp.dataUrl;
        }
        const pf = document.getElementById('ap-photo').files[0];
        if (pf) {
          const processed = await Utils.preparePhotoForUpload(pf);
          photoFileName = processed.fileName;
          photoDataUrl = processed.dataUrl;
        }
        const res = await API.adminCreateParticipant({
          nik: document.getElementById('ap-nik').value.replace(/\D/g, '').trim(),
          gender: document.getElementById('ap-gender').value,
          fullName: document.getElementById('ap-name').value.trim(),
          nickname: document.getElementById('ap-nick').value.trim(),
          phone: document.getElementById('ap-phone').value.trim(),
          birthPlace: document.getElementById('ap-bp').value.trim(),
          birthDate: bdEl.value,
          ageGroup: grpEl.value,
          docType: document.getElementById('ap-dt').value,
          docFileName, docDataUrl, photoFileName, photoDataUrl
        });
        Utils.closeModal();
        await refreshAdminData(state);
        Utils.toast(res.message);
        reRender();
      } catch (err) {
        Utils.toast(err.message, 'error');
        btn.disabled = false;
        btn.innerHTML = `${Icon('plus', 16)} Simpan Peserta`;
      }
    });
  }

  function openEditParticipantModal(p, state, reRender) {
    const groups = ['U-8 / U-10', 'U-12', 'U-14', 'U-16', 'U-18'];
    const docs = ['KIA', 'Kartu Pelajar', 'Kartu Keluarga'];
    const statuses = ['Aktif', 'Menunggu Verifikasi', 'Nonaktif'];
    const isHeic = /\.(heic|heif)$/i.test(p.photoFileName || '');

    const html = `
      <h2 style="font-family:var(--font-display);font-size:1.55rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 4px;">Edit Data Peserta</h2>
      <p style="font-size:0.84rem;color:var(--ink-500);margin:0 0 14px;">No. KTA: <strong style="color:var(--red-600);">${esc(p.noKta)}</strong> &nbsp;•&nbsp; Username: <code>${esc(p.username)}</code></p>
      ${
        isHeic
          ? `<div class="alert alert-warning" style="margin-bottom:14px;">${Icon('image', 18)}<div><strong>Perhatian:</strong> Foto sebelumnya berformat <strong>HEIC (iPhone)</strong> sehingga tidak terbaca di browser/KTA. Silakan upload ulang foto dalam format <strong>JPG / PNG / WEBP</strong> di bawah ini.</div></div>`
          : ''
      }
      <form id="adm-edit-p-form">
        <div class="form-grid">
          <div class="form-group full"><label>NIK (Sesuai KIA — 16 Digit)</label><input type="text" id="ep-nik" class="form-control" inputmode="numeric" maxlength="16" value="${esc(p.nik || '')}" placeholder="16 digit angka" /></div>
          <div class="form-group full"><label>Nama Lengkap <span class="req">*</span></label><input type="text" id="ep-name" class="form-control" value="${esc(p.fullName)}" required /></div>
          <div class="form-group"><label>Nama Panggilan <span class="req">*</span></label><input type="text" id="ep-nick" class="form-control" value="${esc(p.nickname)}" required /></div>
          <div class="form-group"><label>Jenis Kelamin <span class="req">*</span></label><select id="ep-gender" class="form-control"><option value="Laki-laki" ${p.gender !== 'Perempuan' ? 'selected' : ''}>Laki-laki (Pegasus)</option><option value="Perempuan" ${p.gender === 'Perempuan' ? 'selected' : ''}>Perempuan (Pegasus Girls)</option></select></div>
          <div class="form-group"><label>No. WA Aktif <span class="req">*</span></label><input type="tel" id="ep-phone" class="form-control" value="${esc(p.phone)}" required /></div>
          <div class="form-group"><label>Tempat Lahir <span class="req">*</span></label><input type="text" id="ep-bp" class="form-control" value="${esc(p.birthPlace)}" required /></div>
          <div class="form-group"><label>Tanggal Lahir <span class="req">*</span></label><input type="date" id="ep-bd" class="form-control" value="${esc(p.birthDate)}" required /></div>
          <div class="form-group">
            <label>Kelompok Umur</label>
            <select id="ep-grp" class="form-control">${groups.map((g) => `<option value="${g}" ${p.ageGroup === g ? 'selected' : ''}>${g}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label>Status Keanggotaan</label>
            <select id="ep-status" class="form-control">${statuses.map((s) => `<option value="${s}" ${(p.status || 'Aktif') === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label>Jenis Dokumen</label>
            <select id="ep-dt" class="form-control">${docs.map((d) => `<option value="${d}" ${p.docType === d ? 'selected' : ''}>${d}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label>Ganti KIA / KK / Kartu Pelajar (Opsional)</label><input type="file" id="ep-doc" class="form-control" accept=".jpg,.jpeg,.png,.webp,.pdf" /></div>
          <div class="form-group full">
            <label>Ganti / Upload Foto Peserta (JPG / PNG / WEBP — otomatis masuk KTA Digital)</label>
            <input type="file" id="ep-photo" class="form-control" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" />
            <span class="form-hint">Biarkan kosong jika tidak ingin mengganti foto. Hindari file .HEIC langsung dari iPhone.</span>
          </div>
        </div>
        <div style="margin-top:18px;display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-outline" onclick="Utils.closeModal()">Batal</button>
          <button type="submit" class="btn btn-blue" id="ep-submit">${Icon('checkCircle', 16)} Simpan Perubahan</button>
        </div>
      </form>
    `;
    Utils.openModal(html, true);

    document.getElementById('adm-edit-p-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('ep-submit');
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';
      try {
        const payload = {
          nik: document.getElementById('ep-nik').value.replace(/\D/g, '').trim(),
          gender: document.getElementById('ep-gender').value,
          fullName: document.getElementById('ep-name').value.trim(),
          nickname: document.getElementById('ep-nick').value.trim(),
          phone: document.getElementById('ep-phone').value.trim(),
          birthPlace: document.getElementById('ep-bp').value.trim(),
          birthDate: document.getElementById('ep-bd').value,
          ageGroup: document.getElementById('ep-grp').value,
          status: document.getElementById('ep-status').value,
          docType: document.getElementById('ep-dt').value
        };
        const df = document.getElementById('ep-doc').files[0];
        if (df) {
          const dp = await Utils.compressImageForUpload(df, { maxWidth: 1200, maxHeight: 1200, quality: 0.78, targetMaxBytes: 220 * 1024 });
          payload.docFileName = dp.fileName;
          payload.docDataUrl = dp.dataUrl;
        }
        const pf = document.getElementById('ep-photo').files[0];
        if (pf) {
          const processed = await Utils.preparePhotoForUpload(pf);
          payload.photoFileName = processed.fileName;
          payload.photoDataUrl = processed.dataUrl;
        }
        const res = await API.adminUpdateParticipant(p.id, payload);
        Utils.closeModal();
        await refreshAdminData(state);
        Utils.toast(res.message);
        reRender();
      } catch (err) {
        Utils.toast(err.message, 'error');
        btn.disabled = false;
        btn.innerHTML = `${Icon('checkCircle', 16)} Simpan Perubahan`;
      }
    });
  }

  function renderParticipantsTab(el, state, reRender) {
    const { participants, settings } = state.adminData;
    const search = (state.adminSearch || '').toLowerCase();
    const filtered = search
      ? participants.filter(
          (p) =>
            p.fullName.toLowerCase().includes(search) ||
            (p.nik || '').toLowerCase().includes(search) ||
            p.noKta.toLowerCase().includes(search) ||
            p.username.toLowerCase().includes(search) ||
            p.ageGroup.toLowerCase().includes(search)
        )
      : participants;

    el.innerHTML = `
      <div class="card card-pad">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
          <div>
            <h2 style="font-family:var(--font-display);font-size:1.45rem;text-transform:uppercase;color:var(--navy-900);margin:0;">Data Peserta Sesuai Registrasi (${participants.length})</h2>
            <p style="margin:2px 0 0;font-size:0.84rem;color:var(--ink-500);">Tambah manual, export ke Excel, unduh KTA / KIA / Foto, cetak PDF, atau reset password ke <strong>PBA123</strong>.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <input type="search" id="adm-p-search" class="form-control" style="max-width:220px;" placeholder="Cari nama, KTA, username..." value="${esc(state.adminSearch || '')}" />
            <button type="button" class="btn btn-gold btn-sm" id="btn-export-xls">${Icon('download', 15)} Export Excel</button>
            <button type="button" class="btn btn-red btn-sm" id="btn-add-p-manual">${Icon('plus', 15)} Tambah Manual</button>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>No. KTA</th>
                <th>Nama & Foto</th>
                <th>Jenis Kelamin</th>
                <th>TTL & Usia</th>
                <th>Kelompok</th>
                <th>Username</th>
                <th>No. WA</th>
                <th>Unduh KTA / KIA / Foto</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length
                  ? filtered
                      .map(
                        (p) => `
                  <tr>
                    <td><span class="badge badge-navy">${esc(p.noKta)}</span></td>
                    <td>
                      <div style="display:flex;align-items:center;gap:10px;">
                        ${
                          p.photoPath
                            ? `<img src="${esc(p.photoPath)}" alt="" style="width:36px;height:44px;border-radius:6px;object-fit:cover;border:1.5px solid var(--gold-500);flex-shrink:0;" onerror="this.outerHTML='<div title=&quot;Format foto tidak terbaca (${esc(p.photoFileName || 'HEIC')}). Klik Edit untuk ganti JPG/PNG.&quot; style=&quot;width:36px;height:44px;border-radius:6px;background:#fef3c7;color:#92400e;border:1.5px solid #f59e0b;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.62rem;flex-shrink:0;text-align:center;&quot;>HEIC</div>'" />`
                            : `<div style="width:36px;height:44px;border-radius:6px;background:var(--navy-900);color:var(--gold-400);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.78rem;flex-shrink:0;">${esc((p.nickname || 'P').slice(0, 2).toUpperCase())}</div>`
                        }
                        <div><strong>${esc(p.fullName)}</strong><br/><span style="font-size:0.76rem;color:var(--ink-500);">Panggilan: ${esc(p.nickname)}${p.nik ? ` • NIK: <code>${esc(p.nik)}</code>` : ''}</span></div>
                      </div>
                    </td>
                    <td>
                      ${
                        p.gender === 'Perempuan'
                          ? '<span class="badge" style="background:#fce7f3;color:#be185d;">Perempuan</span>'
                          : '<span class="badge badge-blue">Laki-laki</span>'
                      }
                    </td>
                    <td>${esc(p.birthPlace)}, ${esc(Utils.formatDate(p.birthDate))}<br/><span style="font-size:0.76rem;color:var(--ink-500);">${esc(Utils.calcAge(p.birthDate))} thn</span></td>
                    <td><span class="badge badge-blue">${esc(p.ageGroup)}</span></td>
                    <td><code>${esc(p.username)}</code></td>
                    <td><a href="${esc(Utils.waLink(p.phone))}" target="_blank" rel="noopener" style="color:var(--blue-700);font-weight:700;">${esc(p.phone)}</a></td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        <button type="button" class="btn btn-sm btn-gold" title="Unduh KTA Digital PNG" data-kta-p="${esc(p.id)}">${Icon('idCard', 13)} KTA</button>
                        ${
                          p.docPath
                            ? `<a href="${esc(p.docPath)}" download="${esc(p.docFileName || 'KIA-' + p.noKta)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline" title="Unduh Dokumen ${esc(p.docType)}">${Icon('download', 13)} KIA</a>`
                            : `<span class="badge badge-gray" title="Belum ada file KIA">-</span>`
                        }
                        ${
                          p.photoPath
                            ? `<a href="${esc(p.photoPath)}" download="${esc(p.photoFileName || 'Foto-' + p.noKta + '.jpg')}" target="_blank" rel="noopener" class="btn btn-sm btn-outline" title="Unduh Foto Peserta">${Icon('image', 13)} Foto</a>`
                            : `<span class="badge badge-gray" title="Tidak ada foto">-</span>`
                        }
                      </div>
                    </td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        <button type="button" class="btn btn-sm btn-navy" title="Edit Data, Foto & KIA Peserta" data-edit-p="${esc(p.id)}">${Icon('edit', 13)} Edit</button>
                        <button type="button" class="btn btn-sm btn-outline" title="Unduh PDF Data Diri" data-pdf-p="${esc(p.id)}">${Icon('fileText', 13)}</button>
                        <button type="button" class="btn btn-sm btn-blue" title="Reset Password ke PBA123" data-reset-p="${esc(p.id)}">${Icon('key', 13)}</button>
                        <button type="button" class="btn btn-sm btn-outline" title="Hapus Peserta" data-del-p="${esc(p.id)}" style="color:var(--red-600);">${Icon('trash', 13)}</button>
                      </div>
                    </td>
                  </tr>
                `
                      )
                      .join('')
                  : `<tr><td colspan="9" style="text-align:center;color:var(--ink-500);padding:24px;">Tidak ada peserta ditemukan.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelector('#adm-p-search').addEventListener('input', (e) => {
      state.adminSearch = e.target.value;
      renderParticipantsTab(el, state, reRender);
    });

    el.querySelector('#btn-export-xls').addEventListener('click', () => {
      PDF.downloadParticipantsExcel(filtered);
      Utils.toast(`Berhasil export ${filtered.length} data peserta ke Excel (.xls).`);
    });

    el.querySelector('#btn-add-p-manual').addEventListener('click', () => openAddParticipantModal(state, reRender));

    el.querySelectorAll('[data-edit-p]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = participants.find((x) => x.id === btn.getAttribute('data-edit-p'));
        if (p) openEditParticipantModal(p, state, reRender);
      });
    });

    el.querySelectorAll('[data-kta-p]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const p = participants.find((x) => x.id === btn.getAttribute('data-kta-p'));
        if (!p) return;
        Utils.toast(`Menyiapkan KTA Depan & Belakang ${p.nickname}...`, 'info');
        const [fc, bc] = await Promise.all([PDF.drawKtaCanvas(p), PDF.drawKtaBackCanvas(p)]);
        const frontUrl = fc.toDataURL('image/png');
        const backUrl = bc.toDataURL('image/png');
        Utils.openModal(`
          <div>
            <h2 style="font-family:var(--font-display);font-size:1.5rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 4px;">KTA Digital (Depan & Belakang) — ${esc(p.nickname)}</h2>
            <p style="font-size:0.84rem;color:var(--ink-500);margin:0 0 14px;">No. KTA: <strong>${esc(p.noKta)}</strong> • Jenis Kelamin: <strong>${esc(p.gender || 'Laki-laki')}</strong></p>

            <div style="font-size:0.76rem;font-weight:800;color:var(--navy-900);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px;">Halaman Depan</div>
            <img src="${frontUrl}" alt="KTA Depan" style="width:100%;border-radius:10px;box-shadow:var(--shadow-md);margin-bottom:16px;" />

            <div style="font-size:0.76rem;font-weight:800;color:var(--navy-900);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px;">Halaman Belakang (Kartu Bukti Pembayaran 12 Bulan)</div>
            <img src="${backUrl}" alt="KTA Belakang" style="width:100%;border-radius:10px;box-shadow:var(--shadow-md);margin-bottom:18px;" />

            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
              <button type="button" class="btn btn-red" id="adm-kta-dl-both">${Icon('fileText', 16)} Unduh PDF (Depan & Belakang)</button>
              <button type="button" class="btn btn-gold" id="adm-kta-dl-front">${Icon('download', 16)} PNG Depan</button>
              <button type="button" class="btn btn-blue" id="adm-kta-dl-back">${Icon('download', 16)} PNG Belakang</button>
              <button type="button" class="btn btn-outline" onclick="Utils.closeModal()">Tutup</button>
            </div>
          </div>
        `, true);
        document.getElementById('adm-kta-dl-both').addEventListener('click', () => {
          PDF.downloadKtaBothPdf(p);
          Utils.toast(`PDF KTA Depan & Belakang ${p.nickname} diunduh.`);
        });
        document.getElementById('adm-kta-dl-front').addEventListener('click', () => PDF.downloadKtaPng(p));
        document.getElementById('adm-kta-dl-back').addEventListener('click', () => PDF.downloadKtaBackPng(p));
      });
    });

    el.querySelectorAll('[data-pdf-p]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = participants.find((x) => x.id === btn.getAttribute('data-pdf-p'));
        if (p) {
          PDF.downloadRegistrationPdf(p, 'PBA123', settings);
          Utils.toast(`PDF Data Diri ${p.nickname} diunduh.`);
        }
      });
    });

    el.querySelectorAll('[data-reset-p]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const p = participants.find((x) => x.id === btn.getAttribute('data-reset-p'));
        if (!p || !confirm(`Reset password ${p.fullName} (${p.username}) kembali ke PBA123?`)) return;
        try {
          const res = await API.adminResetPassword(p.id);
          Utils.toast(res.message);
        } catch (err) {
          Utils.toast(err.message, 'error');
        }
      });
    });

    el.querySelectorAll('[data-del-p]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const p = participants.find((x) => x.id === btn.getAttribute('data-del-p'));
        if (!p || !confirm(`Hapus permanen peserta ${p.fullName}?`)) return;
        try {
          await API.adminDeleteParticipant(p.id);
          await refreshAdminData(state);
          Utils.toast('Peserta dihapus.');
          reRender();
        } catch (err) {
          Utils.toast(err.message, 'error');
        }
      });
    });
  }

  // ==================== TAB: NILAI SEMESTER (RAPOR CAPAIAN SESUAI LAMPIRAN 1) ====================
  function renderGradesTab(el, state, reRender) {
    const { participants, grades, settings } = state.adminData;
    const selectedPid = state.gradeSelectedPid || (participants[0] && participants[0].id) || '';
    const selectedP = participants.find((p) => p.id === selectedPid);
    const existing = grades.find((g) => g.participantId === selectedPid) || {
      semester: '1',
      tahun: '2026/2027',
      gerakDasar: 'Sangat Baik',
      fundamental: 'Baik',
      psikologis: 'Baik',
      fisikLabel: 'Sangat Baik',
      deskripsiCapaian: 'Menunjukkan Capaian yang Dominan Pada: Gerak dasar sudah berkembang sangat baik; kondisi dan kemampuan fisik sangat baik. Terus berlatih secara konsisten pada aspek fundamental, psikologis agar kemampuan semakin matang.',
      tanggalRapor: 'Tanah Bumbu, 12 Desember 2026',
      headCoach: 'Sofyan Noor'
    };
    const opts = ['Sangat Baik', 'Baik', 'Cukup', 'Perlu Bimbingan'];
    const makeOpts = (val) => opts.map((o) => `<option value="${o}" ${val === o ? 'selected' : ''}>${o}</option>`).join('');

    el.innerHTML = `
      <div class="grid-2" style="align-items:start;">
        <div class="card card-pad">
          <h2 style="font-family:var(--font-display);font-size:1.45rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 6px;">Input Rapor Capaian Semester</h2>
          <p style="font-size:0.83rem;color:var(--ink-500);margin:0 0 14px;">Format penilaian disesuaikan dengan template resmi <strong>RAPOR CAPAIAN</strong> (01 Gerak Dasar, 02 Fundamental, 03 Psikologis, 04 Fisik).</p>
          <form id="grade-form">
            <div class="form-grid">
              <div class="form-group full">
                <label for="gr-participant">Pilih Peserta</label>
                <select id="gr-participant" class="form-control" required>
                  ${participants
                    .map(
                      (p) => `<option value="${esc(p.id)}" ${p.id === selectedPid ? 'selected' : ''}>${esc(p.noKta)} — ${esc(p.fullName)} (${esc(p.ageGroup)})</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="gr-semester">Semester</label>
                <input type="text" id="gr-semester" class="form-control" value="${esc(existing.semester || '1')}" placeholder="1" required />
              </div>
              <div class="form-group">
                <label for="gr-tahun">Tahun Ajaran</label>
                <input type="text" id="gr-tahun" class="form-control" value="${esc(existing.tahun || '2026/2027')}" placeholder="2026/2027" required />
              </div>
              <div class="form-group"><label for="gr-gd">01. Gerak Dasar</label><select id="gr-gd" class="form-control">${makeOpts(existing.gerakDasar || 'Baik')}</select></div>
              <div class="form-group"><label for="gr-fund">02. Fundamental</label><select id="gr-fund" class="form-control">${makeOpts(existing.fundamental || 'Baik')}</select></div>
              <div class="form-group"><label for="gr-psi">03. Psikologis</label><select id="gr-psi" class="form-control">${makeOpts(existing.psikologis || 'Baik')}</select></div>
              <div class="form-group"><label for="gr-fis">04. Fisik</label><select id="gr-fis" class="form-control">${makeOpts(existing.fisikLabel || 'Baik')}</select></div>
              <div class="form-group full">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <label for="gr-desc">Deskripsi Capaian</label>
                  <button type="button" class="btn btn-sm btn-outline" id="btn-auto-desc">Buat Deskripsi Otomatis</button>
                </div>
                <textarea id="gr-desc" class="form-control" rows="4" placeholder="Menunjukkan Capaian yang Dominan Pada...">${esc(existing.deskripsiCapaian || '')}</textarea>
              </div>
              <div class="form-group"><label for="gr-tgl">Kota & Tanggal Rapor</label><input type="text" id="gr-tgl" class="form-control" value="${esc(existing.tanggalRapor || 'Tanah Bumbu, 12 Desember 2026')}" /></div>
              <div class="form-group"><label for="gr-coach">Nama Head Coach</label><input type="text" id="gr-coach" class="form-control" value="${esc(existing.headCoach || 'Sofyan Noor')}" /></div>
            </div>
            <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;">
              <button type="submit" class="btn btn-red">${Icon('checkCircle', 16)} Simpan Rapor Capaian</button>
              ${selectedP ? `<button type="button" class="btn btn-gold" id="btn-gr-dl-pdf">${Icon('download', 16)} Unduh Rapor PDF</button>` : ''}
              ${selectedP ? `<button type="button" class="btn btn-blue" id="btn-gr-reset-pw">${Icon('key', 16)} Reset Password (PBA123)</button>` : ''}
            </div>
          </form>
        </div>

        <div class="card card-pad">
          <h3 style="font-family:var(--font-display);font-size:1.3rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 12px;">Daftar Rapor & Reset Password</h3>
          <div class="table-wrap">
            <table class="data-table" style="min-width:0;">
              <thead><tr><th>Peserta</th><th>Sem / Tahun</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                ${participants
                  .map((p) => {
                    const g = grades.find((x) => x.participantId === p.id);
                    return `
                      <tr>
                        <td><strong>${esc(p.nickname)}</strong><br/><span style="font-size:0.75rem;color:var(--ink-500);">${esc(p.username)}</span></td>
                        <td>${g ? `Sem ${esc(g.semester)} / ${esc(g.tahun || '2026/2027')}` : '-'}</td>
                        <td>${g ? '<span class="badge badge-green">Tersedia</span>' : '<span class="badge badge-gray">Belum Ada</span>'}</td>
                        <td>
                          <div style="display:flex;gap:4px;flex-wrap:wrap;">
                            <button type="button" class="btn btn-sm btn-outline" data-pick-g="${esc(p.id)}">Edit</button>
                            <button type="button" class="btn btn-sm btn-gold" data-dl-g="${esc(p.id)}" title="Unduh Rapor PDF">${Icon('download', 13)} PDF</button>
                            <button type="button" class="btn btn-sm btn-blue" data-rst-g="${esc(p.id)}" title="Reset ke PBA123">${Icon('key', 13)}</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    el.querySelector('#gr-participant').addEventListener('change', (e) => {
      state.gradeSelectedPid = e.target.value;
      renderGradesTab(el, state, reRender);
    });

    el.querySelector('#btn-auto-desc').addEventListener('click', () => {
      el.querySelector('#gr-desc').value = PDF.buildAutoDeskripsi({
        gerakDasar: el.querySelector('#gr-gd').value,
        fundamental: el.querySelector('#gr-fund').value,
        psikologis: el.querySelector('#gr-psi').value,
        fisikLabel: el.querySelector('#gr-fis').value
      });
    });

    el.querySelector('#grade-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await API.adminSaveGrade({
          participantId: el.querySelector('#gr-participant').value,
          semester: el.querySelector('#gr-semester').value.trim(),
          tahun: el.querySelector('#gr-tahun').value.trim(),
          gerakDasar: el.querySelector('#gr-gd').value,
          fundamental: el.querySelector('#gr-fund').value,
          psikologis: el.querySelector('#gr-psi').value,
          fisikLabel: el.querySelector('#gr-fis').value,
          deskripsiCapaian: el.querySelector('#gr-desc').value.trim(),
          tanggalRapor: el.querySelector('#gr-tgl').value.trim(),
          headCoach: el.querySelector('#gr-coach').value.trim()
        });
        await refreshAdminData(state);
        Utils.toast(res.message);
        reRender();
      } catch (err) {
        Utils.toast(err.message, 'error');
      }
    });

    el.querySelector('#btn-gr-dl-pdf')?.addEventListener('click', () => {
      if (!selectedP) return;
      const gNow = {
        semester: el.querySelector('#gr-semester').value.trim(),
        tahun: el.querySelector('#gr-tahun').value.trim(),
        gerakDasar: el.querySelector('#gr-gd').value,
        fundamental: el.querySelector('#gr-fund').value,
        psikologis: el.querySelector('#gr-psi').value,
        fisikLabel: el.querySelector('#gr-fis').value,
        deskripsiCapaian: el.querySelector('#gr-desc').value.trim(),
        tanggalRapor: el.querySelector('#gr-tgl').value.trim(),
        headCoach: el.querySelector('#gr-coach').value.trim()
      };
      PDF.downloadRaporPdf(selectedP, null, gNow, settings);
      Utils.toast(`Rapor Capaian PDF ${selectedP.nickname} diunduh.`);
    });

    el.querySelector('#btn-gr-reset-pw')?.addEventListener('click', async () => {
      if (!confirm('Reset password peserta terpilih kembali ke PBA123?')) return;
      try {
        const res = await API.adminResetPassword(selectedPid);
        Utils.toast(res.message);
      } catch (err) {
        Utils.toast(err.message, 'error');
      }
    });

    el.querySelectorAll('[data-pick-g]').forEach((b) => {
      b.addEventListener('click', () => {
        state.gradeSelectedPid = b.getAttribute('data-pick-g');
        renderGradesTab(el, state, reRender);
      });
    });

    el.querySelectorAll('[data-dl-g]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = participants.find((x) => x.id === b.getAttribute('data-dl-g'));
        const g = grades.find((x) => x.participantId === p.id);
        if (p) {
          PDF.downloadRaporPdf(p, null, g, settings);
          Utils.toast(`Rapor PDF ${p.nickname} diunduh.`);
        }
      });
    });

    el.querySelectorAll('[data-rst-g]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Reset password peserta ini kembali ke PBA123?')) return;
        try {
          const res = await API.adminResetPassword(b.getAttribute('data-rst-g'));
          Utils.toast(res.message);
        } catch (err) {
          Utils.toast(err.message, 'error');
        }
      });
    });
  }

  // ==================== TAB: UPLOAD EVENT & PRESTASI BERANDA ====================
  function renderEventsTab(el, state, reRender) {
    const { events } = state.adminData;
    const today = new Date().toISOString().slice(0, 10);

    el.innerHTML = `
      <div class="grid-2" style="grid-template-columns:1fr 1.25fr;align-items:start;">
        <div class="card card-pad" style="border-top:4px solid var(--red-600);">
          <h2 style="font-family:var(--font-display);font-size:1.45rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 6px;">Upload Event & Prestasi ke Beranda</h2>
          <p style="font-size:0.83rem;color:var(--ink-500);margin:0 0 16px;">Setiap item yang di-upload di sini akan <strong>langsung muncul otomatis di Beranda & Galeri</strong>.</p>
          <form id="event-upload-form">
            <div class="form-group" style="margin-bottom:12px;">
              <label for="ev-title">Judul Event / Prestasi <span class="req">*</span></label>
              <input type="text" id="ev-title" class="form-control" placeholder="Contoh: Juara 1 Kejurkab Basket 2026" required />
            </div>
            <div class="form-grid" style="margin-bottom:12px;">
              <div class="form-group">
                <label for="ev-cat">Kategori</label>
                <select id="ev-cat" class="form-control">
                  <option value="Prestasi">Prestasi</option>
                  <option value="Event">Event</option>
                </select>
              </div>
              <div class="form-group">
                <label for="ev-date">Tanggal</label>
                <input type="date" id="ev-date" class="form-control" value="${today}" required />
              </div>
            </div>
            <div class="form-grid" style="margin-bottom:12px;">
              <div class="form-group">
                <label for="ev-loc">Lokasi</label>
                <input type="text" id="ev-loc" class="form-control" placeholder="Lapangan Semi Indoor Hutan Kota Batulicin" />
              </div>
              <div class="form-group">
                <label for="ev-badge">Badge Hasil / Label</label>
                <input type="text" id="ev-badge" class="form-control" placeholder="Contoh: JUARA 1 U-14" />
              </div>
            </div>
            <div class="form-group" style="margin-bottom:12px;">
              <label for="ev-desc">Deskripsi</label>
              <textarea id="ev-desc" class="form-control" rows="3" placeholder="Ceritakan hasil pertandingan, momen penting, atau informasi event..."></textarea>
            </div>
            <div class="form-group" style="margin-bottom:12px;">
              <label>Upload Foto / Poster Event</label>
              <label class="file-drop" for="ev-file" style="padding:12px;">
                <span style="color:var(--blue-600);">${Icon('image', 22)}</span>
                <span style="font-size:0.84rem;font-weight:700;">Pilih gambar (JPG/PNG/WEBP)</span>
                <span class="file-drop-name" id="ev-file-name">Opsional — atau gunakan gambar default</span>
                <input type="file" id="ev-file" accept="image/*" />
              </label>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;font-size:0.86rem;">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;">
                <input type="checkbox" id="ev-home" checked /> Tampilkan langsung di bagian <strong>Prestasi & Event Beranda</strong>
              </label>
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;">
                <input type="checkbox" id="ev-slide" checked /> Jadikan juga <strong>Slide Banner Utama (Hero)</strong>
              </label>
            </div>
            <button type="submit" class="btn btn-red btn-lg" style="width:100%;" id="ev-submit-btn">
              ${Icon('upload', 18)} Upload & Tayangkan di Beranda
            </button>
          </form>
        </div>

        <div class="card card-pad">
          <h3 style="font-family:var(--font-display);font-size:1.35rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 12px;">Daftar Event & Prestasi Tayang (${events.length})</h3>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${events
              .map(
                (evt) => `
              <div style="display:flex;gap:12px;border:1px solid var(--border);border-radius:10px;padding:12px;align-items:center;flex-wrap:wrap;">
                <img src="${esc(evt.imageUrl)}" alt="" style="width:108px;height:70px;object-fit:cover;border-radius:7px;flex-shrink:0;background:#081e3f;" />
                <div style="flex:1;min-width:180px;">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
                    <span class="badge ${evt.category === 'Prestasi' ? 'badge-gold' : 'badge-red'}">${esc(evt.category)}</span>
                    ${evt.resultBadge ? `<span class="badge badge-navy">${esc(evt.resultBadge)}</span>` : ''}
                    ${evt.showOnHome !== false ? '<span class="badge badge-green">Beranda</span>' : '<span class="badge badge-gray">Disembunyikan</span>'}
                  </div>
                  <div style="font-weight:800;color:var(--navy-900);font-size:0.95rem;">${esc(evt.title)}</div>
                  <div style="font-size:0.78rem;color:var(--ink-500);">${esc(Utils.formatDate(evt.date))} • ${esc(evt.location || '-')}</div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-sm btn-outline" data-toggle-home="${esc(evt.id)}">${evt.showOnHome !== false ? 'Sembunyikan' : 'Tampilkan'}</button>
                  <button type="button" class="btn btn-sm btn-outline" data-del-ev="${esc(evt.id)}" style="color:var(--red-600);">${Icon('trash', 14)}</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    const fileInput = el.querySelector('#ev-file');
    const fileNameEl = el.querySelector('#ev-file-name');
    fileInput.addEventListener('change', () => {
      const f = fileInput.files[0];
      fileNameEl.textContent = f ? f.name : 'Opsional — atau gunakan gambar default';
    });

    el.querySelector('#event-upload-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = el.querySelector('#ev-submit-btn');
      btn.disabled = true;
      btn.textContent = 'Mengupload...';
      try {
        let imageDataUrl = '';
        let imageFileName = '';
        if (fileInput.files[0]) {
          const ip = await Utils.compressImageForUpload(fileInput.files[0], { maxWidth: 1280, maxHeight: 900, quality: 0.80, targetMaxBytes: 240 * 1024 });
          imageFileName = ip.fileName;
          imageDataUrl = ip.dataUrl;
        }
        const res = await API.adminCreateEvent({
          title: el.querySelector('#ev-title').value.trim(),
          category: el.querySelector('#ev-cat').value,
          date: el.querySelector('#ev-date').value,
          location: el.querySelector('#ev-loc').value.trim(),
          resultBadge: el.querySelector('#ev-badge').value.trim(),
          description: el.querySelector('#ev-desc').value.trim(),
          showOnHome: el.querySelector('#ev-home').checked,
          featuredSlide: el.querySelector('#ev-slide').checked,
          imageDataUrl,
          imageFileName
        });
        await refreshAdminData(state);
        Utils.toast(res.message);
        reRender();
      } catch (err) {
        Utils.toast(err.message, 'error');
        btn.disabled = false;
        btn.innerHTML = `${Icon('upload', 18)} Upload & Tayangkan di Beranda`;
      }
    });

    el.querySelectorAll('[data-toggle-home]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const evt = events.find((x) => x.id === btn.getAttribute('data-toggle-home'));
        if (!evt) return;
        try {
          await API.adminUpdateEvent(evt.id, { showOnHome: evt.showOnHome === false });
          await refreshAdminData(state);
          Utils.toast('Status tampilan Beranda diperbarui.');
          reRender();
        } catch (err) {
          Utils.toast(err.message, 'error');
        }
      });
    });

    el.querySelectorAll('[data-del-ev]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Hapus event/prestasi ini?')) return;
        try {
          await API.adminDeleteEvent(btn.getAttribute('data-del-ev'));
          await refreshAdminData(state);
          Utils.toast('Event/Prestasi dihapus.');
          reRender();
        } catch (err) {
          Utils.toast(err.message, 'error');
        }
      });
    });
  }

  // ==================== TAB: PENGATURAN & GOOGLE DRIVE (+ HIDE/UNHIDE MEDSOS) ====================
  function renderSettingsTab(el, state, reRender) {
    const { settings } = state.adminData;
    const social = settings.social || {};
    const socVisible = settings.socialVisible !== false;

    el.innerHTML = `
      <div class="card card-pad" style="max-width:860px;margin-bottom:20px;border-left:6px solid ${socVisible ? '#16a34a' : '#64748b'};background:${socVisible ? '#f0fdf4' : '#f8fafc'};">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;">
          <div>
            <span class="badge ${socVisible ? 'badge-green' : 'badge-red'}">${socVisible ? 'MEDIA SOSIAL: TAMPIL' : 'MEDIA SOSIAL: DISEMBUNYIKAN (HIDE)'}</span>
            <h3 style="font-family:var(--font-display);font-size:1.35rem;text-transform:uppercase;color:var(--navy-900);margin:6px 0 2px;">Kontrol Tampilan Link Media Sosial</h3>
            <p style="margin:0;font-size:0.84rem;color:var(--ink-700);">Atur apakah ikon/link media sosial di bagian Header (topbar) dan Footer ditampilkan atau disembunyikan.</p>
          </div>
          <button type="button" class="btn ${socVisible ? 'btn-red' : 'btn-gold'}" id="btn-toggle-social">
            ${Icon(socVisible ? 'shield' : 'eye', 16)} ${socVisible ? 'Hide Media Sosial' : 'Unhide Media Sosial'}
          </button>
        </div>
      </div>

      <div class="card card-pad" style="max-width:860px;">
        <h2 style="font-family:var(--font-display);font-size:1.45rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 16px;">Pengaturan Hubungi Kami, Media Sosial & Google Drive</h2>
        <form id="settings-form">
          <div class="form-grid">
            <div class="form-group">
              <label for="st-disp-phone">No. Admin (Tampilan)</label>
              <input type="text" id="st-disp-phone" class="form-control" value="${esc(settings.adminDisplayPhone || '')}" />
            </div>
            <div class="form-group">
              <label for="st-phone">No. WhatsApp (Format 628...)</label>
              <input type="text" id="st-phone" class="form-control" value="${esc(settings.adminPhone || '')}" />
            </div>
            <div class="form-group">
              <label for="st-email">Email Klub</label>
              <input type="email" id="st-email" class="form-control" value="${esc(settings.email || '')}" />
            </div>
            <div class="form-group">
              <label for="st-hours">Jam Operasional</label>
              <input type="text" id="st-hours" class="form-control" value="${esc(settings.officeHours || '')}" />
            </div>
            <div class="form-group full">
              <label for="st-addr">Alamat Lapangan / Markas (1 baris per lapangan)</label>
              <textarea id="st-addr" class="form-control" rows="2">${esc(settings.address || '')}</textarea>
            </div>

            <div class="form-group full" style="margin-top:8px;padding-top:16px;border-top:1px solid var(--border);">
              <label for="st-drive">URL Folder Google Drive Dokumentasi Klub</label>
              <input type="url" id="st-drive" class="form-control" value="${esc(settings.googleDriveFolderUrl || '')}" placeholder="https://drive.google.com/drive/folders/XXXXXXXX" />
              <span class="form-hint">Pastikan folder Google Drive diatur ke "Siapa saja yang memiliki link dapat melihat". Sistem otomatis mengambil Folder ID untuk embed preview langsung di halaman <strong>Galeri</strong>.</span>
            </div>

            <div class="form-group"><label for="st-ig">Instagram URL</label><input type="url" id="st-ig" class="form-control" value="${esc(social.instagram || '')}" /></div>
            <div class="form-group"><label for="st-fb">Facebook URL</label><input type="url" id="st-fb" class="form-control" value="${esc(social.facebook || '')}" /></div>
            <div class="form-group"><label for="st-yt">YouTube URL</label><input type="url" id="st-yt" class="form-control" value="${esc(social.youtube || '')}" /></div>
            <div class="form-group"><label for="st-tt">TikTok URL</label><input type="url" id="st-tt" class="form-control" value="${esc(social.tiktok || '')}" /></div>
          </div>

          <div style="margin-top:20px;">
            <button type="submit" class="btn btn-blue btn-lg">${Icon('checkCircle', 18)} Simpan Pengaturan</button>
          </div>
        </form>
      </div>
    `;

    el.querySelector('#btn-toggle-social').addEventListener('click', async () => {
      try {
        const res = await API.adminToggleSocial(!socVisible);
        await refreshAdminData(state);
        App.renderHeaderSocials();
        App.renderFooter();
        Utils.toast(res.message);
        reRender();
      } catch (err) {
        Utils.toast(err.message, 'error');
      }
    });

    el.querySelector('#settings-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const waNum = el.querySelector('#st-phone').value.trim();
        const res = await API.adminSaveSettings({
          adminDisplayPhone: el.querySelector('#st-disp-phone').value.trim(),
          adminPhone: waNum,
          email: el.querySelector('#st-email').value.trim(),
          officeHours: el.querySelector('#st-hours').value.trim(),
          address: el.querySelector('#st-addr').value.trim(),
          googleDriveFolderUrl: el.querySelector('#st-drive').value.trim(),
          social: {
            instagram: el.querySelector('#st-ig').value.trim(),
            facebook: el.querySelector('#st-fb').value.trim(),
            youtube: el.querySelector('#st-yt').value.trim(),
            tiktok: el.querySelector('#st-tt').value.trim(),
            whatsapp: Utils.waLink(waNum)
          }
        });
        await refreshAdminData(state);
        App.renderHeaderSocials();
        App.renderFooter();
        Utils.toast(res.message);
        reRender();
      } catch (err) {
        Utils.toast(err.message, 'error');
      }
    });
  }

  // ==================== TAB: PENDAFTARAN EVENT (HIDE / UNHIDE) ====================
  function renderEventRegAdminTab(el, state, reRender) {
    const isVisible = state.adminData.settings.eventRegVisible !== false;
    const cfg = state.adminData.eventRegConfig || {
      eventName: 'Pegasus Cup Tanah Bumbu 2027',
      date: '2027-02-15',
      location: 'Lapangan Semi Indoor Hutan Kota Batulicin',
      fee: 'Rp 250.000 / Tim',
      description: '',
      categories: ['KU-10 (Mini)', 'KU-12 (SD)', 'KU-14 (SMP)', 'KU-16 (SMA)', 'KU-18 (Pelajar)', '3x3 Basketball']
    };
    const regs = state.adminData.eventRegistrations || [];

    el.innerHTML = `
      <!-- HIDE / UNHIDE TOGGLE CARD -->
      <div class="card card-pad" style="margin-bottom:24px;border-left:6px solid ${isVisible ? '#16a34a' : '#64748b'};background:${isVisible ? '#f0fdf4' : '#f8fafc'};">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px;">
          <div>
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
              <span class="badge ${isVisible ? 'badge-green' : 'badge-red'}">${isVisible ? 'STATUS: TAMPIL (UNHIDE)' : 'STATUS: DISEMBUNYIKAN (HIDE)'}</span>
            </div>
            <h2 style="font-family:var(--font-display);font-size:1.5rem;text-transform:uppercase;color:var(--navy-900);margin:0;">Kontrol Menu Pendaftaran Event</h2>
            <p style="margin:4px 0 0;font-size:0.87rem;color:var(--ink-700);">
              ${isVisible
                ? 'Menu <strong>Pendaftaran Event</strong> saat ini <strong>muncul</strong> di sebelah menu Tentang Kami pada navbar dan footer.'
                : 'Menu <strong>Pendaftaran Event</strong> saat ini <strong>disembunyikan</strong> dari pengunjung website dan formulir ditutup sementara.'}
            </p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn ${isVisible ? 'btn-red' : 'btn-gold'} btn-lg" id="btn-toggle-evreg">
              ${Icon(isVisible ? 'shield' : 'eye', 18)}
              ${isVisible ? 'Hide Pendaftaran Event' : 'Unhide Pendaftaran Event'}
            </button>
          </div>
        </div>
      </div>

      <div class="grid-2" style="grid-template-columns:1fr 1.35fr;align-items:start;">
        <!-- KONFIGURASI EVENT -->
        <div class="card card-pad">
          <h3 style="font-family:var(--font-display);font-size:1.3rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 12px;">Pengaturan Info Event</h3>
          <form id="evreg-cfg-form">
            <div class="form-group" style="margin-bottom:11px;">
              <label for="erc-name">Nama Event / Turnamen</label>
              <input type="text" id="erc-name" class="form-control" value="${esc(cfg.eventName || '')}" required />
            </div>
            <div class="form-grid" style="margin-bottom:11px;">
              <div class="form-group">
                <label for="erc-date">Tanggal</label>
                <input type="date" id="erc-date" class="form-control" value="${esc(cfg.date || '')}" />
              </div>
              <div class="form-group">
                <label for="erc-fee">Biaya</label>
                <input type="text" id="erc-fee" class="form-control" value="${esc(cfg.fee || '')}" />
              </div>
            </div>
            <div class="form-group" style="margin-bottom:11px;">
              <label for="erc-loc">Lokasi</label>
              <input type="text" id="erc-loc" class="form-control" value="${esc(cfg.location || '')}" />
            </div>
            <div class="form-group" style="margin-bottom:11px;">
              <label for="erc-cats">Kategori (pisahkan dengan koma)</label>
              <input type="text" id="erc-cats" class="form-control" value="${esc((cfg.categories || []).join(', '))}" />
            </div>
            <div class="form-group" style="margin-bottom:14px;">
              <label for="erc-desc">Deskripsi Pendaftaran</label>
              <textarea id="erc-desc" class="form-control" rows="3">${esc(cfg.description || '')}</textarea>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="submit" class="btn btn-blue" style="flex:1;">${Icon('checkCircle', 16)} Simpan Info Event</button>
              <button type="button" class="btn btn-gold" id="btn-gen-flyer" style="flex:1;">${Icon('image', 16)} Buat Flyer PNG (Portrait)</button>
            </div>
          </form>
        </div>

        <!-- DATA PENDAFTAR EVENT -->
        <div class="card card-pad">
          <h3 style="font-family:var(--font-display);font-size:1.3rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 12px;">Daftar Pendaftar Event (${regs.length})</h3>
          ${
            regs.length
              ? `<div class="table-wrap">
                  <table class="data-table" style="min-width:560px;">
                    <thead><tr><th>Kode</th><th>Tim / Peserta</th><th>Kategori</th><th>PIC & WA</th><th>Berkas</th><th>Aksi</th></tr></thead>
                    <tbody>
                      ${regs
                        .map(
                          (r) => `
                        <tr>
                          <td><span class="badge badge-navy">${esc(r.code)}</span></td>
                          <td><strong>${esc(r.teamOrName)}</strong><br/><span style="font-size:0.76rem;color:var(--ink-500);">${esc(r.schoolOrClub || '-')} (${esc(r.playerCount || 1)} pemain)</span></td>
                          <td><span class="badge badge-blue">${esc(r.category)}</span></td>
                          <td>${esc(r.contactPerson)}<br/><a href="${esc(Utils.waLink(r.phone))}" target="_blank" rel="noopener" style="color:var(--blue-700);font-weight:700;font-size:0.8rem;">${esc(r.phone)}</a></td>
                          <td>${r.docPath ? `<a href="${esc(r.docPath)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline">${Icon('eye', 13)} Lihat</a>` : '-'}</td>
                          <td><button type="button" class="btn btn-sm btn-outline" data-del-er="${esc(r.id)}" style="color:var(--red-600);">${Icon('trash', 13)}</button></td>
                        </tr>
                      `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
              : `<div class="empty-state">Belum ada pendaftar event yang masuk.</div>`
          }
        </div>
      </div>
    `;

    el.querySelector('#btn-toggle-evreg').addEventListener('click', async () => {
      try {
        const res = await API.adminToggleEventReg(!isVisible);
        await refreshAdminData(state);
        Utils.toast(res.message);
        reRender();
      } catch (err) {
        Utils.toast(err.message, 'error');
      }
    });

    el.querySelector('#btn-gen-flyer').addEventListener('click', async () => {
      const currentCfg = {
        eventName: el.querySelector('#erc-name').value.trim() || cfg.eventName,
        date: el.querySelector('#erc-date').value || cfg.date,
        fee: el.querySelector('#erc-fee').value.trim() || cfg.fee,
        location: el.querySelector('#erc-loc').value.trim() || cfg.location,
        description: el.querySelector('#erc-desc').value.trim() || cfg.description,
        categories: el
          .querySelector('#erc-cats')
          .value.split(',')
          .map((x) => x.trim())
          .filter(Boolean)
      };
      const canvas = await PDF.drawEventFlyerCanvas(currentCfg, state.adminData.settings);
      const dataUrl = canvas.toDataURL('image/png');
      Utils.openModal(
        `<div style="text-align:center;">
          <h2 style="font-family:var(--font-display);font-size:1.5rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 12px;">Preview Flyer Event (Portrait 1080×1350)</h2>
          <img src="${dataUrl}" alt="Flyer Event" style="max-height:62vh;margin:0 auto 16px;border-radius:10px;box-shadow:var(--shadow-lg);" />
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline" onclick="Utils.closeModal()">Tutup</button>
            <button type="button" class="btn btn-red btn-lg" id="btn-dl-flyer-now">${Icon('download', 18)} Unduh Flyer PNG</button>
          </div>
        </div>`,
        true
      );
      document.getElementById('btn-dl-flyer-now').addEventListener('click', () => {
        PDF.downloadEventFlyerPng(currentCfg, state.adminData.settings);
        Utils.toast('Flyer Pendaftaran Event (PNG Portrait) berhasil diunduh!');
      });
    });

    el.querySelector('#evreg-cfg-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const cats = el
          .querySelector('#erc-cats')
          .value.split(',')
          .map((x) => x.trim())
          .filter(Boolean);
        const res = await API.adminSaveEventRegConfig({
          eventName: el.querySelector('#erc-name').value.trim(),
          date: el.querySelector('#erc-date').value,
          fee: el.querySelector('#erc-fee').value.trim(),
          location: el.querySelector('#erc-loc').value.trim(),
          description: el.querySelector('#erc-desc').value.trim(),
          categories: cats
        });
        await refreshAdminData(state);
        Utils.toast(res.message);
        reRender();
      } catch (err) {
        Utils.toast(err.message, 'error');
      }
    });

    el.querySelectorAll('[data-del-er]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Hapus data pendaftaran event ini?')) return;
        try {
          await API.adminDeleteEventReg(btn.getAttribute('data-del-er'));
          await refreshAdminData(state);
          Utils.toast('Data pendaftaran event dihapus.');
          reRender();
        } catch (err) {
          Utils.toast(err.message, 'error');
        }
      });
    });
  }

  // ==================== TAB: MONITOR KAPASITAS STORAGE SUPABASE ====================
  async function renderStorageTab(el, state) {
    el.innerHTML = `<div class="card card-pad" style="text-align:center;color:var(--ink-500);">Menghitung kapasitas storage Supabase...</div>`;
    try {
      const st = state.storageUsage || (await API.adminStorageUsage());
      state.storageUsage = st;
      const barColor = st.percentUsed >= 85 ? '#dc2626' : st.percentUsed >= 60 ? '#d97706' : '#16a34a';
      const bucketLabels = {
        documents: 'Dokumen KIA / KK / Roster',
        'participant-photos': 'Foto Peserta (KTA)',
        'event-posters': 'Poster Event & Prestasi'
      };

      el.innerHTML = `
        <div class="card card-pad" style="margin-bottom:22px;border-top:5px solid ${barColor};">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
            <div>
              <span class="badge ${st.percentUsed >= 85 ? 'badge-red' : st.percentUsed >= 60 ? 'badge-gold' : 'badge-green'}">Supabase Storage Free Plan (1 GB)</span>
              <h2 style="font-family:var(--font-display);font-size:1.55rem;text-transform:uppercase;color:var(--navy-900);margin:6px 0 2px;">Kapasitas Storage Terpakai</h2>
              <p style="margin:0;font-size:0.86rem;color:var(--ink-500);">Seluruh gambar registrasi & event kini otomatis dikompres agar tetap tajam namun sangat hemat storage.</p>
            </div>
            <button type="button" class="btn btn-blue btn-sm" id="btn-refresh-storage">${Icon('refresh', 15)} Muat Ulang</button>
          </div>

          <div class="grid-4" style="margin-bottom:18px;">
            <div class="kv-item" style="text-align:center;">
              <div class="kv-label">Terpakai</div>
              <div class="kv-value" style="font-size:1.5rem;color:${barColor};">${esc(Utils.formatBytes(st.totalBytes))}</div>
            </div>
            <div class="kv-item" style="text-align:center;">
              <div class="kv-label">Sisa Kapasitas</div>
              <div class="kv-value" style="font-size:1.5rem;color:var(--navy-900);">${esc(Utils.formatBytes(st.remainingBytes))}</div>
            </div>
            <div class="kv-item" style="text-align:center;">
              <div class="kv-label">Persentase</div>
              <div class="kv-value" style="font-size:1.5rem;color:${barColor};">${esc(st.percentUsed)}%</div>
            </div>
            <div class="kv-item" style="text-align:center;">
              <div class="kv-label">Total File</div>
              <div class="kv-value" style="font-size:1.5rem;color:var(--blue-700);">${esc(st.totalFiles)} File</div>
            </div>
          </div>

          <div style="margin-bottom:8px;display:flex;justify-content:space-between;font-size:0.8rem;font-weight:700;color:var(--ink-700);">
            <span>${esc(Utils.formatBytes(st.totalBytes))} terpakai</span>
            <span>Kuota: ${esc(Utils.formatBytes(st.quotaBytes))}</span>
          </div>
          <div style="height:18px;border-radius:99px;background:#e2e8f0;overflow:hidden;">
            <div style="height:100%;width:${Math.max(st.totalBytes > 0 ? 1 : 0, Math.min(100, st.percentUsed))}%;background:${barColor};border-radius:99px;transition:width 0.4s ease;"></div>
          </div>
        </div>

        <div class="grid-3" style="margin-bottom:22px;">
          ${(st.buckets || [])
            .map(
              (b) => `
            <div class="card card-pad" style="border-left:5px solid ${b.isPublic ? 'var(--blue-600)' : 'var(--gold-500)'};">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <span class="badge ${b.isPublic ? 'badge-blue' : 'badge-gold'}">${b.isPublic ? 'Publik' : 'Privat'}</span>
                <span style="font-size:0.8rem;color:var(--ink-500);font-weight:700;">${esc(b.fileCount)} file</span>
              </div>
              <h3 style="font-family:var(--font-display);font-size:1.2rem;text-transform:uppercase;color:var(--navy-900);margin:4px 0;">${esc(b.label || bucketLabels[b.id] || b.id)}</h3>
              <div style="font-family:var(--font-display);font-size:1.65rem;color:var(--navy-900);font-weight:700;">${esc(Utils.formatBytes(b.totalBytes))}</div>
              <div style="font-size:0.75rem;color:var(--ink-500);">Bucket: <code>${esc(b.id)}</code></div>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="card card-pad">
          <h3 style="font-family:var(--font-display);font-size:1.3rem;text-transform:uppercase;color:var(--navy-900);margin:0 0 12px;">Daftar File Terbesar (Top 20)</h3>
          ${
            (st.largestFiles || []).length
              ? `<div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>#</th><th>Bucket</th><th>Nama File</th><th>Ukuran</th><th>Diunggah</th></tr></thead>
                    <tbody>
                      ${st.largestFiles
                        .map(
                          (f, idx) => `
                        <tr>
                          <td>${idx + 1}</td>
                          <td><span class="badge ${f.bucket === 'documents' ? 'badge-gold' : 'badge-blue'}">${esc(f.bucket)}</span></td>
                          <td style="font-size:0.82rem;word-break:break-all;">${esc(f.name)}</td>
                          <td><strong>${esc(Utils.formatBytes(f.size))}</strong></td>
                          <td style="font-size:0.8rem;color:var(--ink-500);">${esc(f.updatedAt ? Utils.formatDate(f.updatedAt) : '-')}</td>
                        </tr>
                      `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
              : `<div class="empty-state">Belum ada file tersimpan di Supabase Storage.</div>`
          }
        </div>
      `;

      el.querySelector('#btn-refresh-storage').addEventListener('click', async () => {
        state.storageUsage = null;
        await renderStorageTab(el, state);
        Utils.toast('Data kapasitas storage diperbarui.');
      });
    } catch (err) {
      el.innerHTML = `<div class="alert alert-danger">${Icon('shield', 18)} <div>Gagal membaca kapasitas storage: ${esc(err.message)}</div></div>`;
    }
  }

  // ==================== MAIN ADMIN RENDER ====================
  function renderAdmin(container, state) {
    if (!state.adminData || !API.getToken('admin')) {
      renderAdminLogin(container, state);
      return;
    }

    const activeTab = state.adminTab || 'events';
    const d = state.adminData;
    const evRegVisible = d.settings.eventRegVisible !== false;

    container.innerHTML = `
      <div class="page-header-band">
        <div class="container" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;">
          <div>
            <div class="section-eyebrow">Administrator Dashboard</div>
            <h1 class="section-title">Panel Admin Pegasus Basketball Academy</h1>
            <p class="section-desc">Peserta: <strong>${d.participants.length}</strong> • Sesi Presensi: <strong>${d.attendance.length}</strong> • Event & Prestasi: <strong>${d.events.length}</strong> • Pendaftar Event: <strong>${(d.eventRegistrations || []).length}</strong></p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-gold" data-nav="beranda">${Icon('eye', 16)} Lihat Beranda</button>
            <button type="button" class="btn btn-red" id="btn-adm-logout">${Icon('logOut', 16)} Logout Admin</button>
          </div>
        </div>
      </div>

      <section class="section">
        <div class="container">
          <div class="tabs-bar" id="adm-tabs">
            <button type="button" class="tab-btn ${activeTab === 'events' ? 'active' : ''}" data-atab="events">${Icon('upload', 16)} Upload Event & Prestasi</button>
            <button type="button" class="tab-btn ${activeTab === 'event-reg' ? 'active' : ''}" data-atab="event-reg">${Icon('calendar', 16)} Pendaftaran Event <span class="badge ${evRegVisible ? 'badge-green' : 'badge-red'}" style="margin-left:4px;font-size:0.64rem;padding:2px 6px;">${evRegVisible ? 'ON' : 'HIDE'}</span></button>
            <button type="button" class="tab-btn ${activeTab === 'attendance' ? 'active' : ''}" data-atab="attendance">${Icon('clipboard', 16)} Presensi Kehadiran</button>
            <button type="button" class="tab-btn ${activeTab === 'participants' ? 'active' : ''}" data-atab="participants">${Icon('users', 16)} Data Peserta (${d.participants.length})</button>
            <button type="button" class="tab-btn ${activeTab === 'grades' ? 'active' : ''}" data-atab="grades">${Icon('chart', 16)} Nilai Semester & Reset Password</button>
            <button type="button" class="tab-btn ${activeTab === 'storage' ? 'active' : ''}" data-atab="storage">${Icon('folder', 16)} Storage</button>
            <button type="button" class="tab-btn ${activeTab === 'settings' ? 'active' : ''}" data-atab="settings">${Icon('settings', 16)} Pengaturan & Google Drive</button>
          </div>

          <div id="adm-tab-content"></div>
        </div>
      </section>
    `;

    const tabEl = container.querySelector('#adm-tab-content');
    const reRender = () => renderAdmin(container, state);

    if (activeTab === 'events') renderEventsTab(tabEl, state, reRender);
    else if (activeTab === 'event-reg') renderEventRegAdminTab(tabEl, state, reRender);
    else if (activeTab === 'attendance') renderAttendanceTab(tabEl, state, reRender);
    else if (activeTab === 'participants') renderParticipantsTab(tabEl, state, reRender);
    else if (activeTab === 'grades') renderGradesTab(tabEl, state, reRender);
    else if (activeTab === 'storage') renderStorageTab(tabEl, state);
    else if (activeTab === 'settings') renderSettingsTab(tabEl, state, reRender);

    container.querySelectorAll('#adm-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminTab = btn.getAttribute('data-atab');
        renderAdmin(container, state);
      });
    });

    container.querySelector('#btn-adm-logout').addEventListener('click', () => {
      API.setToken('admin', '');
      state.adminData = null;
      state.adminUser = null;
      Utils.toast('Logout admin berhasil.', 'info');
      renderAdmin(container, state);
    });
  }

  window.AdminViews = {
    renderAdmin
  };
})();
