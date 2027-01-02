/**
 * Vercel Serverless API Router — Pegasus Basketball Academy (Zero Dependencies)
 * Connects securely to Supabase REST, RPC (bcrypt), and Storage using env vars.
 */
const crypto = require('crypto');

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY || '';
const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(`pba-session:${SUPABASE_KEY}`).digest('hex');

const USER_AGENT = 'PegasusVercelBackend/1.0';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari

// ==================== STATELESS HMAC SESSION TOKENS ====================
function signToken(payloadObj) {
  const data = Object.assign({}, payloadObj, { exp: Date.now() + TOKEN_TTL_MS });
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function getAuthPayload(req, role) {
  const tok = req.headers['x-auth-token'] || req.headers['X-Auth-Token'] || '';
  const payload = verifyToken(tok);
  if (!payload || payload.role !== role) return null;
  return payload;
}

// ==================== SUPABASE REST & STORAGE HELPERS ====================
async function sbFetch(relPath, options = {}) {
  const headers = Object.assign(
    {
      apikey: SUPABASE_KEY,
      'User-Agent': USER_AGENT
    },
    options.headers || {}
  );
  if (options.body && typeof options.body !== 'string' && !Buffer.isBuffer(options.body)) {
    headers['Content-Type'] = 'application/json; charset=utf-8';
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${relPath}`, Object.assign({}, options, { headers }));
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase ${options.method || 'GET'} ${relPath} (${res.status}): ${text}`);
  }
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

const sbList = async (relPath) => {
  const data = await sbFetch(relPath);
  return Array.isArray(data) ? data : data ? [data] : [];
};
const sbFirst = async (relPath) => (await sbList(relPath))[0] || null;

const sbHashPassword = async (plain) => String(await sbFetch('rpc/hash_password', { method: 'POST', body: { plain_text: plain } }));
const sbVerifyPassword = async (plain, hash) => {
  if (!hash) return false;
  return Boolean(await sbFetch('rpc/verify_password', { method: 'POST', body: { plain_text: plain, stored_hash: hash } }));
};

function parseDataUrl(dataUrl, originalName = '') {
  const commaIdx = String(dataUrl || '').indexOf(',');
  if (commaIdx < 0) return null;
  const meta = dataUrl.slice(0, commaIdx);
  const b64 = dataUrl.slice(commaIdx + 1);
  const buffer = Buffer.from(b64, 'base64');

  // Guard against Apple HEIC/HEIF disguised as jpg (cannot render in Chrome/Edge/Canvas)
  const headAscii = buffer.subarray(4, 12).toString('ascii');
  if (/^ftyp(heic|heix|hevc|hevx|mif1|msf1)/i.test(headAscii) || /image\/hei[cf]/i.test(meta) || /\.(heic|heif)$/i.test(originalName || '')) {
    throw new Error('Format foto HEIC (iPhone) tidak didukung browser. Silakan upload foto dalam format JPG, PNG, atau WEBP.');
  }

  let ext = (originalName.match(/\.[a-zA-Z0-9]+$/) || [''])[0].toLowerCase();
  if (!/^\.(png|jpe?g|webp|gif|pdf)$/.test(ext)) {
    if (meta.includes('image/png')) ext = '.png';
    else if (meta.includes('image/webp')) ext = '.webp';
    else if (meta.includes('image/gif')) ext = '.gif';
    else if (meta.includes('application/pdf')) ext = '.pdf';
    else ext = '.jpg';
  }
  const mimeMap = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.pdf': 'application/pdf'
  };
  const safeName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  return { buffer, safeName, contentType: mimeMap[ext] || 'application/octet-stream' };
}

async function sbUploadFile(bucket, dataUrl, originalName, isPublic) {
  const parsed = parseDataUrl(dataUrl, originalName);
  if (!parsed) return '';
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${bucket}/${parsed.safeName}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      'User-Agent': USER_AGENT,
      'Content-Type': parsed.contentType,
      'x-upsert': 'true'
    },
    body: parsed.buffer
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Upload storage gagal (${bucket}): ${errText}`);
  }
  if (isPublic) {
    return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${parsed.safeName}`;
  }
  return `storage:${bucket}/${parsed.safeName}`;
}

async function resolvePrivateDocUrl(docPath) {
  if (!docPath) return '';
  if (docPath.startsWith('http://') || docPath.startsWith('https://')) return docPath;
  if (!docPath.startsWith('storage:')) return docPath;
  const ref = docPath.slice('storage:'.length);
  const slashIdx = ref.indexOf('/');
  if (slashIdx < 0) return '';
  const bucket = ref.slice(0, slashIdx);
  const objectName = ref.slice(slashIdx + 1);
  try {
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/${bucket}/${objectName}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        'User-Agent': USER_AGENT,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ expiresIn: 3600 })
    });
    if (!res.ok) return '';
    const data = await res.json();
    return data.signedURL ? `${SUPABASE_URL}/storage/v1${data.signedURL}` : '';
  } catch {
    return '';
  }
}

// ==================== MAPPERS & UTILITIES ====================
const mapSettings = (row, albumsRows = []) => ({
  clubName: row?.club_name || 'Pegasus Basketball Academy',
  region: row?.region || 'Tanah Bumbu',
  tagline: row?.tagline || 'One For All',
  adminPhone: row?.admin_phone || '6281258482194',
  adminDisplayPhone: row?.admin_display_phone || '081258482194',
  email: row?.email || 'academypegasus9@gmail.com',
  address: row?.address || '',
  officeHours: row?.office_hours || '',
  googleDriveFolderUrl: row?.google_drive_folder_url || '',
  googleDriveFolderId: row?.google_drive_folder_id || '',
  eventRegVisible: row ? Boolean(row.event_reg_visible) : true,
  socialVisible: row && row.social_visible !== undefined ? Boolean(row.social_visible) : true,
  social: {
    instagram: row?.social_instagram || '',
    facebook: row?.social_facebook || '',
    youtube: row?.social_youtube || '',
    tiktok: row?.social_tiktok || '',
    whatsapp: row?.social_whatsapp || ''
  },
  driveAlbums: albumsRows.map((a) => ({
    id: a.id,
    title: a.title,
    date: a.album_date,
    category: a.category,
    count: a.item_count,
    url: a.drive_url,
    cover: a.cover_url
  }))
});

