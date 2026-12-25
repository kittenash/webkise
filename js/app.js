// Demo
const CFG = {
  DEMO: true,
  BASE: 'api/',
  DAILY_MAX: 200
};

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const ROLE = {
  pasien: 'Pasien',
  petugas: 'Petugas',
  dokter: 'Dokter',
  administrator: 'Administrator'
};

// Menu
const MENU = {
  pasien: [
    ['daftar', 'Daftar Antrean'],
    ['riwayat', 'Riwayat']
  ],
  petugas: [
    ['antrean', 'Antrean'],
    ['jadwal', 'Jadwal Praktik']
  ],
  administrator: [
    ['kuota', 'Kuota Antrean'],
    ['akun', 'Kelola Akun', [['staf', 'Staf'], ['pasien', 'Pasien']]]
  ],
  dokter: [
    ['pasien', 'Pasien Hari Ini'],
    ['riwayat', 'Riwayat']
  ]
};

// State App
const state = {
  me: null,
  tab: null,
  mode: 'masuk',
  kataKunci: '',
  open: null,
  akunTab: 'staf',
  edit: null,
  subOpen: false
};

let toastTimer;
let searchTimer;

// Query Selector
function qs(selector) {
  return document.querySelector(selector);
}

function tanggalHariIni() {
  const now = new Date();
  return new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
}

function hariIni() {
  return HARI[new Date().getDay()];
}

