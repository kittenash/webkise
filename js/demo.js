// Simulasi Data Lokal
const DB = {
  me: null,
  max: CFG.DAILY_MAX,
  base: 0,
  // Tabel Users
  users: [
    { id: 1, role: 'administrator', nama: 'Dimas Pratama, S.Kom.', user: 'dimas', pass: '123' },
    { id: 2, role: 'petugas', nama: 'Novalia, S.Kep.', user: 'nova', pass: '123' },
    { id: 3, role: 'dokter', nama: 'dr. Hendra Wijaya', user: 'drhendra', pass: '123', jadwalId: 1 },
    { id: 4, role: 'dokter', nama: 'dr. Farida Hanum', user: 'drhanum', pass: '123', jadwalId: 2 },
    { id: 5, role: 'dokter', nama: 'dr. Octa Permata', user: 'drocta', pass: '123', jadwalId: 3 },
    { id: 6, role: 'pasien', nama: 'Gilang Permana', user: 'gilang', pass: '123', hp: '081234567890' },
    { id: 7, role: 'pasien', nama: 'Budi Setiawan', user: 'budi', pass: '123', hp: '082103401221' },
    { id: 8, role: 'pasien', nama: 'Ayu Novia', user: 'ayu', pass: '123', hp: '085244881809' },
    { id: 9, role: 'pasien', nama: 'Desi Safitri', user: 'desi', pass: '123', hp: '081206504581' },
    { id: 10, role: 'pasien', nama: 'Andri Kurniawan', user: 'andri', pass: '123', hp: '081210243882' },
    { id: 11, role: 'pasien', nama: 'Yoga Aditya', user: 'yoga', pass: '123', hp: '085178712243' }
  ],
  // Tabel Jadwal Praktik
  jadwal: [
    { id: 1, dokterId: 3, dokter: 'dr. Hendra Wijaya', spes: 'Umum', hari: 'Setiap hari', mulai: '08:00', selesai: '12:00', kuota: 100, aktif: true },
    { id: 2, dokterId: 4, dokter: 'dr. Farida Hanum', spes: 'Anak', hari: 'Setiap hari', mulai: '13:00', selesai: '17:00', kuota: 100, aktif: true },
    { id: 3, dokterId: 5, dokter: 'dr. Octa Permata', spes: 'Umum', hari: 'Setiap hari', mulai: '17:00', selesai: '20:00', kuota: 100, aktif: true }
  ],
  // Tabel Antrean & Rekam Medis
  antrean: [
    {
      id: 1,
      tgl: '2026-11-20',
      nomorUrut: 12,
      pasienId: 6,
      jadwalId: 1,
      keluhan: 'Radang tenggorokan',
      status: 'Selesai',
      terverifikasi: true,
      vital: { td: '120/80', nadi: '82', suhu: '37.4', bb: '58' },
      diagnosis: 'ISPA ringan',
      tindakan: 'Pemeriksaan fisik, edukasi istirahat & hidrasi',
      resep: [
        { obat: 'Paracetamol 500 mg', dosis: '3x1 tablet', aturan: 'Sesudah makan' },
        { obat: 'Dequalinium 0,25 mg', dosis: '3x1 tablet', aturan: 'Dihisap' }
      ]
    },
    { id: 2, tgl: tanggalHariIni(), nomorUrut: 1, pasienId: 7, jadwalId: 1, keluhan: 'Susah tidur sejak seminggu terakhir', status: 'Diperiksa', terverifikasi: true, vital: { td: '110/70', nadi: '78', suhu: '36.8', bb: '65' } },
    { id: 3, tgl: tanggalHariIni(), nomorUrut: 2, pasienId: 8, jadwalId: 2, keluhan: 'Demam anak 2 hari', status: 'Diperiksa', terverifikasi: true, vital: { td: '100/60', nadi: '96', suhu: '38.2', bb: '18' } },
    { id: 4, tgl: tanggalHariIni(), nomorUrut: 3, pasienId: 6, jadwalId: 3, keluhan: 'Radang tenggorokan', status: 'Diperiksa', terverifikasi: true, vital: { td: '120/80', nadi: '80', suhu: '36.9', bb: '60' } },
    { id: 5, tgl: tanggalHariIni(), nomorUrut: 4, pasienId: 9, jadwalId: 1, keluhan: 'Kontrol tekanan darah', status: 'Menunggu', terverifikasi: true, vital: { td: '140/90', nadi: '88', suhu: '36.6', bb: '70' } },
    { id: 6, tgl: tanggalHariIni(), nomorUrut: 5, pasienId: 10, jadwalId: 2, keluhan: 'Ruam kulit dan gatal', status: 'Menunggu', terverifikasi: false },
    { id: 7, tgl: tanggalHariIni(), nomorUrut: 6, pasienId: 11, jadwalId: 3, keluhan: 'Pusing sejak pagi', status: 'Menunggu', terverifikasi: false }
  ]
};