const mapProgram = (r) => ({
  id: r.id,
  code: r.code,
  name: r.name,
  ageRange: r.age_range,
  days: r.days,
  time: r.time,
  location: r.location,
  coach: r.coach,
  focus: r.focus,
  quota: r.quota,
  level: r.level,
  color: r.color
});

const mapEvent = (r) => ({
  id: r.id,
  title: r.title,
  category: r.category,
  date: r.event_date,
  location: r.location,
  resultBadge: r.result_badge,
  description: r.description,
  imageUrl: r.image_url,
  showOnHome: Boolean(r.show_on_home),
  featuredSlide: Boolean(r.featured_slide),
  createdAt: r.created_at
});

const mapParticipant = (r, signedDocUrl = null) => ({
  id: r.id,
  noKta: r.no_kta,
  nik: r.nik || '',
  gender: r.gender || 'Laki-laki',
  username: r.username,
  fullName: r.full_name,
  nickname: r.nickname,
  birthPlace: r.birth_place,
  birthDate: r.birth_date,
  ageGroup: r.age_group,
  phone: r.phone,
  docType: r.doc_type,
  docFileName: r.doc_file_name,
  docPath: signedDocUrl !== null ? signedDocUrl : r.doc_path || '',
  photoFileName: r.photo_file_name || '',
  photoPath: r.photo_path || '',
  registeredAt: r.registered_at,
  status: r.status
});

const mapGrade = (r) => ({
  id: r.id,
  participantId: r.participant_id,
  semester: r.semester,
  tahun: r.tahun || '2026/2027',
  gerakDasar: r.gerak_dasar || 'Baik',
  fundamental: r.fundamental || 'Baik',
  psikologis: r.psikologis || 'Baik',
  fisikLabel: r.fisik_label || 'Baik',
  deskripsiCapaian: r.deskripsi_capaian || r.catatan_pelatih || '',
  tanggalRapor: r.tanggal_rapor || 'Tanah Bumbu, 12 Desember 2026',
  headCoach: r.head_coach || 'Sofyan Noor',
  updatedAt: r.updated_at,
  dribbling: Number(r.dribbling) || 0,
  passing: Number(r.passing) || 0,
  shooting: Number(r.shooting) || 0,
  defense: Number(r.defense) || 0,
  fisik: Number(r.fisik) || 0,
  disiplin: Number(r.disiplin) || 0,
  catatanPelatih: r.catatan_pelatih || ''
});

const mapEventRegConfig = (r) =>
  r
    ? {
        eventName: r.event_name,
        date: r.event_date,
        location: r.location,
        fee: r.fee,
        description: r.description,
        categories: Array.isArray(r.categories) ? r.categories : []
      }
    : null;

const mapEventReg = (r, signedDocUrl = null) => ({
  id: r.id,
  code: r.code,
  eventName: r.event_name,
  teamOrName: r.team_or_name,
  category: r.category,
  schoolOrClub: r.school_or_club,
  contactPerson: r.contact_person,
  phone: r.phone,
  playerCount: Number(r.player_count) || 1,
  notes: r.notes,
  docFileName: r.doc_file_name,
  docPath: signedDocUrl !== null ? signedDocUrl : r.doc_path || '',
  registeredAt: r.registered_at
});

function calcAgeGroup(birthDateStr) {
  const bd = new Date(`${birthDateStr}T00:00:00`);
  if (Number.isNaN(bd.getTime())) return 'U-14';
  const today = new Date();
  let age = today.getFullYear() - bd.getFullYear();
  if (today.getMonth() < bd.getMonth() || (today.getMonth() === bd.getMonth() && today.getDate() < bd.getDate())) age--;
  if (age <= 10) return 'U-8 / U-10';
  if (age <= 12) return 'U-12';
  if (age <= 14) return 'U-14';
  if (age <= 16) return 'U-16';
  return 'U-18';
}

function extractDriveFolderId(url) {
  if (!url) return '';
  const m1 = url.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (m1) return m1[1];
  const m2 = url.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (m2) return m2[1];
  if (/^[a-zA-Z0-9_-]{18,}$/.test(url)) return url;
  return '';
}

async function generateUniqueKta() {
  const rows = await sbList('participants?select=no_kta');
  const set = new Set(rows.map((r) => r.no_kta));
  for (let i = 0; i < 50; i++) {
    const code = `PBA${Math.floor(100000 + Math.random() * 900000)}`;
    if (!set.has(code)) return code;
  }
  return `PBA${Date.now().toString().slice(-6)}`;
}