function formatTanggal(dateStr) {
  return new Date(dateStr + 'T00:00').toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function escapeHtml(value) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };
  return String(value ?? '').replace(/[&<>"']/g, char => map[char]);
}

// Koneksi API
async function api(endpoint, payload = {}) {
  if (CFG.DEMO) {
    await new Promise(resolve => setTimeout(resolve, 120));
    return demo[endpoint](structuredClone(payload));
  }

  // Endpoint PHP
  const response = await fetch(`${CFG.BASE}${endpoint}.php`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const json = await response.json().catch(() => ({}));
  if (!response.ok || json.error) {
    throw new Error(json.error || 'Terjadi kesalahan server.');
  }
  return json;
}

function showToast(message, isError) {
  const el = qs('#toast');
  el.textContent = message;
  el.className = 'toast on' + (isError ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.className = 'toast';
  }, 3200);
}

// Render Navigasi & Halaman Utama
async function render() {
  const user = state.me;
  const nav = qs('#nav');
  document.body.classList.toggle('guest', !user);
  nav.hidden = !user;

  if (user) {
    qs('#who').innerHTML = `
      <button class="acct" data-act="menu" aria-haspopup="true" aria-label="Menu akun">
        <i class="ri-account-circle-fill" aria-hidden="true"></i>
        <i class="ri-arrow-down-s-line" aria-hidden="true"></i>
      </button>
      <div class="menu" hidden>
        <p><strong>${escapeHtml(user.nama)}</strong></p>
        <p class="mute">${ROLE[user.role]}</p>
        <button class="link" data-act="logout">
          <i class="ri-logout-box-r-line" aria-hidden="true"></i> Keluar
        </button>
      </div>`;

    nav.innerHTML = MENU[user.role].map(([key, label, submenu]) => {
      const currentAttr = state.tab === key ? 'aria-current="page"' : '';
      if (!submenu) {
        return `<button data-act="tab" data-v="${key}" ${currentAttr}>${label}</button>`;
      }
      const subItems = submenu.map(([subKey, subLabel]) => {
        const subCurrent = state.tab === key && state.akunTab === subKey ? 'aria-current="page"' : '';
        return `<button data-act="subtab" data-v="${key}" data-s="${subKey}" ${subCurrent}>${subLabel}</button>`;
      }).join('');

      return `
        <div class="sub ${state.subOpen ? 'open' : ''}">
          <button data-act="sub" aria-expanded="${state.subOpen}" ${currentAttr}>
            ${label}<i class="ri-arrow-down-s-line" aria-hidden="true"></i>
          </button>
          <div class="subm">${subItems}</div>
        </div>`;
    }).join('');
  } else {
    qs('#who').innerHTML = '';
  }

  try {
    qs('#app').innerHTML = await renderPage(user ? state.tab : 'auth');
  } catch (err) {
    qs('#app').innerHTML = `<p class="msg bad">${escapeHtml(err.message)}</p>`;
  }
}

async function runAction(fn, successMsg) {
  try {
    await fn();
    if (successMsg) showToast(successMsg);
  } catch (err) {
    showToast(err.message, true);
  }
  render();
}

function confirmAndRun(question, fn, successMsg) {
  if (confirm(question)) {
    runAction(fn, successMsg);
  }
}

function setCurrentUser(result) {
  state.me = result.user;
  state.tab = MENU[result.user.role][0][0];
  state.kataKunci = '';
  state.open = null;
}

function closeNav() {
  qs('.top').classList.remove('open');
  qs('.burger').setAttribute('aria-expanded', 'false');
}

function goToTab(tab, extra = {}) {
  closeNav();
  Object.assign(state, { tab, kataKunci: '', open: null, edit: null }, extra);
  render();
}

// Klik Button
const ACTIONS = {
  mode(btn, id, value) {
    state.mode = value;
    render();
  },
  burger(btn) {
    const isOpen = qs('.top').classList.toggle('open');
    btn.setAttribute('aria-expanded', isOpen);
  },
  menu(btn) {
    closeNav();
    btn.nextElementSibling.toggleAttribute('hidden');
  },
  sub(btn) {
    state.subOpen = !state.subOpen;
    btn.parentElement.classList.toggle('open', state.subOpen);
    btn.setAttribute('aria-expanded', state.subOpen);
  },
  tab(btn, id, value) {
    goToTab(value);
  },
  subtab(btn, id, value, subValue) {
    goToTab(value, { akunTab: subValue, subOpen: false });
  },
  logout() {
    runAction(async () => {
      await api('logout');
      state.me = null;
      state.mode = 'masuk';
    });
  },
  eye(btn) {
    const input = btn.parentElement.querySelector('input');
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    btn.innerHTML = `<i class="ri-${isPassword ? 'eye-line' : 'eye-off-line'}" aria-hidden="true"></i>`;
  },
  lupa() {
    showToast('Hubungi administrator klinik untuk mengatur ulang kata sandi.');
  },
  batalEdit() {
    state.edit = null;
    render();
  },
  editJadwal(btn, id) {
    state.edit = id;
    render();
  },
  editAkun(btn, id) {
    state.edit = id;
    render();
  },
  buka(btn, id) {
    state.open = id;
    render();
  },
  rx(btn) {
    btn.previousElementSibling.insertAdjacentHTML('beforeend', renderPrescriptionRow());
  },
  batal(btn, id) {
    confirmAndRun(
      'Batalkan antrean ini?',
      () => api('ubah', { id, patch: { status: 'Batal' } }),
      'Antrean dibatalkan.'
    );
  },
  periksa(btn, id) {
    runAction(async () => {
      await api('ubah', { id, patch: { status: 'Diperiksa' } });
      state.open = id;
    }, 'Pemeriksaan dimulai.');
  },
  toggle(btn, id) {
    runAction(() => api('toggle_jadwal', { id }));
  },
  hapusJadwal(btn, id) {
    confirmAndRun(
      'Hapus jadwal praktik ini secara permanen?',
      () => api('hapus_jadwal', { id }),
      'Jadwal dihapus.'
    );
  },
  toggleAkun(btn, id) {
    runAction(() => api('toggle_akun', { id }), 'Status akun diperbarui.');
  },
  hapus(btn, id) {
    confirmAndRun(
      'Hapus akun ini secara permanen? Untuk pasien, riwayat kunjungannya ikut terhapus.',
      () => api('hapus_akun', { id }),
      'Akun dihapus.'
    );
  }
};

// Handler Submit Form
const FORMS = {
  login(data) {
    runAction(async () => setCurrentUser(await api('login', data)));
  },
  register(data) {
    runAction(async () => setCurrentUser(await api('register', data)), 'Akun berhasil dibuat.');
  },
  daftar(data) {
    runAction(async () => {
      const result = await api('daftar', data);
      showToast(`Nomor antrean Anda ${result.antrean.nomor}`);
    });
  },
  verif(data, formEl, id) {
    runAction(
      () => api('ubah', {
        id,
        patch: {
          vital: { td: data.td, nadi: data.nadi, suhu: data.suhu, bb: data.bb },
          terverifikasi: true
        }
      }),
      'Antrean terverifikasi.'
    );
  },
  // Filter Resep
  rekamMedis(data, formEl, id) {
    const resep = [...formEl.querySelectorAll('.rx')]
      .map(row => ({
        obat: row.querySelector('[name=obat]').value.trim(),
        dosis: row.querySelector('[name=dosis]').value.trim(),
        aturan: row.querySelector('[name=aturan]').value.trim()
      }))
      .filter(item => item.obat);

    runAction(async () => {
      await api('ubah', { id, patch: { diagnosis: data.diagnosis, tindakan: data.tindakan, resep, status: 'Selesai' } });
      state.open = null;
    }, 'Rekam medis tersimpan.');
  },
  jadwal(data) {
    runAction(() => api('simpan_jadwal', data), 'Jadwal disimpan.');
  },
  editjadwal(data, formEl, id) {
    runAction(async () => {
      await api('edit_jadwal', { id, hari: data.hari, mulai: data.mulai, selesai: data.selesai });
      state.edit = null;
    }, 'Jadwal diperbarui.');
  },
  kuota(data) {
    runAction(() => api('set_kuota', { max: +data.max }), 'Kuota harian disimpan.');
  },
  akun(data) {
    runAction(() => api('simpan_akun', data), 'Akun berhasil dibuat.');
  },
  editakun(data, formEl, id) {
    runAction(async () => {
      await api('edit_akun', { id, nama: data.nama, pass: data.pass });
      if (id === state.me.id) {
        state.me.nama = data.nama.trim();
      }
      state.edit = null;
    }, 'Akun diperbarui.');
  }
};

// Event Listener Global
document.addEventListener('click', event => {
  const target = event.target;
  const topBar = qs('.top');

  if (state.subOpen && !target.closest('.sub')) {
    state.subOpen = false;
    qs('.sub')?.classList.remove('open');
  }
  if (topBar.classList.contains('open') && (!target.closest('.top') || target === topBar)) {
    closeNav();
  }
  if (!target.closest('.who')) {
    qs('.menu')?.setAttribute('hidden', '');
  }

  const btn = target.closest('[data-act]');
  if (btn && btn.tagName !== 'INPUT') {
    ACTIONS[btn.dataset.act]?.(btn, +btn.dataset.id, btn.dataset.v, btn.dataset.s);
  }
});

// Pencarian
document.addEventListener('input', event => {
  if (event.target.dataset.act !== 'cari') {
    return;
  }
  state.kataKunci = event.target.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(async () => {
    const pos = event.target.selectionStart;
    await render();
    const searchEl = qs('[data-act=cari]');
    searchEl.focus();
    searchEl.setSelectionRange(pos, pos);
  }, 250);
});

document.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form));
  FORMS[form.dataset.form]?.(data, form, +form.dataset.id);
});

// Inisialisasi App
async function startApp() {
  try {
    state.me = (await api('session')).user;
    if (state.me) {
      state.tab = MENU[state.me.role][0][0];
    }
  } catch {}
  render();
}

if (document.readyState === 'loading') {
  addEventListener('DOMContentLoaded', startApp);
} else {
  startApp();
}

function onScroll() {
  qs('.top').classList.toggle('scrolled', scrollY > 4);
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();