// Komponen UI
function renderBadge(status) {
  return `<span class="badge ${status}">${status}</span>`;
}

function renderStatusAktif(isActive) {
  const cls = isActive ? 'Selesai' : 'Batal';
  const label = isActive ? 'Aktif' : 'Nonaktif';
  return `<span class="badge ${cls}">${label}</span>`;
}

function renderSearchInput(placeholder, ariaLabel) {
  return `
    <div class="field">
      <input type="search" data-act="cari" value="${escapeHtml(state.kataKunci)}" placeholder="${placeholder}" aria-label="${ariaLabel}">
      <i class="ri-search-line" aria-hidden="true"></i>
    </div>`;
}

function renderPasswordField(id, placeholder, attrs) {
  return `
    <div class="field">
      <input id="${id}" name="pass" type="password" placeholder="${placeholder}" ${attrs}>
      <button type="button" class="eye" data-act="eye" aria-label="Tampilkan kata sandi">
        <i class="ri-eye-off-line" aria-hidden="true"></i>
      </button>
    </div>`;
}

function renderRowActions(id, options) {
  const toggleBtn = options.toggle
    ? `<button class="btn alt ${options.aktif ? '' : 'ok'}" data-act="${options.toggle}" data-id="${id}">${options.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>`
    : '';
  const deleteBtn = options.hapus
    ? `<button class="btn" data-act="${options.hapus}" data-id="${id}">Hapus</button>`
    : '';

  return `
    <div class="acts">
      <button class="btn alt" data-act="${options.edit}" data-id="${id}">Edit</button>
      ${toggleBtn}
      ${deleteBtn}
    </div>`;
}

function formatResep(resepList) {
  if (!resepList || !resepList.length) {
    return '<span class="mute">Tidak ada resep</span>';
  }
  const items = resepList
    .map(item => `<li><strong>${escapeHtml(item.obat)}</strong> – ${escapeHtml(item.dosis)}, ${escapeHtml(item.aturan)}</li>`)
    .join('');
  return `<ul>${items}</ul>`;
}

function formatVital(vital) {
  if (!vital) {
    return '<span class="mute">Belum diisi</span>';
  }
  return `TD ${escapeHtml(vital.td)} · Nadi ${escapeHtml(vital.nadi)}/mnt · Suhu ${escapeHtml(vital.suhu)}°C · BB ${escapeHtml(vital.bb)} kg`;
}

function renderPrescriptionRow(item = {}) {
  return `
    <div class="rx">
      <input name="obat" placeholder="Nama obat" value="${escapeHtml(item.obat)}" aria-label="Nama obat">
      <div class="two">
        <input name="dosis" placeholder="Dosis, mis. 3x1" value="${escapeHtml(item.dosis)}" aria-label="Dosis">
        <input name="aturan" placeholder="Aturan pakai" value="${escapeHtml(item.aturan)}" aria-label="Aturan pakai">
      </div>
    </div>`;
}

// Kuota Harian
function renderKuotaCard(kuota) {
  const pct = kuota.max ? Math.min(100, Math.round((kuota.used / kuota.max) * 100)) : 100;
  let meterClass = '';
  let alertHtml = '';

  if (kuota.sisa === 0) {
    meterClass = 'full';
    alertHtml = '<p class="msg bad">Kuota hari ini sudah penuh. Pendaftaran dibuka kembali besok.</p>';
  } else if (kuota.sisa <= 20) {
    meterClass = 'low';
    alertHtml = `<p class="msg warn">Kuota hampir habis, sisa ${kuota.sisa} antrean.</p>`;
  }

  return `
    <section class="card">
      <div class="row">
        <h2 style="margin:0">Kuota Antrean Hari Ini</h2>
        <strong>${kuota.sisa} tersisa</strong>
      </div>
      <div class="meter ${meterClass}" role="img" aria-label="${kuota.used} dari ${kuota.max} terpakai">
        <i style="width:${pct}%"></i>
      </div>
      <p class="mute">${kuota.used} dari ${kuota.max} kuota antrean sudah terpakai <span class="dt">• <b>${formatTanggal(tanggalHariIni())}</b></span></p>
      ${alertHtml}
    </section>`;
}