async function generateUniqueUsername(nickname) {
  const clean = String(nickname || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'atlet';
  const rows = await sbList('participants?select=username');
  const set = new Set(rows.map((r) => String(r.username).toLowerCase()));
  for (let i = 0; i < 50; i++) {
    const candidate = `${clean}${Math.floor(1000 + Math.random() * 9000)}`;
    if (!set.has(candidate)) return candidate;
  }
  return `${clean}${Date.now().toString().slice(-4)}`;
}

async function getMappedAttendanceList() {
  const [sessions, records] = await Promise.all([
    sbList('attendance_sessions?select=*&order=session_date.desc'),
    sbList('attendance_records?select=*')
  ]);
  return sessions.map((s) => {
    const recObj = {};
    for (const r of records) {
      if (r.session_id === s.id) recObj[r.participant_id] = r.status;
    }
    return {
      id: s.id,
      date: s.session_date,
      ageGroup: s.age_group,
      sessionName: s.session_name,
      records: recObj
    };
  });
}

async function getParticipantAttendanceSummary(participantId) {
  const [sessions, records] = await Promise.all([
    sbList('attendance_sessions?select=*&order=session_date.desc'),
    sbList(`attendance_records?participant_id=eq.${encodeURIComponent(participantId)}&select=*`)
  ]);
  const sMap = new Map(sessions.map((s) => [s.id, s]));
  let hadir = 0, izin = 0, sakit = 0, alpha = 0;
  const history = [];
  for (const r of records) {
    const s = sMap.get(r.session_id);
    if (!s) continue;
    if (r.status === 'Hadir') hadir++;
    else if (r.status === 'Izin') izin++;
    else if (r.status === 'Sakit') sakit++;
    else if (r.status === 'Alpha') alpha++;
    history.push({ id: s.id, date: s.session_date, ageGroup: s.age_group, sessionName: s.session_name, status: r.status });
  }
  history.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const total = hadir + izin + sakit + alpha;
  const percent = total > 0 ? Math.round((hadir / total) * 100) : 0;
  return { total, hadir, izin, sakit, alpha, percent, history };
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return req.body ? JSON.parse(req.body) : {};
  const chunks = [];
  for await (const ch of req) chunks.push(ch);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Auth-Token');
  res.end(JSON.stringify(data));
}

// ==================== MAIN HANDLER ====================
module.exports = async (req, res) => {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Auth-Token');
    return res.end();
  }

  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return sendJson(res, 500, { error: 'SUPABASE_URL atau SUPABASE_SECRET_KEY belum dikonfigurasi di Environment Variables Vercel.' });
  }

  const parsedUrl = new URL(req.url, 'http://localhost');
  const slugFromQuery = parsedUrl.searchParams.get('__p');
  const route = slugFromQuery !== null ? `/api/${slugFromQuery}` : parsedUrl.pathname;

  try {
    // ---------- PUBLIC BOOTSTRAP ----------
    if (route === '/api/bootstrap' && method === 'GET') {
      const [settingsRow, albumsRows, progRows, evtRows, cfgRow, pRows] = await Promise.all([
        sbFirst('club_settings?id=eq.1&select=*'),
        sbList('drive_albums?select=*&order=sort_order.asc'),
        sbList('programs?select=*&order=sort_order.asc'),
        sbList('events?select=*&order=event_date.desc'),
        sbFirst('event_reg_config?id=eq.1&select=*'),
        sbList('participants?select=id')
      ]);
      return sendJson(res, 200, {
        settings: mapSettings(settingsRow, albumsRows),
        eventRegConfig: mapEventRegConfig(cfgRow),
        programs: progRows.map(mapProgram),
        events: evtRows.map(mapEvent),
        stats: {
          athletes: pRows.length,
          programs: progRows.length,
          events: evtRows.length,
          achievements: evtRows.filter((e) => e.category === 'Prestasi').length
        }
      });
    }

    // ---------- PUBLIC KTA QR VERIFICATION ----------
    let vm;
    if ((vm = route.match(/^\/api\/verify\/([^/]+)$/)) && method === 'GET') {
      const noKta = decodeURIComponent(vm[1]).trim().toUpperCase();
      const row = await sbFirst(
        `participants?no_kta=ilike.${encodeURIComponent(noKta)}&select=id,no_kta,username,full_name,nickname,gender,birth_place,birth_date,age_group,photo_path,doc_type,status,registered_at`
      );
      if (!row) {
        return sendJson(res, 404, { error: 'Nomor KTA tidak ditemukan pada sistem Pegasus Basketball Academy.' });
      }
      return sendJson(res, 200, {
        verified: true,
        participant: {
          noKta: row.no_kta,
          username: row.username,
          fullName: row.full_name,
          nickname: row.nickname,
          gender: row.gender || 'Laki-laki',
          birthPlace: row.birth_place,
          birthDate: row.birth_date,
          ageGroup: row.age_group,
          photoPath: row.photo_path || '',
          docType: row.doc_type || 'KIA',
          status: row.status || 'Aktif',
          registeredAt: row.registered_at
        }
      });
    }

    // ---------- PUBLIC REGISTER ----------
    if (route === '/api/register' && method === 'POST') {
      const body = await readBody(req);
      const nik = String(body.nik || '').replace(/\D/g, '').trim();
      const gender = body.gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
      const fullName = String(body.fullName || '').trim();
      const nickname = String(body.nickname || '').trim();
      const birthPlace = String(body.birthPlace || '').trim();
      const birthDate = String(body.birthDate || '').trim();
      const phone = String(body.phone || '').trim();
      const docType = String(body.docType || 'KIA').trim() || 'KIA';
      if (!nik || nik.length !== 16) {
        return sendJson(res, 400, { error: 'NIK wajib diisi tepat 16 digit angka sesuai KIA / Kartu Keluarga.' });
      }
      if (!fullName || !nickname || !birthPlace || !birthDate || !phone) {
        return sendJson(res, 400, { error: 'Mohon lengkapi semua data wajib pada formulir registrasi.' });
      }
      if (!body.photoDataUrl) {
        return sendJson(res, 400, { error: 'Foto peserta wajib diupload (format JPG, PNG, atau WEBP).' });
      }

      // Cek apakah NIK sudah terdaftar di database
      const existingNik = await sbFirst(`participants?nik=eq.${encodeURIComponent(nik)}&select=id,no_kta,full_name`);
      if (existingNik) {
        return sendJson(res, 409, {
          code: 'DUPLICATE_NIK',
          error: 'Anda sudah terdaftar sebagai anggota PBA. Silakan hubungi admin jika perlu bantuan.'
        });
      }

      const docFileName = String(body.docFileName || '').trim();
      const photoFileName = String(body.photoFileName || '').trim();
      const [docPath, photoPath, noKta, username, pwHash] = await Promise.all([
        body.docDataUrl ? sbUploadFile('documents', body.docDataUrl, docFileName, false) : Promise.resolve(''),
        body.photoDataUrl ? sbUploadFile('participant-photos', body.photoDataUrl, photoFileName, true) : Promise.resolve(''),
        generateUniqueKta(),
        generateUniqueUsername(nickname),
        sbHashPassword('PBA123')
      ]);
      const created = (
        await sbFetch('participants', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: {
            no_kta: noKta,
            nik,
            gender,
            username,
            password_hash: pwHash,
            full_name: fullName,
            nickname,
            birth_place: birthPlace,
            birth_date: birthDate,
            age_group: String(body.ageGroup || '').trim() || calcAgeGroup(birthDate),
            phone,
            doc_type: docType,
            doc_file_name: docFileName,
            doc_path: docPath,
            photo_file_name: photoFileName,
            photo_path: photoPath,
            status: 'Aktif'
          }
        })
      )[0];
      return sendJson(res, 201, {
        message: 'Registrasi berhasil disimpan!',
        participant: mapParticipant(created, ''),
        initialPassword: 'PBA123'
      });
    }

    // ---------- PUBLIC EVENT REGISTER ----------
    if (route === '/api/event-register' && method === 'POST') {
      const settingsRow = await sbFirst('club_settings?id=eq.1&select=event_reg_visible');
      if (settingsRow && !settingsRow.event_reg_visible) {
        return sendJson(res, 403, { error: 'Pendaftaran event sedang ditutup sementara oleh Admin.' });
      }
      const body = await readBody(req);
      const teamOrName = String(body.teamOrName || '').trim();
      const category = String(body.category || '').trim();
      const contactPerson = String(body.contactPerson || '').trim();
      const phone = String(body.phone || '').trim();
      if (!teamOrName || !category || !contactPerson || !phone) {
        return sendJson(res, 400, { error: 'Mohon lengkapi nama tim/peserta, kategori, nama PIC/pelatih, dan nomor WA aktif.' });
      }
      const docFileName = String(body.docFileName || '').trim();
      const [docPath, cfgRow] = await Promise.all([
        body.docDataUrl ? sbUploadFile('documents', body.docDataUrl, docFileName, false) : Promise.resolve(''),
        sbFirst('event_reg_config?id=eq.1&select=event_name')
      ]);
      const regCode = `EVT${Math.floor(100000 + Math.random() * 900000)}`;
      const created = (
        await sbFetch('event_registrations', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: {
            code: regCode,
            event_name: cfgRow?.event_name || 'Event Pegasus',
            team_or_name: teamOrName,
            category,
            school_or_club: String(body.schoolOrClub || '').trim(),
            contact_person: contactPerson,
            phone,
            player_count: Number(body.playerCount) || 1,
            notes: String(body.notes || '').trim(),
            doc_file_name: docFileName,
            doc_path: docPath
          }
        })
      )[0];
      return sendJson(res, 201, {
        message: `Pendaftaran event berhasil! Kode Pendaftaran: ${regCode}`,
        registration: mapEventReg(created, '')
      });
    }

    // ---------- PARTICIPANT AUTH & PORTAL ----------
    if (route === '/api/participant/login' && method === 'POST') {
      const body = await readBody(req);
      const u = encodeURIComponent(String(body.username || '').trim().toLowerCase());
      const p = String(body.password || '');
      const user = await sbFirst(`participants?username=ilike.${u}&select=*`);
      if (!user || !(await sbVerifyPassword(p, user.password_hash))) {
        return sendJson(res, 401, { error: 'Username atau password salah. Pastikan username sesuai file PDF registrasi.' });
      }
      const token = signToken({ role: 'participant', id: user.id });
      const [settingsRow, albumsRows, gradesRows, attendance, signedDoc] = await Promise.all([
        sbFirst('club_settings?id=eq.1&select=*'),
        sbList('drive_albums?select=*&order=sort_order.asc'),
        sbList(`grades?participant_id=eq.${encodeURIComponent(user.id)}&select=*&order=updated_at.desc`),
        getParticipantAttendanceSummary(user.id),
        resolvePrivateDocUrl(user.doc_path)
      ]);
      return sendJson(res, 200, {
        token,
        participant: mapParticipant(user, signedDoc),
        attendance,
        grades: gradesRows.map(mapGrade),
        settings: mapSettings(settingsRow, albumsRows)
      });
    }

    if (route === '/api/participant/portal' && method === 'GET') {
      const auth = getAuthPayload(req, 'participant');
      if (!auth) return sendJson(res, 401, { error: 'Sesi peserta tidak valid.' });
      const user = await sbFirst(`participants?id=eq.${encodeURIComponent(auth.id)}&select=*`);
      if (!user) return sendJson(res, 404, { error: 'Data peserta tidak ditemukan.' });
      const [settingsRow, albumsRows, gradesRows, attendance, signedDoc] = await Promise.all([
        sbFirst('club_settings?id=eq.1&select=*'),
        sbList('drive_albums?select=*&order=sort_order.asc'),
        sbList(`grades?participant_id=eq.${encodeURIComponent(user.id)}&select=*&order=updated_at.desc`),
        getParticipantAttendanceSummary(user.id),
        resolvePrivateDocUrl(user.doc_path)
      ]);
      return sendJson(res, 200, {
        participant: mapParticipant(user, signedDoc),
        attendance,
        grades: gradesRows.map(mapGrade),
        settings: mapSettings(settingsRow, albumsRows)
      });
    }

    if (route === '/api/participant/change-password' && method === 'POST') {
      const auth = getAuthPayload(req, 'participant');
      if (!auth) return sendJson(res, 401, { error: 'Unauthorized' });
      const body = await readBody(req);
      const oldPw = String(body.oldPassword || '');
      const newPw = String(body.newPassword || '');
      if (newPw.length < 4) return sendJson(res, 400, { error: 'Password baru minimal 4 karakter.' });
      const found = await sbFirst(`participants?id=eq.${encodeURIComponent(auth.id)}&select=password_hash`);
      if (!found || !(await sbVerifyPassword(oldPw, found.password_hash))) {
        return sendJson(res, 400, { error: 'Password lama tidak sesuai.' });
      }
      const newHash = await sbHashPassword(newPw);
      await sbFetch(`participants?id=eq.${encodeURIComponent(auth.id)}`, { method: 'PATCH', body: { password_hash: newHash } });
      return sendJson(res, 200, { message: 'Password berhasil diperbarui.' });
    }

    // ---------- ADMIN AUTH ----------
    if (route === '/api/admin/login' && method === 'POST') {
      const body = await readBody(req);
      const u = encodeURIComponent(String(body.username || '').trim().toLowerCase());
      const p = String(body.password || '');
      const adminRow = await sbFirst(`admin_accounts?username=ilike.${u}&select=*`);
      if (!adminRow || !(await sbVerifyPassword(p, adminRow.password_hash))) {
        return sendJson(res, 401, { error: 'Username atau password admin salah.' });
      }
      const token = signToken({ role: 'admin', username: adminRow.username });
      return sendJson(res, 200, {
        token,
        admin: { username: adminRow.username, displayName: adminRow.display_name }
      });
    }

    // ---------- PROTECTED ADMIN ROUTES ----------
    if (route.startsWith('/api/admin/')) {
      const adminAuth = getAuthPayload(req, 'admin');
      if (!adminAuth) return sendJson(res, 401, { error: 'Akses ditolak. Silakan login sebagai Admin.' });

      if (route === '/api/admin/storage-usage' && method === 'GET') {
        const quotaBytes = 1024 * 1024 * 1024; // 1 GB kuota Supabase Free Tier
        const bucketsMeta = [
          { id: 'documents', label: 'Dokumen KIA / KK / Roster', isPublic: false },
          { id: 'participant-photos', label: 'Foto Peserta (KTA)', isPublic: true },
          { id: 'event-posters', label: 'Poster Event & Prestasi', isPublic: true }
        ];

        async function listBucketFiles(bucketId, prefix = '') {
          const collected = [];
          let offset = 0;
          const limit = 100;
          for (let page = 0; page < 10; page++) {
            const res = await fetch(`${SUPABASE_URL}/storage/v1/object/list/${bucketId}`, {
              method: 'POST',
              headers: {
                apikey: SUPABASE_KEY,
                'User-Agent': USER_AGENT,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ prefix, limit, offset, sortBy: { column: 'updated_at', order: 'desc' } })
            });
            if (!res.ok) break;
            const items = await res.json();
            if (!Array.isArray(items) || !items.length) break;
            for (const item of items) {
              if (!item || !item.name) continue;
              const fullName = prefix ? `${prefix}/${item.name}` : item.name;
              if (item.id === null) {
                collected.push(...(await listBucketFiles(bucketId, fullName)));
              } else {
                const size = Number(item.metadata?.size) || 0;
                collected.push({
                  bucket: bucketId,
                  name: fullName,
                  size,
                  mimeType: item.metadata?.mimetype || '',
                  updatedAt: item.updated_at || item.created_at || ''
                });
              }
            }
            if (items.length < limit) break;
            offset += limit;
          }
          return collected;
        }

        const bucketResults = await Promise.all(
          bucketsMeta.map(async (b) => {
            const files = await listBucketFiles(b.id);
            const totalBytes = files.reduce((s, f) => s + f.size, 0);
            return {
              id: b.id,
              label: b.label,
              isPublic: b.isPublic,
              fileCount: files.length,
              totalBytes,
              files
            };
          })
        );

        const allFiles = bucketResults.flatMap((b) => b.files);
        const totalBytes = bucketResults.reduce((s, b) => s + b.totalBytes, 0);
        const totalFiles = allFiles.length;
        const percentUsed = Math.min(100, Math.round((totalBytes / quotaBytes) * 10000) / 100);
        const largestFiles = allFiles.sort((a, b) => b.size - a.size).slice(0, 20);

        return sendJson(res, 200, {
          quotaBytes,
          totalBytes,
          remainingBytes: Math.max(0, quotaBytes - totalBytes),
          percentUsed,
          totalFiles,
          buckets: bucketResults.map(({ files, ...rest }) => rest),
          largestFiles
        });
      }

      if (route === '/api/admin/data' && method === 'GET') {
        const [settingsRow, albumsRows, progRows, evtRows, pRows, gRows, cfgRow, erRows, attendance] = await Promise.all([
          sbFirst('club_settings?id=eq.1&select=*'),
          sbList('drive_albums?select=*&order=sort_order.asc'),
          sbList('programs?select=*&order=sort_order.asc'),
          sbList('events?select=*&order=event_date.desc'),
          sbList('participants?select=*&order=registered_at.desc'),
          sbList('grades?select=*&order=updated_at.desc'),
          sbFirst('event_reg_config?id=eq.1&select=*'),
          sbList('event_registrations?select=*&order=registered_at.desc'),
          getMappedAttendanceList()
        ]);
        const participants = await Promise.all(
          pRows.map(async (p) => mapParticipant(p, await resolvePrivateDocUrl(p.doc_path)))
        );
        const eventRegistrations = await Promise.all(
          erRows.map(async (r) => mapEventReg(r, await resolvePrivateDocUrl(r.doc_path)))
        );
        return sendJson(res, 200, {
          participants,
          attendance,
          grades: gRows.map(mapGrade),
          events: evtRows.map(mapEvent),
          programs: progRows.map(mapProgram),
          settings: mapSettings(settingsRow, albumsRows),
          eventRegConfig: mapEventRegConfig(cfgRow),
          eventRegistrations
        });
      }

      if (route === '/api/admin/participants' && method === 'POST') {
        const body = await readBody(req);
        const nik = String(body.nik || '').replace(/\D/g, '').trim();
        const gender = body.gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
        const fullName = String(body.fullName || '').trim();
        const nickname = String(body.nickname || '').trim();
        const birthPlace = String(body.birthPlace || '').trim();
        const birthDate = String(body.birthDate || '').trim();
        const phone = String(body.phone || '').trim();
        if (!fullName || !nickname || !birthPlace || !birthDate || !phone) {
          return sendJson(res, 400, { error: 'Mohon lengkapi nama lengkap, panggilan, TTL, dan nomor WA peserta.' });
        }
        if (nik && nik.length !== 16) {
          return sendJson(res, 400, { error: 'NIK harus terdiri dari tepat 16 digit angka.' });
        }
        if (nik) {
          const existingNik = await sbFirst(`participants?nik=eq.${encodeURIComponent(nik)}&select=id,full_name`);
          if (existingNik) {
            return sendJson(res, 409, {
              code: 'DUPLICATE_NIK',
              error: `NIK tersebut sudah terdaftar atas nama ${existingNik.full_name}.`
            });
          }
        }
        const docFileName = String(body.docFileName || '').trim();
        const photoFileName = String(body.photoFileName || '').trim();
        const [docPath, photoPath, noKta, username, pwHash] = await Promise.all([
          body.docDataUrl ? sbUploadFile('documents', body.docDataUrl, docFileName, false) : Promise.resolve(''),
          body.photoDataUrl ? sbUploadFile('participant-photos', body.photoDataUrl, photoFileName, true) : Promise.resolve(''),
          generateUniqueKta(),
          generateUniqueUsername(nickname),
          sbHashPassword('PBA123')
        ]);
        const created = (
          await sbFetch('participants', {
            method: 'POST',
            headers: { Prefer: 'return=representation' },
            body: {
              no_kta: noKta,
              nik,
              gender,
              username,
              password_hash: pwHash,
              full_name: fullName,
              nickname,
              birth_place: birthPlace,
              birth_date: birthDate,
              age_group: String(body.ageGroup || '').trim() || calcAgeGroup(birthDate),
              phone,
              doc_type: String(body.docType || 'KIA').trim() || 'KIA',
              doc_file_name: docFileName,
              doc_path: docPath,
              photo_file_name: photoFileName,
              photo_path: photoPath,
              status: 'Aktif'
            }
          })
        )[0];
        return sendJson(res, 201, {
          message: `Peserta ${fullName} berhasil ditambahkan! No KTA: ${noKta} | Username: ${username} | Password: PBA123`,
          participant: mapParticipant(created, await resolvePrivateDocUrl(docPath)),
          initialPassword: 'PBA123'
        });
      }

      let m;
      if ((m = route.match(/^\/api\/admin\/participants\/([^/]+)\/reset-password$/)) && method === 'POST') {
        const pwHash = await sbHashPassword('PBA123');
        const updated = await sbFetch(`participants?id=eq.${encodeURIComponent(m[1])}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: { password_hash: pwHash }
        });
        if (!updated || !updated.length) return sendJson(res, 404, { error: 'Peserta tidak ditemukan.' });
        return sendJson(res, 200, { message: `Password ${updated[0].full_name} berhasil direset ke PBA123.` });
      }

      if ((m = route.match(/^\/api\/admin\/participants\/([^/]+)$/)) && method === 'PUT') {
        const body = await readBody(req);
        const patch = {};
        if (body.nik !== undefined) {
          const nikClean = String(body.nik || '').replace(/\D/g, '').trim();
          if (nikClean && nikClean.length !== 16) {
            return sendJson(res, 400, { error: 'NIK harus terdiri dari tepat 16 digit angka.' });
          }
          if (nikClean) {
            const dup = await sbFirst(`participants?nik=eq.${encodeURIComponent(nikClean)}&id=neq.${encodeURIComponent(m[1])}&select=id,full_name`);
            if (dup) {
              return sendJson(res, 409, {
                code: 'DUPLICATE_NIK',
                error: `NIK tersebut sudah digunakan oleh peserta lain (${dup.full_name}).`
              });
            }
          }
          patch.nik = nikClean;
        }
        if (body.fullName !== undefined && String(body.fullName).trim()) patch.full_name = String(body.fullName).trim();
        if (body.gender === 'Perempuan' || body.gender === 'Laki-laki') patch.gender = body.gender;
        if (body.nickname !== undefined && String(body.nickname).trim()) patch.nickname = String(body.nickname).trim();
        if (body.birthPlace !== undefined && String(body.birthPlace).trim()) patch.birth_place = String(body.birthPlace).trim();
        if (body.birthDate !== undefined && String(body.birthDate).trim()) patch.birth_date = String(body.birthDate).trim();
        if (body.status) patch.status = String(body.status).trim();
        if (body.ageGroup) patch.age_group = String(body.ageGroup).trim();
        if (body.phone) patch.phone = String(body.phone).trim();
        if (body.docType) patch.doc_type = String(body.docType).trim();
        if (body.docDataUrl) {
          const docFileName = String(body.docFileName || '').trim();
          patch.doc_path = await sbUploadFile('documents', body.docDataUrl, docFileName, false);
          patch.doc_file_name = docFileName;
        }
        if (body.photoDataUrl) {
          const photoFileName = String(body.photoFileName || '').trim();
          patch.photo_path = await sbUploadFile('participant-photos', body.photoDataUrl, photoFileName, true);
          patch.photo_file_name = photoFileName;
        }
        const updated = (
          await sbFetch(`participants?id=eq.${encodeURIComponent(m[1])}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=representation' },
            body: patch
          })
        )[0];
        if (!updated) return sendJson(res, 404, { error: 'Peserta tidak ditemukan.' });
        return sendJson(res, 200, {
          message: `Data peserta ${updated.full_name} berhasil diperbarui!`,
          participant: mapParticipant(updated, await resolvePrivateDocUrl(updated.doc_path))
        });
      }

      if ((m = route.match(/^\/api\/admin\/participants\/([^/]+)$/)) && method === 'DELETE') {
        await sbFetch(`participants?id=eq.${encodeURIComponent(m[1])}`, { method: 'DELETE' });
        return sendJson(res, 200, { message: 'Peserta berhasil dihapus.' });
      }

      if (route === '/api/admin/attendance' && method === 'POST') {
        const body = await readBody(req);
        if (!body.date) return sendJson(res, 400, { error: 'Tanggal sesi wajib diisi.' });
        const sess = (
          await sbFetch('attendance_sessions', {
            method: 'POST',
            headers: { Prefer: 'return=representation' },
            body: {
              session_date: String(body.date).trim(),
              age_group: String(body.ageGroup || 'Semua').trim(),
              session_name: String(body.sessionName || 'Latihan Rutin').trim()
            }
          })
        )[0];
        const recEntries = Object.entries(body.records || {}).map(([participant_id, status]) => ({
          session_id: sess.id,
          participant_id,
          status: String(status)
        }));
        if (recEntries.length) {
          await sbFetch('attendance_records', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates' },
            body: recEntries
          });
        }
        return sendJson(res, 200, { message: 'Presensi kehadiran berhasil disimpan.' });
      }

      if ((m = route.match(/^\/api\/admin\/attendance\/([^/]+)$/)) && method === 'DELETE') {
        await sbFetch(`attendance_sessions?id=eq.${encodeURIComponent(m[1])}`, { method: 'DELETE' });
        return sendJson(res, 200, { message: 'Sesi presensi dihapus.' });
      }

      if (route === '/api/admin/grades' && method === 'POST') {
        const body = await readBody(req);
        if (!body.participantId || !body.semester) {
          return sendJson(res, 400, { error: 'Peserta dan semester wajib dipilih.' });
        }
        const desc = String(body.deskripsiCapaian || '').trim();
        await sbFetch('grades?on_conflict=participant_id,semester', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates' },
          body: {
            participant_id: String(body.participantId).trim(),
            semester: String(body.semester).trim(),
            tahun: String(body.tahun || '2026/2027').trim(),
            gerak_dasar: String(body.gerakDasar || 'Baik').trim(),
            fundamental: String(body.fundamental || 'Baik').trim(),
            psikologis: String(body.psikologis || 'Baik').trim(),
            fisik_label: String(body.fisikLabel || 'Baik').trim(),
            deskripsi_capaian: desc,
            tanggal_rapor: String(body.tanggalRapor || 'Tanah Bumbu, 12 Desember 2026').trim(),
            head_coach: String(body.headCoach || 'Sofyan Noor').trim(),
            dribbling: Number(body.dribbling) || 0,
            passing: Number(body.passing) || 0,
            shooting: Number(body.shooting) || 0,
            defense: Number(body.defense) || 0,
            fisik: Number(body.fisik) || 0,
            disiplin: Number(body.disiplin) || 0,
            catatan_pelatih: desc,
            updated_at: new Date().toISOString()
          }
        });
        return sendJson(res, 200, { message: 'Rapor Capaian berhasil disimpan dan dapat diunduh Admin maupun Peserta.' });
      }

      if ((m = route.match(/^\/api\/admin\/grades\/([^/]+)$/)) && method === 'DELETE') {
        await sbFetch(`grades?id=eq.${encodeURIComponent(m[1])}`, { method: 'DELETE' });
        return sendJson(res, 200, { message: 'Rapor dihapus.' });
      }

      if (route === '/api/admin/events' && method === 'POST') {
        const body = await readBody(req);
        const title = String(body.title || '').trim();
        const date = String(body.date || '').trim();
        if (!title || !date) return sendJson(res, 400, { error: 'Judul dan tanggal event wajib diisi.' });
        const category = body.category === 'Prestasi' ? 'Prestasi' : 'Event';
        let imageUrl = String(body.imageUrl || '').trim();
        if (body.imageDataUrl) {
          imageUrl = await sbUploadFile('event-posters', body.imageDataUrl, String(body.imageFileName || ''), true);
        }
        if (!imageUrl) {
          imageUrl = category === 'Prestasi' ? '/assets/event-championship.jpg' : '/assets/event-match.jpg';
        }
        const created = (
          await sbFetch('events', {
            method: 'POST',
            headers: { Prefer: 'return=representation' },
            body: {
              title,
              category,
              event_date: date,
              location: String(body.location || '').trim(),
              result_badge: String(body.resultBadge || '').trim(),
              description: String(body.description || '').trim(),
              image_url: imageUrl,
              show_on_home: body.showOnHome !== undefined ? Boolean(body.showOnHome) : true,
              featured_slide: body.featuredSlide !== undefined ? Boolean(body.featuredSlide) : true
            }
          })
        )[0];
        return sendJson(res, 201, {
          message: 'Event/Prestasi berhasil diupload & langsung tayang di Beranda!',
          event: mapEvent(created)
        });
      }

      if ((m = route.match(/^\/api\/admin\/events\/([^/]+)$/)) && method === 'PUT') {
        const body = await readBody(req);
        const patch = {};
        if (body.title) patch.title = String(body.title).trim();
        if (body.category) patch.category = String(body.category).trim();
        if (body.date) patch.event_date = String(body.date).trim();
        if (body.location !== undefined) patch.location = String(body.location).trim();
        if (body.resultBadge !== undefined) patch.result_badge = String(body.resultBadge).trim();
        if (body.description !== undefined) patch.description = String(body.description).trim();
        if (body.showOnHome !== undefined) patch.show_on_home = Boolean(body.showOnHome);
        if (body.featuredSlide !== undefined) patch.featured_slide = Boolean(body.featuredSlide);
        if (body.imageDataUrl) {
          patch.image_url = await sbUploadFile('event-posters', body.imageDataUrl, String(body.imageFileName || ''), true);
        } else if (body.imageUrl) {
          patch.image_url = String(body.imageUrl).trim();
        }
        const updated = (
          await sbFetch(`events?id=eq.${encodeURIComponent(m[1])}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=representation' },
            body: patch
          })
        )[0];
        return sendJson(res, 200, { message: 'Event/Prestasi diperbarui.', event: mapEvent(updated) });
      }

      if ((m = route.match(/^\/api\/admin\/events\/([^/]+)$/)) && method === 'DELETE') {
        await sbFetch(`events?id=eq.${encodeURIComponent(m[1])}`, { method: 'DELETE' });
        return sendJson(res, 200, { message: 'Event/Prestasi berhasil dihapus.' });
      }

      if (route === '/api/admin/event-reg-toggle' && method === 'POST') {
        const body = await readBody(req);
        const visible = Boolean(body.visible);
        await sbFetch('club_settings?id=eq.1', {
          method: 'PATCH',
          body: { event_reg_visible: visible, updated_at: new Date().toISOString() }
        });
        return sendJson(res, 200, {
          message: visible ? 'Menu Pendaftaran Event berhasil DITAMPILKAN (Unhide).' : 'Menu Pendaftaran Event berhasil DISEMBUNYIKAN (Hide).',
          eventRegVisible: visible
        });
      }

      if (route === '/api/admin/social-toggle' && method === 'POST') {
        const body = await readBody(req);
        const visible = Boolean(body.visible);
        await sbFetch('club_settings?id=eq.1', {
          method: 'PATCH',
          body: { social_visible: visible, updated_at: new Date().toISOString() }
        });
        return sendJson(res, 200, {
          message: visible ? 'Link Media Sosial berhasil DITAMPILKAN (Unhide).' : 'Link Media Sosial berhasil DISEMBUNYIKAN (Hide).',
          socialVisible: visible
        });
      }

      if (route === '/api/admin/event-reg-config' && method === 'PUT') {
        const body = await readBody(req);
        const updated = (
          await sbFetch('event_reg_config?id=eq.1', {
            method: 'PATCH',
            headers: { Prefer: 'return=representation' },
            body: {
              event_name: String(body.eventName || '').trim(),
              event_date: String(body.date || '').trim(),
              location: String(body.location || '').trim(),
              fee: String(body.fee || '').trim(),
              description: String(body.description || '').trim(),
              categories: Array.isArray(body.categories) ? body.categories.map((c) => String(c).trim()).filter(Boolean) : [],
              updated_at: new Date().toISOString()
            }
          })
        )[0];
        return sendJson(res, 200, { message: 'Informasi pendaftaran event diperbarui.', eventRegConfig: mapEventRegConfig(updated) });
      }

      if ((m = route.match(/^\/api\/admin\/event-registrations\/([^/]+)$/)) && method === 'DELETE') {
        await sbFetch(`event_registrations?id=eq.${encodeURIComponent(m[1])}`, { method: 'DELETE' });
        return sendJson(res, 200, { message: 'Data pendaftaran event dihapus.' });
      }

      if (route === '/api/admin/settings' && method === 'PUT') {
        const body = await readBody(req);
        const patch = { updated_at: new Date().toISOString() };
        if (body.socialVisible !== undefined) patch.social_visible = Boolean(body.socialVisible);
        if (body.adminDisplayPhone !== undefined) patch.admin_display_phone = String(body.adminDisplayPhone).trim();
        if (body.adminPhone !== undefined) patch.admin_phone = String(body.adminPhone).trim();
        if (body.email !== undefined) patch.email = String(body.email).trim();
        if (body.address !== undefined) patch.address = String(body.address).trim();
        if (body.officeHours !== undefined) patch.office_hours = String(body.officeHours).trim();
        if (body.social) {
          patch.social_instagram = String(body.social.instagram || '').trim();
          patch.social_facebook = String(body.social.facebook || '').trim();
          patch.social_youtube = String(body.social.youtube || '').trim();
          patch.social_tiktok = String(body.social.tiktok || '').trim();
          patch.social_whatsapp = String(body.social.whatsapp || '').trim();
        }
        if (body.googleDriveFolderUrl !== undefined) {
          const u = String(body.googleDriveFolderUrl || '').trim();
          patch.google_drive_folder_url = u;
          patch.google_drive_folder_id = extractDriveFolderId(u);
        }
        const [updated, albumsRows] = await Promise.all([
          sbFetch('club_settings?id=eq.1', { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: patch }),
          sbList('drive_albums?select=*&order=sort_order.asc')
        ]);
        return sendJson(res, 200, {
          message: 'Pengaturan klub berhasil disimpan.',
          settings: mapSettings(updated[0], albumsRows)
        });
      }

      return sendJson(res, 404, { error: 'Endpoint admin tidak ditemukan.' });
    }

    return sendJson(res, 404, { error: 'Endpoint tidak ditemukan.' });
  } catch (err) {
    if (String(err.message || '').includes('23505') && String(err.message || '').toLowerCase().includes('nik')) {
      return sendJson(res, 409, {
        code: 'DUPLICATE_NIK',
        error: 'Anda sudah terdaftar sebagai anggota PBA. Silakan hubungi admin jika perlu bantuan.'
      });
    }
    return sendJson(res, 500, { error: `Server Error: ${err.message}` });
  }
};