const RANK = { administrator: 0, petugas: 1, dokter: 2, pasien: 3 };

// Helper Validasi & Relasi Data
function requireAdmin() {
  if (DB.me?.role !== 'administrator') {
    throw new Error('Akses ditolak.');
  }
}

function findById(list, id) {
  return list.find(item => item.id === id);
}

function formatNomor(num) {
  return 'A' + String(num).padStart(3, '0');
}

function safeUser(user) {
  if (!user) return null;
  return { id: user.id, role: user.role, nama: user.nama, jadwalId: user.jadwalId };
}

function countUsedQuota(tgl) {
  const active = DB.antrean.filter(item => item.tgl === tgl && item.status !== 'Batal').length;
  return (tgl === tanggalHariIni() ? DB.base : 0) + active;
}

function getTodayQueue(jadwalId) {
  return DB.antrean.filter(item => item.tgl === tanggalHariIni() && item.jadwalId === jadwalId);
}

function joinAntrean(item) {
  return {
    ...item,
    nomor: formatNomor(item.nomorUrut),
    pasien: findById(DB.users, item.pasienId)?.nama,
    jadwal: findById(DB.jadwal, item.jadwalId)
  };
}

// Validasi Sisa Admin
function ensureNotLastAdmin(user) {
  if (user.role !== 'administrator') return;
  const hasOther = DB.users.some(item => item !== user && item.role === 'administrator' && item.aktif !== false);
  if (!hasOther) {
    throw new Error('Administrator aktif terakhir tidak dapat dinonaktifkan atau dihapus.');
  }
}

