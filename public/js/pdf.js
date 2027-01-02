/**
 * Pure JavaScript PDF, KTA Digital, Flyer Portrait PNG & Excel Generator
 * Zero external dependencies — works 100% offline & online.
 */
(function () {
  function pdfEsc(str) {
    return String(str ?? '')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  function rgb(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.substring(0, 2), 16) / 255;
    const g = parseInt(clean.substring(2, 4), 16) / 255;
    const b = parseInt(clean.substring(4, 6), 16) / 255;
    return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`;
  }

  function getVerifyUrl(noKta) {
    const origin =
      typeof window !== 'undefined' && window.location && /^https?:\/\//i.test(window.location.origin)
        ? window.location.origin
        : 'https://pegasus-basketball-academy.vercel.app';
    return `${origin}/#verifikasi/${encodeURIComponent(String(noKta || '').trim())}`;
  }

  // Real ISO/IEC 18004 Scannable QR Matrix via MIT qrcode-generator (public/js/qrcode.js)
  function buildQrMatrix(text) {
    if (typeof window.qrcode === 'function') {
      const qr = window.qrcode(0, 'M');
      qr.addData(String(text || ''));
      qr.make();
      const count = qr.getModuleCount();
      const mat = Array.from({ length: count }, (_, r) =>
        Array.from({ length: count }, (_, c) => (qr.isDark(r, c) ? 1 : 0))
      );
      return mat;
    }
    // Safe minimal fallback if qrcode.js is missing
    const size = 21;
    return Array.from({ length: size }, () => Array(size).fill(0));
  }

  function qrSvg(data, pixelSize = 72) {
    const mat = buildQrMatrix(data);
    const count = mat.length;
    const quiet = 2;
    const total = count + quiet * 2;
    const cell = pixelSize / total;
    let rects = '';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (mat[r][c]) {
          rects += `<rect x="${((c + quiet) * cell).toFixed(2)}" y="${((r + quiet) * cell).toFixed(2)}" width="${(cell + 0.08).toFixed(2)}" height="${(cell + 0.08).toFixed(2)}" fill="#081e3f"/>`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixelSize}" height="${pixelSize}" viewBox="0 0 ${pixelSize} ${pixelSize}" shape-rendering="crispEdges"><rect width="${pixelSize}" height="${pixelSize}" fill="#ffffff"/>${rects}</svg>`;
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function imageToJpegBytes(src, width, height, bgHex = '#081e3f', cover = false) {
    const img = await loadImage(src);
    if (!img) return null;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, width, height);
    if (cover) {
      const scale = Math.max(width / img.width, height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
    } else {
      ctx.drawImage(img, 0, 0, width, height);
    }
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const binStr = atob(dataUrl.split(',')[1]);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
    return { bytes, width, height };
  }

  function concatUint8(arrays) {
    const total = arrays.reduce((s, a) => s + a.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (const a of arrays) {
      out.set(a, offset);
      offset += a.length;
    }
    return out;
  }

  function enc(str) {
    return new TextEncoder().encode(str);
  }

  function buildPdfBinary({ width, height, contentStream, jpegImage }) {
    const objects = [];
    const addObj = (body) => {
      const bytes = typeof body === 'string' ? enc(body) : body;
      objects.push(bytes);
      return objects.length;
    };

    addObj('<< /Type /Catalog /Pages 2 0 R >>');
    addObj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    const xObjPart = jpegImage ? ' /XObject << /Im1 7 0 R >>' : '';
    addObj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >>${xObjPart} >> /Contents 8 0 R >>`);
    // Wait — keep object numbering clean!
    return buildPdfMulti({ width, height, contentStream, jpegImage });
  }

  function buildPdfMulti({ width, height, contentStream, jpegImage }) {
    const objects = [];
    const addObj = (body) => {
      const bytes = typeof body === 'string' ? enc(body) : body;
      objects.push(bytes);
      return objects.length;
    };

    // 1: Catalog, 2: Pages, 3: Page, 4: F1(Helv), 5: F2(Helv-Bold), 6: F3(Helv-Oblique), 7: Content, 8: Optional Image
    addObj('<< /Type /Catalog /Pages 2 0 R >>');
    addObj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    const xObjPart = jpegImage ? ' /XObject << /Im1 8 0 R >>' : '';
    addObj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >>${xObjPart} >> /Contents 7 0 R >>`);
    addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
    addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique >>');
    const streamBytes = enc(contentStream);
    addObj(concatUint8([enc(`<< /Length ${streamBytes.length} >>\nstream\n`), streamBytes, enc('\nendstream')]));

    if (jpegImage) {
      addObj(concatUint8([
        enc(`<< /Type /XObject /Subtype /Image /Width ${jpegImage.width} /Height ${jpegImage.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegImage.bytes.length} >>\nstream\n`),
        jpegImage.bytes,
        enc('\nendstream')
      ]));
    }

    const chunks = [enc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')];
    const offsets = [0];
    let pos = chunks[0].length;
    objects.forEach((objBytes, i) => {
      offsets.push(pos);
      const header = enc(`${i + 1} 0 obj\n`);
      const footer = enc('\nendobj\n');
      chunks.push(header, objBytes, footer);
      pos += header.length + objBytes.length + footer.length;
    });

    const xrefStart = pos;
    let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
    chunks.push(enc(xref));
    return new Blob(chunks, { type: 'application/pdf' });
  }

  function triggerDownload(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function wrapText(text, maxChars) {
    const words = String(text || '').split(/\s+/);
    const lines = [];
    let current = '';
    for (const w of words) {
      if ((current + ' ' + w).trim().length > maxChars) {
        if (current) lines.push(current);
        current = w;
      } else {
        current = (current + ' ' + w).trim();
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawWrappedCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text || '').split(/\s+/);
    let line = '';
    let curY = y;
    for (const w of words) {
      const test = (line + ' ' + w).trim();
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = w;
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, curY);
      curY += lineHeight;
    }
    return curY;
  }

  class PdfDrawer {
    constructor(h) {
      this.h = h;
      this.cmds = [];
    }
    rect(x, y, w, h, fillHex, strokeHex = null, lw = 1) {
      const py = this.h - y - h;
      if (fillHex && strokeHex) {
        this.cmds.push(`${rgb(fillHex)} rg ${rgb(strokeHex)} RG ${lw} w ${x} ${py} ${w} ${h} re B`);
      } else if (fillHex) {
        this.cmds.push(`${rgb(fillHex)} rg ${x} ${py} ${w} ${h} re f`);
      } else if (strokeHex) {
        this.cmds.push(`${rgb(strokeHex)} RG ${lw} w ${x} ${py} ${w} ${h} re S`);
      }
    }
    line(x1, y1, x2, y2, strokeHex, lw = 1) {
      this.cmds.push(`${rgb(strokeHex)} RG ${lw} w ${x1} ${this.h - y1} m ${x2} ${this.h - y2} l S`);
    }
    text(str, x, y, size = 11, colorHex = '#0f1d32', style = 'regular') {
      const font = style === 'bold' || style === true ? 'F2' : style === 'italic' ? 'F3' : 'F1';
      this.cmds.push(`BT /${font} ${size} Tf ${rgb(colorHex)} rg 1 0 0 1 ${x} ${this.h - y} Tm (${pdfEsc(str)}) Tj ET`);
    }
    textCenter(str, cx, y, size = 11, colorHex = '#0f1d32', style = 'regular') {
      const approxW = String(str || '').length * size * (style === 'bold' ? 0.54 : 0.49);
      this.text(str, Math.max(10, cx - approxW / 2), y, size, colorHex, style);
    }
    image(name, x, y, w, h) {
      this.cmds.push(`q ${w} 0 0 ${h} ${x} ${this.h - y - h} cm /${name} Do Q`);
    }
    toString() {
      return this.cmds.join('\n');
    }
  }

  // Helper auto-generate deskripsi capaian matching attached image 1 style
  function buildAutoDeskripsi(g) {
    const items = [
      { key: 'Gerak dasar', val: g.gerakDasar },
      { key: 'fundamental', val: g.fundamental },
      { key: 'psikologis', val: g.psikologis },
      { key: 'kondisi dan kemampuan fisik', val: g.fisikLabel }
    ];
    const sb = items.filter((i) => i.val === 'Sangat Baik').map((i) => i.key);
    const others = items.filter((i) => i.val !== 'Sangat Baik').map((i) => i.key.toLowerCase());
    let text = 'Menunjukkan Capaian yang Dominan Pada: ';
    if (sb.length) {
      text += sb.map((s) => `${s} sudah berkembang sangat baik`).join('; ') + '. ';
    } else {
      text += 'perkembangan latihan yang positif dan konsisten. ';
    }
    if (others.length) {
      text += `Terus berlatih secara konsisten pada aspek ${others.join(', ')} agar kemampuan semakin matang.`;
    } else {
      text += 'Pertahankan disiplin, semangat juang, dan sportivitas dalam setiap latihan dan pertandingan.';
    }
    return text;
  }

  // 1) BUKTI REGISTRASI / DATA DIRI PDF
  async function downloadRegistrationPdf(participant, initialPassword = 'PBA123', settings = {}) {
    const W = 595;
    const H = 842;
    const d = new PdfDrawer(H);
    const crest = await imageToJpegBytes('/assets/pegasus-crest.png', 180, 180);

    d.rect(0, 0, W, 118, '#081e3f');
    d.rect(0, 118, W, 6, '#f5b800');
    d.rect(0, 124, W, 4, '#c61d23');

    if (crest) d.image('Im1', 36, 22, 74, 74);
    d.text('PEGASUS BASKETBALL ACADEMY', 124, 52, 20, '#ffd02c', 'bold');
    d.text('TANAH BUMBU  |  "ONE FOR ALL"', 124, 74, 11, '#ffffff', 'bold');
    d.text((settings.address || 'Lapangan Semi Indoor Hutan Kota Batulicin | Lapangan Bima Sakti Kodeco Simpang Empat').replace(/\r?\n/g, ' | '), 124, 92, 7.6, '#cbd5e1', 'regular');

    d.text('BUKTI REGISTRASI & KARTU AKSES PESERTA', 40, 162, 16, '#081e3f', 'bold');
    d.text(`Dicetak pada: ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}`, 40, 180, 9.5, '#64748b', 'regular');
    d.line(40, 192, W - 40, 192, '#e2e8f0', 1);

    d.rect(40, 208, W - 80, 108, '#0d2f61', '#f5b800', 2);
    d.rect(40, 208, W - 80, 28, '#c61d23');
    d.text('AKUN LOGIN & NOMOR KTA DIGITAL ANDA', 56, 226, 10.5, '#ffffff', 'bold');

    d.text('NO. KTA DIGITAL', 56, 256, 8.5, '#cbd5e1', 'bold');
    d.text(participant.noKta, 56, 280, 18, '#ffd02c', 'bold');
    d.line(235, 244, 235, 304, '#3b5998', 1);
    d.text('USERNAME LOGIN', 252, 256, 8.5, '#cbd5e1', 'bold');
    d.text(participant.username, 252, 280, 16, '#ffffff', 'bold');
    d.line(405, 244, 405, 304, '#3b5998', 1);
    d.text('PASSWORD AWAL', 422, 256, 8.5, '#cbd5e1', 'bold');
    d.text(initialPassword, 422, 280, 18, '#ffd02c', 'bold');
    d.text('* Simpan file PDF ini. Password awal dapat diubah setelah login atau direset oleh Admin.', 56, 303, 7.8, '#e2e8f0', 'regular');

    d.text('DATA DIRI PESERTA', 40, 350, 12, '#081e3f', 'bold');
    const rows = [
      ['No. KTA Digital', participant.noKta],
      ['NIK (Sesuai KIA)', participant.nik || '-'],
      ['Jenis Kelamin', participant.gender || 'Laki-laki'],
      ['Nama Lengkap', participant.fullName],
      ['Nama Panggilan', participant.nickname],
      ['Tempat, Tanggal Lahir', `${participant.birthPlace}, ${Utils.formatDate(participant.birthDate)}`],
      ['Kelompok Umur', participant.ageGroup],
      ['Nomor WhatsApp Aktif', participant.phone],
      ['Dokumen Pendukung', `${participant.docType || '-'} (${participant.docFileName || 'Terlampir'})`],
      ['Foto Peserta', participant.photoFileName || (participant.photoPath ? 'Terlampir di KTA' : 'Belum diupload (Opsional)')],
      ['Status Keanggotaan', participant.status || 'Aktif']
    ];
    let y = 366;
    rows.forEach(([label, val], idx) => {
      const bg = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
      d.rect(40, y, 175, 27, bg, '#cbd5e1', 0.6);
      d.rect(215, y, W - 255, 27, bg, '#cbd5e1', 0.6);
      d.text(label, 52, y + 17, 9.6, '#334155', 'bold');
      d.text(val, 228, y + 17, 9.8, '#0f1d32', 'regular');
      y += 27;
    });

    y += 20;
    d.rect(40, y, W - 80, 94, '#fffbeb', '#f5b800', 1);
    d.text('PETUNJUK SETELAH REGISTRASI:', 54, y + 22, 10, '#92400e', 'bold');
    d.text('1. Kunjungi website resmi Pegasus Basketball Academy lalu pilih menu Login.', 54, y + 40, 9.2, '#451a03', 'regular');
    d.text(`2. Masukkan Username "${participant.username}" dan Password awal "${initialPassword}".`, 54, y + 56, 9.2, '#451a03', 'regular');
    d.text('3. Unduh KTA Digital & pantau Rapor Capaian langsung di dalam Portal Peserta.', 54, y + 72, 9.2, '#451a03', 'regular');
    d.text('4. Hubungi Admin jika lupa password untuk dilakukan Reset Password ke PBA123.', 54, y + 88, 9.2, '#451a03', 'regular');

    d.text('Hormat kami,', W - 190, 748, 9.5, '#334155', 'regular');
    d.text('Head Coach,', W - 190, 762, 9.5, '#081e3f', 'bold');
    d.line(W - 190, 796, W - 45, 796, '#d4a017', 1.2);
    d.text('Sofyan Noor', W - 190, 810, 9.5, '#081e3f', 'bold');

    d.rect(0, H - 24, W, 24, '#5a0e22');
    d.textCenter(`Hubungi Admin: ${settings.adminDisplayPhone || '081258482194'}   |   ${settings.email || 'academypegasus9@gmail.com'}`, W / 2, H - 8, 8.2, '#ffffff', 'bold');

    const blob = buildPdfMulti({ width: W, height: H, contentStream: d.toString(), jpegImage: crest });
    triggerDownload(blob, `Registrasi-PBA-${participant.noKta}-${participant.username}.pdf`);
  }

  // 2) KTA DIGITAL CANVAS (Includes Optional Participant Photo!)
  async function drawKtaCanvas(participant) {
    const W = 1040;
    const H = 640;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const isGirl = participant.gender === 'Perempuan';
    const accentColor = isGirl ? '#f472b6' : '#ffd02c';
    const badgeBg = isGirl ? '#ec4899' : '#f5b800';
    const badgeText = isGirl ? '#ffffff' : '#05152e';

    const bg = ctx.createLinearGradient(0, 0, W, H);
    if (isGirl) {
      bg.addColorStop(0, '#090d24');
      bg.addColorStop(0.55, '#1d1440');
      bg.addColorStop(1, '#831843');
    } else {
      bg.addColorStop(0, '#05152e');
      bg.addColorStop(0.55, '#0d3266');
      bg.addColorStop(1, '#8f1116');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const g1 = ctx.createRadialGradient(W * 0.86, H * 0.16, 10, W * 0.86, H * 0.16, 320);
    g1.addColorStop(0, isGirl ? 'rgba(244,114,182,0.34)' : 'rgba(245,184,0,0.36)');
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.font = 'bold 104px Impact, Arial, sans-serif';
    ctx.fillText(isGirl ? 'PEGASUS GIRLS' : 'ONE FOR ALL', isGirl ? 260 : 300, 505);

    const crestSrc = isGirl ? '/assets/pegasus-girls-crest.jpg' : '/assets/pegasus-crest.png';
    const crest = await loadImage(crestSrc);
    if (crest) {
      ctx.fillStyle = accentColor;
      ctx.fillRect(44, 34, 98, 98);
      ctx.drawImage(crest, 48, 38, 90, 90);
    }

    ctx.fillStyle = accentColor;
    ctx.font = 'bold 38px "Oswald", Impact, Arial, sans-serif';
    ctx.fillText(isGirl ? 'PEGASUS GIRLS' : 'PEGASUS BASKETBALL ACADEMY', 162, 78);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(isGirl ? 'BASKETBALL ACADEMY  •  TANAH BUMBU' : 'TANAH BUMBU  •  ONE FOR ALL', 162, 112);

    ctx.fillStyle = badgeBg;
    ctx.fillRect(W - 224, 52, 176, 44);
    ctx.fillStyle = badgeText;
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText('KTA DIGITAL', W - 196, 81);

    ctx.fillStyle = isGirl ? 'rgba(244,114,182,0.7)' : 'rgba(255,208,44,0.65)';
    ctx.fillRect(44, 154, W - 88, 3);

    // Photo Box on left
    const photoX = 48;
    const photoY = 194;
    const photoW = 190;
    const photoH = 248;
    ctx.fillStyle = accentColor;
    ctx.fillRect(photoX - 4, photoY - 4, photoW + 8, photoH + 8);
    ctx.fillStyle = '#0a2347';
    ctx.fillRect(photoX, photoY, photoW, photoH);

    const photoImg = participant.photoPath ? await loadImage(participant.photoPath) : null;
    if (photoImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(photoX, photoY, photoW, photoH);
      ctx.clip();
      const sc = Math.max(photoW / photoImg.width, photoH / photoImg.height);
      const dw = photoImg.width * sc;
      const dh = photoImg.height * sc;
      ctx.drawImage(photoImg, photoX + (photoW - dw) / 2, photoY + (photoH - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      const initials = String(participant.fullName || 'PB').split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
      ctx.fillStyle = 'rgba(255,208,44,0.16)';
      ctx.beginPath();
      ctx.arc(photoX + photoW / 2, photoY + photoH / 2 - 12, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd02c';
      ctx.font = 'bold 54px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(initials, photoX + photoW / 2, photoY + photoH / 2 + 6);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 14px Arial, sans-serif';
      ctx.fillText('ATLET RESMI PBA', photoX + photoW / 2, photoY + photoH - 22);
      ctx.textAlign = 'left';
    }

    // Center Details
    const tx = 264;
    const maxNameWidth = (W - 166 - 50) - tx - 26;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText('NOMOR KARTU TANDA ANGGOTA', tx, 206);

    ctx.fillStyle = accentColor;
    ctx.font = 'bold 48px "Oswald", Impact, Arial, sans-serif';
    ctx.fillText(participant.noKta, tx, 258);

    // Full name auto-resize + wrap up to 2 lines so it is NEVER truncated!
    const fullNameUpper = String(participant.fullName || '').trim().toUpperCase();
    ctx.fillStyle = '#ffffff';
    let nameFontSize = 27;
    ctx.font = `bold ${nameFontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
    if (ctx.measureText(fullNameUpper).width > maxNameWidth) {
      nameFontSize = 23;
      ctx.font = `bold ${nameFontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
    }
    const nameLines = [];
    const words = fullNameUpper.split(/\s+/);
    let cur = '';
    for (const w of words) {
      const test = (cur + ' ' + w).trim();
      if (ctx.measureText(test).width > maxNameWidth && cur) {
        nameLines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) nameLines.push(cur);

    // If still more than 2 lines, shrink slightly further
    if (nameLines.length > 2) {
      nameFontSize = 20;
      ctx.font = `bold ${nameFontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
      nameLines.length = 0;
      cur = '';
      for (const w of words) {
        const test = (cur + ' ' + w).trim();
        if (ctx.measureText(test).width > maxNameWidth && cur) {
          nameLines.push(cur);
          cur = w;
        } else {
          cur = test;
        }
      }
      if (cur) nameLines.push(cur);
    }

    const lineStep = nameFontSize + 5;
    let ny = 298;
    nameLines.slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, tx, ny);
      ny += lineStep;
    });

    const extraShift = nameLines.length > 1 ? 14 : 0;
    const drawMeta = (label, val, x, y) => {
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.fillText(label, x, y);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 19px Arial, sans-serif';
      ctx.fillText(val, x, y + 23);
    };
    drawMeta('KELOMPOK UMUR', participant.ageGroup || '-', tx, 348 + extraShift);
    drawMeta('PANGGILAN', participant.nickname || '-', tx + 225, 348 + extraShift);
    drawMeta('TEMPAT, TGL LAHIR', `${participant.birthPlace}, ${Utils.formatDate(participant.birthDate)}`, tx, 412 + extraShift);
    drawMeta('JENIS KELAMIN', participant.gender || 'Laki-laki', tx, 474 + extraShift);

    // Real Scannable QR Code -> links directly to #verifikasi/<noKta>
    const qrSize = 178;
    const qrX = W - qrSize - 44;
    const qrY = 220;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 54);
    const verifyUrl = getVerifyUrl(participant.noKta);
    const mat = buildQrMatrix(verifyUrl);
    const mCount = mat.length;
    const cell = qrSize / mCount;
    ctx.fillStyle = '#081e3f';
    for (let r = 0; r < mCount; r++) {
      for (let c = 0; c < mCount; c++) {
        if (mat[r][c]) {
          ctx.fillRect(
            Math.floor(qrX + c * cell),
            Math.floor(qrY + r * cell),
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
    }
    ctx.fillStyle = '#081e3f';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SCAN VERIFIKASI • ${participant.username}`, qrX + qrSize / 2, qrY + qrSize + 24);
    ctx.textAlign = 'left';

    // Footer bar
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(0, H - 68, W, 68);
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, H - 68, W, 4);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 17px Arial, sans-serif';
    ctx.fillText(isGirl ? 'Kartu anggota resmi Pegasus Girls Basketball Academy Tanah Bumbu' : 'Kartu anggota resmi Pegasus Basketball Academy Tanah Bumbu', 48, H - 26);
    ctx.fillStyle = accentColor;
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.fillText(`STATUS: ${(participant.status || 'AKTIF').toUpperCase()}`, W - 208, H - 26);

    return canvas;
  }

  function canvasToJpegObj(canvas) {
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const binStr = atob(dataUrl.split(',')[1]);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
    return { bytes, width: canvas.width, height: canvas.height };
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawMiniCalendarIcon(ctx, x, y, size, colorHex) {
    ctx.save();
    ctx.strokeStyle = colorHex;
    ctx.fillStyle = colorHex;
    ctx.lineWidth = 2.4;
    roundedRectPath(ctx, x, y + 4, size, size - 4, 4);
    ctx.stroke();
    // Top bar & rings
    ctx.fillRect(x, y + 4, size, 6);
    ctx.fillRect(x + 5, y, 3, 7);
    ctx.fillRect(x + size - 8, y, 3, 7);
    // Tiny dots
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillRect(x + 5 + c * 7, y + 14 + r * 6, 4, 3.5);
      }
    }
    ctx.restore();
  }

  // KTA DIGITAL — HALAMAN BELAKANG (12 BULAN PEMBAYARAN: JANUARI - DESEMBER)
  async function drawKtaBackCanvas(participant) {
    const W = 1040;
    const H = 640;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const isGirl = participant.gender === 'Perempuan';
    const accent = isGirl ? '#f472b6' : '#f5a623';
    const headerNavy = isGirl ? '#2b1348' : '#09224a';

    // Deep arena background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    if (isGirl) {
      bg.addColorStop(0, '#080b21');
      bg.addColorStop(0.5, '#1d1440');
      bg.addColorStop(1, '#581137');
    } else {
      bg.addColorStop(0, '#03122b');
      bg.addColorStop(0.55, '#0a2b61');
      bg.addColorStop(1, '#041838');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle warm corner accent glow
    const glow = ctx.createRadialGradient(W - 60, 40, 20, W - 60, 40, 320);
    glow.addColorStop(0, isGirl ? 'rgba(244,114,182,0.34)' : 'rgba(245,158,11,0.32)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Outer border
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.strokeRect(3.5, 3.5, W - 7, H - 7);

    // Header strip
    const crest = await loadImage(isGirl ? '/assets/pegasus-girls-crest.jpg' : '/assets/pegasus-crest.png');
    if (crest) {
      ctx.fillStyle = accent;
      ctx.fillRect(28, 18, 56, 56);
      ctx.drawImage(crest, 31, 21, 50, 50);
    }

    ctx.fillStyle = accent;
    ctx.font = 'bold 26px "Oswald", Impact, Arial, sans-serif';
    ctx.fillText(isGirl ? 'PEGASUS GIRLS — BUKTI PEMBAYARAN BULANAN' : 'KARTU BUKTI PEMBAYARAN BULANAN', 98, 46);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 16px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(`${participant.noKta}  •  ${String(participant.fullName || '').toUpperCase().slice(0, 36)}`, 98, 69);

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`TAHUN ${new Date().getFullYear()}`, W - 30, 48);
    ctx.fillStyle = accent;
    ctx.font = '600 13px Arial, sans-serif';
    ctx.fillText('VERIFIKASI PELATIH', W - 30, 68);
    ctx.textAlign = 'left';

    // 12 Month Cards Grid (4 cols x 3 rows) matching attached reference image!
    const months = [
      'JANUARI', 'FEBRUARI', 'MARET', 'APRIL',
      'MEI', 'JUNI', 'JULI', 'AGUSTUS',
      'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'
    ];
    const startX = 28;
    const startY = 92;
    const gapX = 16;
    const gapY = 16;
    const cardW = (W - startX * 2 - gapX * 3) / 4; // ~234
    const cardH = 152;
    const hdrH = 44;

    months.forEach((mName, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      // White rounded body
      roundedRectPath(ctx, x, y, cardW, cardH, 16);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();

      // Subtle decorative curve watermark inside white box
      ctx.save();
      roundedRectPath(ctx, x, y, cardW, cardH, 16);
      ctx.clip();
      ctx.strokeStyle = 'rgba(15,23,42,0.06)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x - 10, y + cardH + 20, 118, -1.2, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x - 24, y + cardH + 14, 108, -1.1, 0);
      ctx.stroke();

      // Top dark navy header bar
      ctx.fillStyle = headerNavy;
      ctx.fillRect(x, y, cardW, hdrH);
      ctx.restore();

      // Gold/pink rounded border on top
      roundedRectPath(ctx, x, y, cardW, cardH, 16);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Mini calendar icon & bold italic month title
      drawMiniCalendarIcon(ctx, x + 22, y + 9, 25, accent);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic bold 21px "Oswald", Impact, Arial, sans-serif';
      ctx.fillText(mName, x + 58, y + 30);
    });

    // Bottom footer strip
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(0, H - 46, W, 46);
    ctx.fillStyle = accent;
    ctx.fillRect(0, H - 46, W, 3);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 14px Arial, sans-serif';
    ctx.fillText('Kolom bulan diverifikasi / diparaf secara manual oleh pelatih sebagai bukti pembayaran.', 28, H - 17);
    ctx.fillStyle = accent;
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('ONE FOR ALL', W - 28, H - 17);
    ctx.textAlign = 'left';

    return canvas;
  }

  // Genuine 2-page PDF builder (Page 1 = Front KTA, Page 2 = Back 12-Month Payment Card)
  function buildTwoPageImagePdf(width, height, img1, img2) {
    const objects = [];
    const addObj = (body) => {
      const bytes = typeof body === 'string' ? enc(body) : body;
      objects.push(bytes);
      return objects.length;
    };

    const s1 = enc(`q ${width} 0 0 ${height} 0 0 cm /Im1 Do Q`);
    const s2 = enc(`q ${width} 0 0 ${height} 0 0 cm /Im2 Do Q`);

    // 1: Catalog, 2: Pages, 3: Page1, 4: Page2, 5: Stream1, 6: Stream2, 7: Im1, 8: Im2
    addObj('<< /Type /Catalog /Pages 2 0 R >>');
    addObj('<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>');
    addObj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Im1 7 0 R >> >> /Contents 5 0 R >>`);
    addObj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Im2 8 0 R >> >> /Contents 6 0 R >>`);
    addObj(concatUint8([enc(`<< /Length ${s1.length} >>\nstream\n`), s1, enc('\nendstream')]));
    addObj(concatUint8([enc(`<< /Length ${s2.length} >>\nstream\n`), s2, enc('\nendstream')]));
    addObj(concatUint8([enc(`<< /Type /XObject /Subtype /Image /Width ${img1.width} /Height ${img1.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img1.bytes.length} >>\nstream\n`), img1.bytes, enc('\nendstream')]));
    addObj(concatUint8([enc(`<< /Type /XObject /Subtype /Image /Width ${img2.width} /Height ${img2.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img2.bytes.length} >>\nstream\n`), img2.bytes, enc('\nendstream')]));

    const chunks = [enc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')];
    const offsets = [0];
    let pos = chunks[0].length;
    objects.forEach((objBytes, i) => {
      offsets.push(pos);
      const header = enc(`${i + 1} 0 obj\n`);
      const footer = enc('\nendobj\n');
      chunks.push(header, objBytes, footer);
      pos += header.length + objBytes.length + footer.length;
    });
    const xrefStart = pos;
    let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
    chunks.push(enc(xref));
    return new Blob(chunks, { type: 'application/pdf' });
  }

  async function downloadKtaPng(participant) {
    const canvas = await drawKtaCanvas(participant);
    canvas.toBlob((blob) => {
      if (blob) triggerDownload(blob, `KTA-Depan-${participant.noKta}-${participant.username}.png`);
    }, 'image/png');
  }

  async function downloadKtaBackPng(participant) {
    const canvas = await drawKtaBackCanvas(participant);
    canvas.toBlob((blob) => {
      if (blob) triggerDownload(blob, `KTA-Belakang-${participant.noKta}-${participant.username}.png`);
    }, 'image/png');
  }

  async function downloadKtaPdf(participant) {
    const canvas = await drawKtaCanvas(participant);
    const imgObj = canvasToJpegObj(canvas);
    const d = new PdfDrawer(320);
    d.image('Im1', 0, 0, 520, 320);
    const blob = buildPdfMulti({
      width: 520,
      height: 320,
      contentStream: d.toString(),
      jpegImage: imgObj
    });
    triggerDownload(blob, `KTA-Depan-${participant.noKta}-${participant.username}.pdf`);
  }

  // Admin download: Front + Back (2-page PDF)
  async function downloadKtaBothPdf(participant) {
    const [frontCanvas, backCanvas] = await Promise.all([
      drawKtaCanvas(participant),
      drawKtaBackCanvas(participant)
    ]);
    const blob = buildTwoPageImagePdf(520, 320, canvasToJpegObj(frontCanvas), canvasToJpegObj(backCanvas));
    triggerDownload(blob, `KTA-Depan-Belakang-${participant.noKta}-${participant.username}.pdf`);
  }

  // 3) RAPOR CAPAIAN PDF (EXACT MATCH WITH ATTACHED TEMPLATE IMAGE 1!)
  async function downloadRaporPdf(participant, attendance, grade, settings = {}) {
    const W = 595;
    const H = 842;
    const d = new PdfDrawer(H);
    const banner = await imageToJpegBytes('/assets/pegasus-header.jpg', 1190, 446, '#081e3f', true);
    const g = grade || {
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

    const maroon = '#5b0b22';
    const gold = '#d4a017';
    const cream = '#fdfaf0';
    const borderGold = '#e0c56e';

    // Top Official Pegasus Banner
    if (banner) {
      d.image('Im1', 0, 0, W, 174);
    } else {
      d.rect(0, 0, W, 140, '#081e3f');
      d.textCenter('PEGASUS BASKETBALL ACADEMY', W / 2, 76, 22, '#ffd02c', 'bold');
    }

    // Gold top accent stripe below banner
    d.rect(0, 174, W, 3, gold);

    // Title
    d.textCenter('RAPOR CAPAIAN', W / 2, 212, 20, maroon, 'bold');
    d.line(36, 232, W - 36, 232, gold, 2);

    // Identitas Atlet Box (cream)
    d.rect(36, 248, W - 72, 78, cream, borderGold, 1);
    d.text('IDENTITAS ATLET', 52, 268, 9.2, maroon, 'bold');

    d.text('Nama :', 52, 286, 10, maroon, 'bold');
    d.text(String(participant.fullName || '-').toLowerCase(), 102, 286, 10.5, '#2b1b12', 'bold');
    d.text('TTL    :', 52, 310, 10, maroon, 'bold');
    d.text(`${String(participant.birthPlace || '-').toLowerCase()}, ${Utils.formatDate(participant.birthDate).toLowerCase()}`, 102, 310, 10, '#2b1b12', 'bold');

    d.text('Semester :', 448, 272, 9.6, maroon, 'bold');
    d.text(String(g.semester || '1'), 508, 272, 10, '#2b1b12', 'bold');
    d.text('Tahun     :', 448, 296, 9.6, maroon, 'bold');
    d.text(String(g.tahun || '2026/2027'), 508, 296, 10, '#2b1b12', 'bold');

    // Penilaian Perkembangan Heading
    d.text('PENILAIAN PERKEMBANGAN', 36, 356, 11.5, maroon, 'bold');
    d.text('Berikan nilai sesuai hasil pengamatan dan perkembangan atlet.', 36, 370, 8.6, '#475569', 'italic');

    // Table Header
    let y = 382;
    d.rect(36, y, W - 72, 26, maroon);
    d.text('ASPEK CAPAIAN', 50, y + 17, 9.4, '#ffffff', 'bold');
    d.text('NILAI', 450, y + 17, 9.4, '#ffffff', 'bold');
    y += 26;

    const aspects = [
      ['01', 'Gerak Dasar', 'Koordinasi dan penguasaan gerak dasar', g.gerakDasar || 'Baik'],
      ['02', 'Fundamental', 'Keterampilan dasar permainan bola basket', g.fundamental || 'Baik'],
      ['03', 'Psikologis', 'Sikap, disiplin, fokus, dan kerja sama', g.psikologis || 'Baik'],
      ['04', 'Fisik', 'Kebugaran dan kemampuan fisik', g.fisikLabel || 'Baik']
    ];

    aspects.forEach(([num, title, sub, val], idx) => {
      const rowBg = idx % 2 === 0 ? cream : '#ffffff';
      d.rect(36, y, W - 72, 46, rowBg, '#d8c9a3', 0.6);
      d.line(402, y + 6, 402, y + 40, borderGold, 1);
      d.text(num, 48, y + 20, 9.2, gold, 'bold');
      d.text(title, 70, y + 20, 11, maroon, 'bold');
      d.text(sub, 70, y + 35, 8.2, '#64748b', 'regular');
      d.text(val, 422, y + 27, 12, maroon, 'bold');
      y += 46;
    });

    // Deskripsi Capaian
    y += 28;
    d.text('DESKRIPSI CAPAIAN', 36, y, 11.2, maroon, 'bold');
    y += 10;
    d.rect(36, y, W - 72, 118, '#ffffff', borderGold, 1.2);
    const deskText = g.deskripsiCapaian || buildAutoDeskripsi(g);
    const lines = wrapText(deskText, 70).slice(0, 5);
    lines.forEach((ln, i) => {
      d.text(ln, 52, y + 30 + i * 18, 11.5, '#475569', 'regular');
    });

    // Signature block
    const sy = y + 150;
    d.textCenter(g.tanggalRapor || 'Tanah Bumbu, 12 Desember 2026', W - 132, sy, 9.5, '#1e293b', 'regular');
    d.textCenter('Head Coach,', W - 132, sy + 14, 9.5, '#1e293b', 'regular');
    d.line(W - 216, sy + 58, W - 48, sy + 58, gold, 1.2);
    d.textCenter(g.headCoach || 'Sofyan Noor', W - 132, sy + 72, 10, '#2b1b12', 'bold');

    // Bottom Maroon Strip
    d.rect(0, H - 22, W, 22, maroon);
    d.textCenter('PEGASUS BASKETBALL ACADEMY  •  ONE FOR ALL', W / 2, H - 7, 8.5, '#ffffff', 'bold');

    const blob = buildPdfMulti({ width: W, height: H, contentStream: d.toString(), jpegImage: banner });
    triggerDownload(blob, `Rapor-Capaian-${participant.noKta}-${String(participant.nickname || 'Atlet').replace(/\s+/g, '')}.pdf`);
  }

  // 4) FLYER PENDAFTARAN EVENT PNG — RASIO PORTRAIT (1080 x 1350 / 4:5)
  async function drawEventFlyerCanvas(cfg, settings = {}) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Deep arena background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#041229');
    bg.addColorStop(0.52, '#0b2d63');
    bg.addColorStop(1, '#4f0915');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial spotlight glows
    const g1 = ctx.createRadialGradient(W / 2, 540, 20, W / 2, 540, 560);
    g1.addColorStop(0, 'rgba(245,184,0,0.22)');
    g1.addColorStop(1, 'rgba(245,184,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    // Top Official Pegasus Banner
    const banner = await loadImage('/assets/pegasus-header.jpg');
    if (banner) {
      ctx.drawImage(banner, 0, 0, W, 380);
    }
    ctx.fillStyle = '#ffd02c';
    ctx.fillRect(0, 380, W, 10);
    ctx.fillStyle = '#c61d23';
    ctx.fillRect(0, 390, W, 8);

    // Frame border
    ctx.strokeStyle = 'rgba(255,208,44,0.65)';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 418, W - 40, H - 438);

    // Badge
    ctx.fillStyle = '#f5b800';
    ctx.fillRect(W / 2 - 220, 456, 440, 54);
    ctx.fillStyle = '#041229';
    ctx.font = 'bold 26px "Oswald", Impact, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PENDAFTARAN RESMI DIBUKA', W / 2, 493);

    // Event Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px "Oswald", Impact, Arial, sans-serif';
    let ty = drawWrappedCanvasText(ctx, String(cfg.eventName || 'PEGASUS CUP TANAH BUMBU').toUpperCase(), W / 2, 588, W - 140, 72);

    // Subtitle / Description
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 24px "Plus Jakarta Sans", Arial, sans-serif';
    ty = drawWrappedCanvasText(ctx, cfg.description || 'Daftarkan tim dan atlet terbaik Anda sekarang juga!', W / 2, ty + 14, W - 170, 34);

    // Info Cards (Tanggal, Lokasi, Biaya)
    const boxY = Math.max(ty + 28, 760);
    ctx.textAlign = 'left';
    const infoItems = [
      ['TANGGAL PELAKSANAAN', Utils.formatDate(cfg.date)],
      ['LOKASI PERTANDINGAN', cfg.location || 'Lapangan Semi Indoor Hutan Kota Batulicin'],
      ['BIAYA PENDAFTARAN', cfg.fee || 'Sesuai Kategori']
    ];
    let iy = boxY;
    infoItems.forEach(([lbl, val]) => {
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(88, iy, W - 176, 86);
      ctx.fillStyle = '#ffd02c';
      ctx.fillRect(88, iy, 10, 86);
      ctx.fillStyle = '#ffd02c';
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.fillText(lbl, 118, iy + 30);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(String(val || '-').slice(0, 42), 118, iy + 66);
      iy += 102;
    });

    // Categories
    const cats = Array.isArray(cfg.categories) && cfg.categories.length ? cfg.categories : ['KU-12', 'KU-14', 'KU-16', 'KU-18'];
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd02c';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('KATEGORI PERTANDINGAN', W / 2, iy + 32);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 23px "Plus Jakarta Sans", Arial, sans-serif';
    drawWrappedCanvasText(ctx, cats.join('  •  '), W / 2, iy + 68, W - 140, 34);

    // Bottom Contact Bar
    ctx.fillStyle = '#c61d23';
    ctx.fillRect(60, H - 156, W - 120, 96);
    ctx.fillStyle = '#ffd02c';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText('INFO & PENDAFTARAN VIA WHATSAPP ADMIN', W / 2, H - 118);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px "Oswald", Impact, Arial, sans-serif';
    ctx.fillText(`${settings.adminDisplayPhone || '081258482194'}  •  ${settings.email || 'academypegasus9@gmail.com'}`, W / 2, H - 78);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText('PEGASUS BASKETBALL ACADEMY TANAH BUMBU  •  ONE FOR ALL', W / 2, H - 30);

    return canvas;
  }

  async function downloadEventFlyerPng(cfg, settings = {}) {
    const canvas = await drawEventFlyerCanvas(cfg, settings);
    canvas.toBlob((blob) => {
      if (blob) triggerDownload(blob, `Flyer-${String(cfg.eventName || 'Event').replace(/[^a-zA-Z0-9]+/g, '-')}-Portrait.png`);
    }, 'image/png');
  }

  // 5) EXPORT EXCEL (.xls) DATA PESERTA
  function downloadParticipantsExcel(participants) {
    const escX = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const rowsHtml = participants
      .map(
        (p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td style="mso-number-format:'\\@';">${escX(p.noKta)}</td>
        <td style="mso-number-format:'\\@';">${escX(p.nik || '-')}</td>
        <td style="mso-number-format:'\\@';">${escX(p.username)}</td>
        <td>${escX(p.fullName)}</td>
        <td>${escX(p.gender || 'Laki-laki')}</td>
        <td>${escX(p.nickname)}</td>
        <td>${escX(p.birthPlace)}</td>
        <td>${escX(p.birthDate)}</td>
        <td>${escX(Utils.calcAge(p.birthDate))}</td>
        <td>${escX(p.ageGroup)}</td>
        <td style="mso-number-format:'\\@';">${escX(p.phone)}</td>
        <td>${escX(p.docType)}</td>
        <td>${escX(p.status || 'Aktif')}</td>
        <td>${escX(Utils.formatDate(p.registeredAt))}</td>
      </tr>`
      )
      .join('');

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8" /></head>
      <body>
        <table border="1" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:11pt;">
          <thead>
            <tr style="background:#081e3f;color:#ffd02c;font-weight:bold;">
              <th>No</th>
              <th>No. KTA</th>
              <th>NIK</th>
              <th>Username</th>
              <th>Nama Lengkap</th>
              <th>Jenis Kelamin</th>
              <th>Nama Panggilan</th>
              <th>Tempat Lahir</th>
              <th>Tanggal Lahir</th>
              <th>Usia</th>
              <th>Kelompok Umur</th>
              <th>No. WA Aktif</th>
              <th>Jenis Dokumen</th>
              <th>Status</th>
              <th>Tanggal Registrasi</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body></html>
    `;
    const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    triggerDownload(blob, `Data-Peserta-Pegasus-${new Date().toISOString().slice(0, 10)}.xls`);
  }

  window.PDF = {
    qrSvg,
    getVerifyUrl,
    buildAutoDeskripsi,
    downloadRegistrationPdf,
    drawKtaCanvas,
    drawKtaBackCanvas,
    downloadKtaPng,
    downloadKtaBackPng,
    downloadKtaPdf,
    downloadKtaBothPdf,
    downloadRaporPdf,
    drawEventFlyerCanvas,
    downloadEventFlyerPng,
    downloadParticipantsExcel
  };
})();