// Antrean Berjalan
function renderBoardCard(board, kuota) {
  const maxWaiting = Math.max(1, ...board.list.map(item => item.menunggu));
  const estimasi = maxWaiting * 15;
  const rows = board.list.map(item => `
    <div class="r">
      <div>
        <strong>${escapeHtml(item.dokter)}</strong>
        <div class="mute">${item.menunggu} menunggu</div>
      </div>
      <span class="no">${item.sedang || '–'}</span>
    </div>`).join('');

  return `
    <section class="card aq">
      <h2>Antrean Berjalan</h2>
      <div class="meta">
        <span>Total antrean: <b>${kuota.used}/${kuota.max}</b></span>
        <span>Estimasi tunggu: <b>±${estimasi} menit</b></span>
      </div>
      <div class="bl box">
        ${rows || '<p style="padding:1rem 0;color:#9ca3af">Belum ada jadwal aktif.</p>'}
      </div>
    </section>`;
}

// Riwayat Kunjungan
function renderVisitCard(visit, showPasien) {
  const pasienRow = showPasien ? `<dt>Pasien</dt><dd>${escapeHtml(visit.pasien)}</dd>` : '';

  return `
    <article class="card">
      <div class="row">
        <h3>${formatTanggal(visit.tgl)} · ${escapeHtml(visit.jadwal?.dokter)}</h3>
        ${renderBadge(visit.status)}
      </div>
      <dl>
        ${pasienRow}
        <dt>Keluhan</dt><dd>${escapeHtml(visit.keluhan)}</dd>
        <dt>Tanda vital</dt><dd>${formatVital(visit.vital)}</dd>
        <dt>Diagnosis</dt><dd>${escapeHtml(visit.diagnosis) || '–'}</dd>
        <dt>Tindakan</dt><dd>${escapeHtml(visit.tindakan) || '–'}</dd>
        <dt>Resep</dt><dd>${formatResep(visit.resep)}</dd>
      </dl>
    </article>`;
}

// Akun Pengguna (Administrator)
function renderAccountCard(akun) {
  const isStaff = akun.role !== 'pasien';
  const isOwnAccount = akun.id === state.me.id;

  let bodyHtml;
  if (state.edit === akun.id) {
    bodyHtml = `
      <form data-form="editakun" data-id="${akun.id}">
        <label for="en" style="margin-top:1.25rem">Nama Lengkap</label>
        <div class="field">
          <input id="en" name="nama" value="${escapeHtml(akun.nama)}" required placeholder="Masukkan nama lengkap">
          <i class="ri-user-line" aria-hidden="true"></i>
        </div>
        <label for="ep">Kata Sandi Baru</label>
        ${renderPasswordField('ep', 'Kosongkan jika tidak diubah', 'minlength="6" autocomplete="new-password"')}
        <div class="acts">
          <button class="btn">Simpan</button>
          <button type="button" class="btn alt" data-act="batalEdit">Batal</button>
        </div>
      </form>`;
  } else {
    bodyHtml = renderRowActions(akun.id, {
      edit: 'editAkun',
      toggle: isStaff && !isOwnAccount ? 'toggleAkun' : null,
      aktif: akun.aktif,
      hapus: !isOwnAccount ? 'hapus' : null
    });
  }

  return `
    <article class="card">
      <div class="row">
        <h3>${escapeHtml(akun.nama)}</h3>
        ${isStaff ? renderStatusAktif(akun.aktif) : ''}
      </div>
      <p class="mute">${ROLE[akun.role]} • ${escapeHtml(akun.user)}${akun.hp ? ' • ' + escapeHtml(akun.hp) : ''}</p>
      ${bodyHtml}
    </article>`;
}