// Simulasi Endpoint API
const demo = {
  // Autentikasi & Sesi
  async session() {
    if (!DB.me) {
      const savedId = Number(localStorage.getItem('kitasehat_demo_uid'));
      if (savedId) {
        const account = findById(DB.users, savedId);
        if (account && account.aktif !== false) {
          DB.me = account;
        } else {
          localStorage.removeItem('kitasehat_demo_uid');
        }
      }
    }
    return { user: safeUser(DB.me) };
  },

  async login({ user, pass }) {
    const account = DB.users.find(item => item.user === user.trim() && item.pass === pass);
    if (!account) throw new Error('Nama pengguna atau kata sandi salah.');
    if (account.aktif === false) throw new Error('Akun dinonaktifkan. Hubungi petugas klinik.');
    DB.me = account;
    localStorage.setItem('kitasehat_demo_uid', String(account.id));
    return { user: safeUser(account) };
  },

  async logout() {
    DB.me = null;
    localStorage.removeItem('kitasehat_demo_uid');
    return {};
  },

  async register({ nama, user, pass, hp }) {
    if (DB.users.some(item => item.user === user)) {
      throw new Error('Nama pengguna sudah dipakai.');
    }
    const newUser = { id: Date.now(), role: 'pasien', nama, user, pass, hp };
    DB.users.push(newUser);
    DB.me = newUser;
    localStorage.setItem('kitasehat_demo_uid', String(newUser.id));
    return { user: safeUser(newUser) };
  },

  // Kuota & Bar Antrean
  async kuota() {
    const used = countUsedQuota(tanggalHariIni());
    return { max: DB.max, used, sisa: Math.max(0, DB.max - used) };
  },

  async set_kuota({ max }) {
    requireAdmin();
    if (!Number.isInteger(max) || max < 0 || max > 500) {
      throw new Error('Kuota harus berupa angka 0–500.');
    }
    DB.max = max;
    return { max };
  },

  async board() {
    const list = DB.jadwal.filter(jadwal => jadwal.aktif).map(jadwal => {
      const queue = getTodayQueue(jadwal.id);
      const current = queue.find(item => item.status === 'Diperiksa');
      return {
        dokter: jadwal.dokter,
        sedang: current ? formatNomor(current.nomorUrut) : null,
        menunggu: queue.filter(item => item.status === 'Menunggu').length
      };
    });
    return { list };
  },

  // Antrean & Rekam Medis
  async antrean({ riwayat }) {
    const me = DB.me;
    if (!me) throw new Error('Sesi berakhir. Silakan masuk lagi.');

    let list = DB.antrean;
    if (me.role === 'pasien') {
      list = list.filter(item => item.pasienId === me.id);
    } else if (me.role === 'dokter') {
      list = list.filter(item => findById(DB.jadwal, item.jadwalId)?.dokterId === me.id);
    }

    if (riwayat) {
      list = list.filter(item => item.status === 'Selesai');
    } else {
      list = list.filter(item => item.tgl === tanggalHariIni() && (me.role === 'pasien' || item.status !== 'Batal'));
    }

    const joined = list.map(joinAntrean).sort((a, b) => b.tgl.localeCompare(a.tgl) || a.nomorUrut - b.nomorUrut);
    return { list: joined };
  },

  async daftar({ jadwalId, keluhan }) {
    const jadwal = DB.jadwal.find(item => item.id == jadwalId);
    if (!jadwal || !jadwal.aktif) throw new Error('Jadwal tidak tersedia.');
    if (countUsedQuota(tanggalHariIni()) >= DB.max) {
      throw new Error(`Kuota antrean hari ini sudah penuh (${DB.max}).`);
    }

    const queue = getTodayQueue(jadwal.id);
    if (queue.filter(item => item.status !== 'Batal').length >= jadwal.kuota) {
      throw new Error('Kuota dokter ini sudah penuh.');
    }
    if (queue.some(item => item.pasienId === DB.me.id && ['Menunggu', 'Diperiksa'].includes(item.status))) {
      throw new Error('Anda sudah punya antrean aktif di jadwal ini.');
    }

    const newItem = {
      id: Date.now(),
      tgl: tanggalHariIni(),
      nomorUrut: countUsedQuota(tanggalHariIni()) + 1,
      pasienId: DB.me.id,
      jadwalId: jadwal.id,
      keluhan,
      status: 'Menunggu',
      terverifikasi: false
    };
    DB.antrean.push(newItem);
    return { antrean: joinAntrean(newItem) };
  },

  // Verifikasi Petugas
  async ubah({ id, patch }) {
    const item = findById(DB.antrean, id);
    if (!item) throw new Error('Antrean tidak ditemukan.');
    if (patch.status === 'Diperiksa' && !item.terverifikasi) {
      throw new Error('Antrean belum diverifikasi petugas.');
    }
    Object.assign(item, patch);
    return { antrean: joinAntrean(item) };
  },

  // Jadwal Praktik
  async jadwal() {
    return { list: DB.jadwal };
  },

  async dokter() {
    const list = DB.users
      .filter(user => user.role === 'dokter' && user.aktif !== false)
      .map(safeUser);
    return { list };
  },

  async simpan_jadwal(data) {
    const dokter = findById(DB.users, +data.dokterId);
    if (!dokter) throw new Error('Dokter tidak ditemukan.');
    const jadwal = {
      id: Date.now(),
      dokterId: dokter.id,
      dokter: dokter.nama,
      spes: data.spes,
      hari: data.hari,
      mulai: data.mulai,
      selesai: data.selesai,
      kuota: +data.kuota,
      aktif: true
    };
    DB.jadwal.push(jadwal);
    return { jadwal };
  },

  async toggle_jadwal({ id }) {
    const jadwal = findById(DB.jadwal, id);
    if (!jadwal) throw new Error('Jadwal tidak ditemukan.');
    jadwal.aktif = !jadwal.aktif;
    return { jadwal };
  },

  async edit_jadwal({ id, hari, mulai, selesai }) {
    const jadwal = findById(DB.jadwal, id);
    if (!jadwal) throw new Error('Jadwal tidak ditemukan.');
    if (selesai <= mulai) throw new Error('Jam selesai harus setelah jam mulai.');
    Object.assign(jadwal, { hari, mulai, selesai });
    return { jadwal };
  },

  async hapus_jadwal({ id }) {
    if (!findById(DB.jadwal, id)) throw new Error('Jadwal tidak ditemukan.');
    if (DB.antrean.some(item => item.jadwalId === id)) {
      throw new Error('Jadwal sudah memiliki antrean. Nonaktifkan saja.');
    }
    DB.jadwal = DB.jadwal.filter(item => item.id !== id);
    return {};
  },

  // Kelola Akun (Administrator)
  async akun({ tipe }) {
    requireAdmin();
    const isPasien = tipe === 'pasien';
    const list = DB.users
      .filter(user => (user.role === 'pasien') === isPasien)
      .sort((a, b) => RANK[a.role] - RANK[b.role])
      .map(user => ({ ...safeUser(user), user: user.user, hp: user.hp, aktif: user.aktif !== false }));
    return { list };
  },

  async simpan_akun({ role, nama, user, pass }) {
    requireAdmin();
    if (!['dokter', 'petugas', 'administrator'].includes(role)) {
      throw new Error('Peran tidak valid.');
    }
    if (DB.users.some(item => item.user === user.trim())) {
      throw new Error('Nama pengguna sudah dipakai.');
    }
    const newUser = { id: Date.now(), role, nama: nama.trim(), user: user.trim(), pass };
    DB.users.push(newUser);
    return { user: safeUser(newUser) };
  },

  async edit_akun({ id, nama, pass }) {
    requireAdmin();
    const user = findById(DB.users, id);
    if (!user) throw new Error('Akun tidak ditemukan.');
    const trimmed = nama.trim();
    if (!trimmed) throw new Error('Nama tidak boleh kosong.');
    if (pass) {
      if (pass.length < 6) throw new Error('Kata sandi minimal 6 karakter.');
      user.pass = pass;
    }
    user.nama = trimmed;
    return {};
  },

  async toggle_akun({ id }) {
    requireAdmin();
    if (id === DB.me.id) throw new Error('Anda tidak dapat menonaktifkan akun sendiri.');
    const user = findById(DB.users, id);
    if (user.aktif !== false) ensureNotLastAdmin(user);
    user.aktif = user.aktif === false;
    return {};
  },

  async hapus_akun({ id }) {
    requireAdmin();
    if (id === DB.me.id) throw new Error('Anda tidak dapat menghapus akun sendiri.');
    const user = findById(DB.users, id);
    if (!user) throw new Error('Akun tidak ditemukan.');
    ensureNotLastAdmin(user);
    if (DB.jadwal.some(jadwal => jadwal.dokterId === id)) {
      throw new Error('Dokter masih memiliki jadwal praktik. Hapus jadwalnya terlebih dahulu atau nonaktifkan akun.');
    }
    DB.users = DB.users.filter(item => item.id !== id);
    DB.antrean = DB.antrean.filter(item => item.pasienId !== id);
    return {};
  }
};