// Jadwal Praktik (Petugas)
function renderJadwalCard(jadwal) {
  const hariOptions = ['Setiap hari', ...HARI]
    .map(hari => `<option${hari === jadwal.hari ? ' selected' : ''}>${hari}</option>`)
    .join('');

  let bodyHtml;
  if (state.edit === jadwal.id) {
    bodyHtml = `
      <form data-form="editjadwal" data-id="${jadwal.id}">
        <label for="eh" style="margin-top:1.25rem">Hari</label>
        <div class="sel">
          <select id="eh" name="hari" required>${hariOptions}</select>
          <i class="ri-arrow-down-s-line" aria-hidden="true"></i>
        </div>
        <div class="two">
          <div>
            <label for="e1">Mulai</label>
            <div class="field">
              <input id="e1" name="mulai" type="time" value="${jadwal.mulai}" required>
              <i class="ri-time-line" aria-hidden="true"></i>
            </div>
          </div>
          <div>
            <label for="e2">Selesai</label>
            <div class="field">
              <input id="e2" name="selesai" type="time" value="${jadwal.selesai}" required>
              <i class="ri-time-line" aria-hidden="true"></i>
            </div>
          </div>
        </div>
        <div class="acts">
          <button class="btn">Simpan</button>
          <button type="button" class="btn alt" data-act="batalEdit">Batal</button>
        </div>
      </form>`;
  } else {
    bodyHtml = renderRowActions(jadwal.id, {
      edit: 'editJadwal',
      toggle: 'toggle',
      aktif: jadwal.aktif,
      hapus: 'hapusJadwal'
    });
  }

  return `
    <article class="card">
      <div class="row">
        <h3>${escapeHtml(jadwal.dokter)} · ${escapeHtml(jadwal.spes)}</h3>
        ${renderStatusAktif(jadwal.aktif)}
      </div>
      <p>${escapeHtml(jadwal.hari)}, ${jadwal.mulai}–${jadwal.selesai} · kuota ${jadwal.kuota}</p>
      ${bodyHtml}
    </article>`;
}

// Daftar Halaman
const PAGES = {
  // Halaman Masuk & Daftar Akun Pasien
  async auth() {
    const isRegister = state.mode === 'daftar';
    const registerFields = isRegister ? `
      <label for="nama">Nama Lengkap</label>
      <input id="nama" name="nama" required placeholder="Masukkan nama lengkap" autocomplete="name">
      <label for="hp">No. HP</label>
      <input id="hp" name="hp" type="tel" required placeholder="Masukkan nomor HP" autocomplete="tel">` : '';

    const loginOptions = isRegister ? '' : `
      <div class="row opt">
        <label class="chk"><input type="checkbox" name="ingat"> Ingat saya</label>
        <button type="button" class="link regular blue" data-act="lupa">Lupa kata sandi?</button>
      </div>`;

    return `
      <div class="auth">
        <div class="auth-h">
          <span class="brand">
            <img src="img/logo.png" alt="" width="36" height="36">
            <span>Kita<b>Sehat</b></span>
          </span>
        </div>
        <div class="auth-b">
          <section>
            <h1>${isRegister ? 'Buat Akun Pasien' : 'Masuk ke Akun Anda'}</h1>
            <form data-form="${isRegister ? 'register' : 'login'}">
              ${registerFields}
              <label for="user">Nama Pengguna</label>
              <div class="field">
                <input id="user" name="user" required placeholder="Masukkan nama pengguna" autocomplete="username">
                <i class="ri-user-line" aria-hidden="true"></i>
              </div>
              <label for="pass">Kata Sandi</label>
              ${renderPasswordField('pass', 'Masukkan kata sandi', `required minlength="3" autocomplete="${isRegister ? 'new-password' : 'current-password'}"`)}
              ${loginOptions}
              <button class="btn block">${isRegister ? 'Daftar' : 'Masuk'}</button>
            </form>
            <p class="center">
              ${isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}
              <button class="link regular blue" data-act="mode" data-v="${isRegister ? 'masuk' : 'daftar'}">${isRegister ? 'Masuk' : 'Buat akun baru'}</button>
            </p>
          </section>
        </div>
      </div>`;
  },

  // Halaman Daftar Antrean (Pasien)
  async daftar() {
    const [kuota, jadwalData, boardData, antreanData] = await Promise.all([
      api('kuota'),
      api('jadwal'),
      api('board'),
      api('antrean', {})
    ]);

    const jadwalAktif = jadwalData.list.filter(
      item => item.aktif && (item.hari === 'Setiap hari' || item.hari === hariIni())
    );
    const isPenuh = kuota.sisa === 0;
    const disabledAttr = isPenuh || !jadwalAktif.length ? 'disabled' : '';

    const jadwalOptions = jadwalAktif.length
      ? jadwalAktif.map(item => `<option value="${item.id}">${escapeHtml(item.dokter)} (${escapeHtml(item.spes)}) • ${item.mulai}-${item.selesai}</option>`).join('')
      : '<option value="">Belum ada jadwal aktif</option>';

    const myQueues = antreanData.list.map(item => {
      const highlight = item.status === 'Menunggu' || item.status === 'Diperiksa' ? 'hl' : '';
      const cancelBtn = item.status === 'Menunggu'
        ? `<button class="btn bad" data-act="batal" data-id="${item.id}" style="margin-top:.75rem">Batalkan Antrean</button>`
        : '';

      return `
        <article class="item ${highlight}">
          <div class="row">
            <span class="no">${item.nomor}</span>
            ${renderBadge(item.status)}
          </div>
          <p><strong>${escapeHtml(item.jadwal?.dokter)}</strong> · ${item.jadwal?.mulai}–${item.jadwal?.selesai}</p>
          <p class="mute">${escapeHtml(item.keluhan)}</p>
          ${cancelBtn}
        </article>`;
    }).join('');

    return `
      ${renderKuotaCard(kuota)}
      <div class="grid c2 eq">
        <section class="card">
          <h2>Ambil Nomor Antrean</h2>
          <form data-form="daftar">
            <label for="jd">Dokter & Jam Praktik</label>
            <div class="sel">
              <select id="jd" name="jadwalId" required ${disabledAttr}>${jadwalOptions}</select>
              <i class="ri-arrow-down-s-line" aria-hidden="true"></i>
            </div>
            <label for="kl">Keluhan</label>
            <textarea id="kl" name="keluhan" required maxlength="300" placeholder="Ceritakan keluhan yang Anda rasakan" ${disabledAttr}></textarea>
            <button class="btn block" ${disabledAttr}>${isPenuh ? 'Kuota Hari Ini Penuh' : 'Ambil Nomor Antrean'}</button>
            ${!jadwalAktif.length && !isPenuh ? '<p class="msg warn" style="margin-top:1rem">Belum ada dokter praktik hari ini.</p>' : ''}
          </form>
        </section>
        ${renderBoardCard(boardData, kuota)}
      </div>
      <section class="card">
        <h2>Antrean Saya</h2>
        ${myQueues || '<p class="empty">Anda belum mengambil antrean</p>'}
      </section>`;
  },

  // Halaman Riwayat Kunjungan (Pasien & Dokter)
  async riwayat() {
    const { list } = await api('antrean', { riwayat: true });
    const isStaff = state.me.role !== 'pasien';
    const keyword = state.kataKunci.toLowerCase();

    const cards = list
      .filter(item => !keyword || [item.pasien, item.diagnosis, item.keluhan, item.tindakan].join(' ').toLowerCase().includes(keyword))
      .map(item => renderVisitCard(item, isStaff))
      .join('');

    return `
      <h1>Riwayat Kunjungan</h1>
      ${isStaff ? renderSearchInput('Cari nama pasien atau diagnosis', 'Cari riwayat') : ''}
      <div class="grid c2">
        ${cards || '<p class="empty">Belum ada riwayat kunjungan</p>'}
      </div>`;
  },

  // Halaman Antrean & Verifikasi Tanda Vital (Petugas)
  async antrean() {
    const [kuota, { list }] = await Promise.all([api('kuota'), api('antrean', {})]);

    function renderAntreanItem(item) {
      const verifHtml = item.status === 'Menunggu' ? `
        <details>
          <summary>${item.terverifikasi ? 'Ubah tanda vital' : 'Verifikasi & isi tanda vital'}</summary>
          <form data-form="verif" data-id="${item.id}">
            <div class="three">
              <div><label>TD</label><input name="td" placeholder="120/80" value="${escapeHtml(item.vital?.td)}"></div>
              <div><label>Nadi</label><input name="nadi" inputmode="numeric" value="${escapeHtml(item.vital?.nadi)}"></div>
              <div><label>Suhu °C</label><input name="suhu" inputmode="decimal" value="${escapeHtml(item.vital?.suhu)}"></div>
              <div><label>BB kg</label><input name="bb" inputmode="decimal" value="${escapeHtml(item.vital?.bb)}"></div>
            </div>
            <button class="btn block">Simpan & Verifikasi</button>
          </form>
        </details>
        <button class="btn bad" data-act="batal" data-id="${item.id}">Batalkan Antrean</button>` : '';

      return `
        <article class="item st">
          <div class="row">
            <span class="no">${item.nomor}</span>
            ${renderBadge(item.status)}
          </div>
          <p><strong>${escapeHtml(item.pasien)}</strong> · ${escapeHtml(item.jadwal?.dokter)}</p>
          <p class="mute">${escapeHtml(item.keluhan)}</p>
          <p>
            ${item.terverifikasi ? '<span class="badge Selesai">Terverifikasi</span>' : '<span class="badge Menunggu">Belum diverifikasi</span>'}
            <span class="mute">${item.vital ? formatVital(item.vital) : ''}</span>
          </p>
          ${verifHtml}
        </article>`;
    }

    function renderSection(status, emptyMsg) {
      const items = list.filter(item => item.status === status);
      if (!items.length && !emptyMsg) {
        return '';
      }
      return `
        <section class="card">
          <h2>${status}</h2>
          ${items.map(renderAntreanItem).join('') || `<p class="empty">${emptyMsg}</p>`}
        </section>`;
    }

    return [
      renderKuotaCard(kuota),
      renderSection('Menunggu', 'Tidak ada antrean menunggu'),
      renderSection('Diperiksa', 'Tidak ada pasien sedang diperiksa'),
      renderSection('Selesai')
    ].join('');
  },

  // Halaman Jadwal Praktik (Petugas)
  async jadwal() {
    const [{ list }, dokterData] = await Promise.all([api('jadwal'), api('dokter')]);
    const dokterOptions = dokterData.list.map(doc => `<option value="${doc.id}">${escapeHtml(doc.nama)}</option>`).join('');
    const hariOptions = `<option>Setiap hari</option>${HARI.map(hari => `<option>${hari}</option>`).join('')}`;

    return `
      <div class="grid side">
        <section class="card">
          <h2>Tambah Jadwal Praktik</h2>
          <form data-form="jadwal">
            <label for="dk">Dokter</label>
            <div class="sel">
              <select id="dk" name="dokterId" required>${dokterOptions}</select>
              <i class="ri-arrow-down-s-line" aria-hidden="true"></i>
            </div>
            <label for="sp">Poli / Spesialisasi</label>
            <input id="sp" name="spes" required placeholder="Umum">
            <label for="hr">Hari</label>
            <div class="sel">
              <select id="hr" name="hari" required>${hariOptions}</select>
              <i class="ri-arrow-down-s-line" aria-hidden="true"></i>
            </div>
            <div class="two">
              <div>
                <label for="m1">Mulai</label>
                <div class="field">
                  <input id="m1" name="mulai" type="time" value="08:00" required>
                  <i class="ri-time-line" aria-hidden="true"></i>
                </div>
              </div>
              <div>
                <label for="m2">Selesai</label>
                <div class="field">
                  <input id="m2" name="selesai" type="time" value="12:00" required>
                  <i class="ri-time-line" aria-hidden="true"></i>
                </div>
              </div>
            </div>
            <label for="ku">Kuota Pasien</label>
            <input id="ku" name="kuota" type="number" min="1" max="${CFG.DAILY_MAX}" value="50" required>
            <button class="btn block">Simpan Jadwal</button>
          </form>
        </section>
        <div class="grid">${list.map(renderJadwalCard).join('')}</div>
      </div>`;
  },

  // Halaman Pasien Hari Ini & Input Rekam Medis (Dokter)
  async pasien() {
    const { list } = await api('antrean', {});

    const cards = list.map(item => {
      const isExamOpen = state.open === item.id && item.status === 'Diperiksa';
      let actionHtml = '';

      if (item.status === 'Menunggu') {
        actionHtml = item.terverifikasi
          ? `<button class="btn block" data-act="periksa" data-id="${item.id}">Mulai Periksa</button>`
          : '<p class="msg warn" style="margin-top:.5rem">Menunggu verifikasi petugas</p>';
      } else if (item.status === 'Diperiksa' && !isExamOpen) {
        actionHtml = `<button class="btn alt block" data-act="buka" data-id="${item.id}">Isi Rekam Medis</button>`;
      }

      const formHtml = isExamOpen ? `
        <form data-form="rekamMedis" data-id="${item.id}">
          <label>Diagnosis</label>
          <input name="diagnosis" required placeholder="Tuliskan diagnosis pasien">
          <label>Tindakan</label>
          <textarea name="tindakan" required placeholder="Tuliskan tindakan yang diberikan"></textarea>
          <label>Resep Obat</label>
          <div data-rx>${renderPrescriptionRow()}</div>
          <button type="button" class="btn alt" data-act="rx">+ Tambah Obat</button>
          <button class="btn block">Selesaikan Pemeriksaan</button>
        </form>` : '';

      return `
        <article class="card ${isExamOpen ? 'hl' : ''}">
          <div class="row">
            <span class="no">${item.nomor}</span>
            ${renderBadge(item.status)}
          </div>
          <p><strong>${escapeHtml(item.pasien)}</strong></p>
          <dl>
            <dt>Keluhan</dt><dd>${escapeHtml(item.keluhan)}</dd>
            <dt>Tanda vital</dt><dd>${formatVital(item.vital)}</dd>
          </dl>
          ${actionHtml}
          ${formHtml}
        </article>`;
    }).join('');

    return `
      <h1>Pasien Hari Ini</h1>
      <div class="grid c2">
        ${cards || '<p class="empty">Belum ada pasien untuk jadwal Anda hari ini.</p>'}
      </div>`;
  },

  // Halaman Kuota Antrean (Administrator)
  async kuota() {
    const kuota = await api('kuota');
    return `
      ${renderKuotaCard(kuota)}
      <section class="card">
        <h2>Atur Kuota Harian</h2>
        <form data-form="kuota">
          <label for="mx">Maksimal Antrean per Hari</label>
          <input id="mx" name="max" type="number" min="0" max="500" required value="${kuota.max}">
          <div class="acts">
            <button class="btn">Simpan</button>
          </div>
        </form>
      </section>`;
  },

  // Halaman Kelola Akun (Administrator)
  async akun() {
    const { list } = await api('akun', { tipe: state.akunTab });
    const keyword = state.kataKunci.toLowerCase();

    if (state.akunTab === 'pasien') {
      const filtered = list.filter(
        akun => !keyword || [akun.nama, akun.user, akun.hp].join(' ').toLowerCase().includes(keyword)
      );
      return `
        ${renderSearchInput('Cari nama, username, atau nomor HP', 'Cari pasien')}
        <div class="grid c2">
          ${filtered.map(renderAccountCard).join('') || '<p class="empty">Tidak ada akun pasien</p>'}
        </div>`;
    }

    const roleOptions = ['dokter', 'petugas', 'administrator']
      .map(role => `<option value="${role}">${ROLE[role]}</option>`)
      .join('');

    return `
      <div class="grid side">
        <section class="card">
          <h2>Tambah Akun</h2>
          <form data-form="akun">
            <label for="rl">Peran</label>
            <div class="sel">
              <select id="rl" name="role" required>${roleOptions}</select>
              <i class="ri-arrow-down-s-line" aria-hidden="true"></i>
            </div>
            <label for="an">Nama Lengkap</label>
            <input id="an" name="nama" required placeholder="Masukkan nama lengkap" autocomplete="off">
            <label for="au">Nama Pengguna</label>
            <input id="au" name="user" required placeholder="Masukkan nama pengguna" autocomplete="off">
            <label for="ap">Kata Sandi Awal</label>
            ${renderPasswordField('ap', 'Masukkan kata sandi awal', 'required minlength="6" autocomplete="new-password"')}
            <button class="btn block">Simpan Akun</button>
          </form>
        </section>
        <div class="grid">${list.map(renderAccountCard).join('')}</div>
      </div>`;
  }
};

function renderPage(tabName) {
  const pageFn = PAGES[tabName];
  if (!pageFn) {
    return Promise.resolve('<p class="empty">Halaman tidak ditemukan.</p>');
  }
  return pageFn();
}