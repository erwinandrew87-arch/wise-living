import { openBreathingAnchor } from './hero-canvas.js';
import {
  renderGoalRingSvg,
  renderEqRadarSvg,
  renderDiscSortedBarsSvg,
  renderLocNormalizedBars,
  renderLocBarsSvg,
  renderMoodSparklineSvg,
  renderIqSpatialFigure
} from './charts.js';
import { downloadReportPdf, printReportDocument } from './pdf.js';
import { createAdminController } from './admin.js';

const appEl = document.querySelector('#app');
const modalRoot = document.querySelector('#modal-root');
const toastRoot = document.querySelector('#toast-root');

let state = {
  me: null,
  meta: null,
  cleanupHero: null,
  iqTimer: null,
  pendingRoute: null
};

const REPORT_NAMES = {
  natural: 'Gambaran Alami (DISC & Pusat Kesadaran)',
  loc: 'Kesadaran Diri',
  eq: 'Kecerdasan Emosional',
  iq: 'Kapasitas Nalar',
  dass: 'Kinerja Mental'
};

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatDate(iso) {
  return (
    new Date(iso).toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      dateStyle: 'medium',
      timeStyle: 'short'
    }) + ' WIB'
  );
}

function todayJakarta() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

function describeResult(row) {
  const r = row.result;
  if (row.kind === 'natural') {
    const d1 = r.disc?.scores?.[0];
    const d2 = r.disc?.scores?.[1];
    const arch = r.interpretation?.archetype || 'Profil Gambaran Alami';
    return `${d1?.colorName || ''}/${d1?.letter || ''}–${d2?.colorName || ''}/${d2?.letter || ''} · ${arch}`;
  }
  if (row.kind === 'eq') return `Skor ${r.total} / 80`;
  if (row.kind === 'iq') return `${r.total} / 32 benar · ${r.category}`;
  if (row.kind === 'dass') return r.scores.map((s) => `${s.name} ${s.score} (${s.level})`).join(' · ');
  return row.version === 'loc-ipc-v2'
    ? `I ${r.i_score ?? r.iScore} · P ${r.p_score ?? r.pScore} · C ${r.c_score ?? r.cScore}`
    : `Versi lama · ${r.score} / 100`;
}

function buildResumeText(rows) {
  if (!rows.length) {
    return 'Mulailah dengan tes yang sudah diaktifkan. Ringkasan perkembangan Anda akan muncul otomatis di sini.';
  }
  const latest = Object.fromEntries(Object.keys(REPORT_NAMES).map((k) => [k, rows.find((r) => r.kind === k)]));
  const lines = Object.entries(latest)
    .filter(([, row]) => row)
    .map(([k, row]) => `${REPORT_NAMES[k]}: ${describeResult(row)}.`);
  if (latest.natural?.result?.interpretation) {
    lines.push(latest.natural.result.interpretation.combinationSummary);
  }
  if (latest.eq) {
    const scores = latest.eq.result.scores;
    const max = Math.max(...scores.map((s) => s.score));
    const min = Math.min(...scores.map((s) => s.score));
    if (max === min) {
      lines.push('Kelima pilar EQ memiliki skor yang seimbang.');
    } else {
      lines.push(
        `Kekuatan EQ menonjol pada ${scores.filter((s) => s.score === max).map((s) => s.name).join(', ')}, sedangkan ${scores.filter((s) => s.score === min).map((s) => s.name).join(', ')} dapat menjadi fokus latihan berikutnya.`
      );
    }
  }
  return lines.join('\n\n');
}

async function api(path, body) {
  const res = await fetch(
    path,
    body === undefined
      ? { cache: 'no-store' }
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        }
  );
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error('Layanan belum dapat dihubungi.');
  }
  if (!res.ok) throw new Error(data.error || 'Permintaan gagal diproses.');
  return data;
}

function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  toastRoot.append(el);
  setTimeout(() => el.remove(), 4200);
}

function decoratePasswords(root = document) {
  root.querySelectorAll('input[type="password"]').forEach((input) => {
    if (input.closest('.password-wrap')) return;
    const wrap = document.createElement('div');
    wrap.className = 'password-wrap';
    input.before(wrap);
    wrap.append(input);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'password-eye';
    btn.setAttribute('aria-label', 'Tampilkan password');
    btn.innerHTML = '👁';
    btn.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? '🙈' : '👁';
    });
    wrap.append(btn);
  });
}

function closeModal() {
  modalRoot.innerHTML = '';
}

function openModal({ title, eyebrow = '', body, wide = false }) {
  modalRoot.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-card ${wide ? 'wide' : ''}">
        <div class="modal-top">
          <div>
            ${eyebrow ? `<span class="eyebrow">${esc(eyebrow)}</span>` : ''}
            <h2 style="margin:4px 0 0">${esc(title)}</h2>
          </div>
          <button class="modal-close" id="modal-x" aria-label="Tutup">×</button>
        </div>
        ${body}
      </div>
    </div>
  `;
  decoratePasswords(modalRoot);
  modalRoot.querySelector('#modal-x')?.addEventListener('click', closeModal);
  modalRoot.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-backdrop')) closeModal();
  });
}

function confirmDialog({ title, message, confirmLabel = 'Lanjutkan', cancelLabel = 'Batal' }) {
  return new Promise((resolve) => {
    openModal({
      title,
      body: `
        <p class="muted" style="line-height:1.7">${esc(message)}</p>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px">
          <button class="btn" id="confirm-no">${esc(cancelLabel)}</button>
          <button class="btn primary" id="confirm-yes">${esc(confirmLabel)}</button>
        </div>
      `
    });
    modalRoot.querySelector('#confirm-no')?.addEventListener('click', () => {
      closeModal();
      resolve(false);
    });
    modalRoot.querySelector('#confirm-yes')?.addEventListener('click', () => {
      closeModal();
      resolve(true);
    });
  });
}

function clearTimers() {
  if (state.cleanupHero) {
    state.cleanupHero();
    state.cleanupHero = null;
  }
  if (state.iqTimer) {
    clearInterval(state.iqTimer);
    state.iqTimer = null;
  }
}

function canModule(key) {
  if (!state.me?.user?.active) return false;
  if (key === 'natural') return state.me.user.modules.includes('natural') || state.me.user.modules.includes('loc');
  return state.me.user.modules.includes(key);
}

function renderShell(contentHtml, activeTab = 'home') {
  clearTimers();
  const me = state.me;
  const firstName = (me?.user?.name || 'Akun').split(' ')[0];
  const initials = (me?.user?.name || 'WL').trim().slice(0, 2).toUpperCase();

  const navItems = [
    { id: 'home', label: 'Beranda', icon: '⌂' },
    { id: 'mapping', label: 'Kenali Diri', icon: '◎' },
    { id: 'journey', label: 'Perjalanan', icon: '✦' },
    { id: 'results', label: 'Laporan', icon: '▤' }
  ];
  if (me?.admin) navItems.push({ id: 'admin', label: 'Admin & Konselor', icon: '⚙' });

  appEl.innerHTML = `
    <div class="app-shell">
      <div class="spectrum-bar"></div>
      <header class="app-topbar">
        <a href="#" id="brand-home" class="brand-lockup" aria-label="Wise Living Beranda">
          <img src="/assets/wise-living-logo.jpeg" alt="Wise Living" class="brand-logo">
        </a>
        <nav class="nav-pills" aria-label="Menu utama">
          ${navItems
            .map(
              (item) => `
            <button class="nav-pill ${activeTab === item.id ? 'active' : ''}" data-nav="${item.id}">
              <span aria-hidden="true">${item.icon}</span> ${item.label}
            </button>`
            )
            .join('')}
        </nav>
        <div class="topbar-right">
          <button class="btn sm ghost no-print" id="btn-breath-top" title="Latihan Jeda Napas">🌿 Jeda Napas</button>
          <details class="user-chip">
            <summary>
              <span class="avatar-dot">${esc(initials)}</span>
              <span>${esc(firstName)}</span>
            </summary>
            <div class="user-menu-dropdown">
              <div style="padding:8px 12px;border-bottom:1px solid var(--border);margin-bottom:6px">
                <strong style="font-size:13px">${esc(me?.user?.name || me?.email)}</strong>
                <div class="muted" style="font-size:11.5px">${esc(me?.email || '')}</div>
              </div>
              <button id="menu-change-pw">Ganti Password</button>
              <button id="menu-progress">Laporan Perkembangan</button>
              ${me?.admin ? '<button id="menu-admin">Panel Admin & Konselor</button>' : ''}
              <button id="menu-logout" style="color:var(--rose)">Keluar</button>
            </div>
          </details>
        </div>
      </header>
      <main class="app-main">${contentHtml}</main>
      <nav class="mobile-bottom-nav" aria-label="Navigasi seluler">
        ${navItems
          .slice(0, 4)
          .map(
            (item) => `
          <button class="${activeTab === item.id ? 'active' : ''}" data-nav="${item.id}">
            <span>${item.icon}</span>
            <span>${item.label}</span>
          </button>`
          )
          .join('')}
      </nav>
    </div>
  `;

  document.querySelector('#brand-home')?.addEventListener('click', (e) => {
    e.preventDefault();
    navigate('home');
  });
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.nav));
  });
  document.querySelector('#btn-breath-top')?.addEventListener('click', () => openBreathingAnchor());
  document.querySelector('#menu-change-pw')?.addEventListener('click', openChangePasswordModal);
  document.querySelector('#menu-progress')?.addEventListener('click', () => renderProgressReport());
  document.querySelector('#menu-admin')?.addEventListener('click', () => navigate('admin'));
  document.querySelector('#menu-logout')?.addEventListener('click', async () => {
    await api('/api/auth/logout', {});
    state.me = null;
    toast('Anda telah keluar dari sesi.');
    renderLanding();
  });
}

// ---------- LANDING & AUTH ----------

function renderLanding() {
  clearTimers();
  const pillars = [
    {
      id: 'kenali',
      label: 'Kenali\nDiri Anda',
      color: '#0284C7',
      desc: 'Kenali Diri Anda — Memetakan gambaran alami dan kesadaran diri sebagai fondasi bertumbuh.',
      icon: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 0 0-6 6c0 2.5 1.5 4 2 6v2h8v-2c.5-2 2-3.5 2-6a6 6 0 0 0-6-6Z"/><circle cx="12" cy="9" r="2"/></svg>'
    },
    {
      id: 'talenta',
      label: 'Kembangkan\nTalenta Anda',
      color: '#F59E0B',
      desc: 'Kembangkan Talenta Anda — Menggali potensi nalar, pola belajar, dan kekuatan alami Anda.',
      icon: '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3 6.2 20.4l1.1-6.5L2.6 9.3l6.5-.9L12 2.5Z"/></svg>'
    },
    {
      id: 'tujuan',
      label: 'Capai\nTujuan Anda',
      color: '#7C3AED',
      desc: 'Capai Tujuan Anda — Merumuskan langkah kecil, target jangka pendek, dan rencana hidup nyata.',
      icon: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 20h16"/><path d="M6 16v-3m6 3v-6m6 6V7"/><path d="m6 10 5-4 4 2 4-4"/></svg>'
    },
    {
      id: 'bahagia',
      label: 'Hidup\nLebih Bahagia',
      color: '#E11D48',
      desc: 'Hidup Lebih Bahagia — Merawat kecerdasan emosional dan kondisi mental yang sehat.',
      icon: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20.5s-7.5-4.7-7.5-10.3A4.5 4.5 0 0 1 12 6.8a4.5 4.5 0 0 1 7.5 3.4c0 5.6-7.5 10.3-7.5 10.3Z"/></svg>'
    },
    {
      id: 'seimbang',
      label: 'Seimbangkan\nHidup Anda',
      color: '#16A34A',
      desc: 'Seimbangkan Hidup Anda — Memantau ritme suasana hati, kebiasaan, dan evaluasi 7 hari.',
      icon: '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M12 3c2 3.2 2.8 6 2 8.5-.8 2.5-3.2 2.5-4 0C9.2 9 10 6.2 12 3Zm-6.5 5.5c3.2.8 5.4 2.4 6.1 4.6-2.5.9-5-.2-6.1-4.6Zm13 0c-1.1 4.4-3.6 5.5-6.1 4.6.7-2.2 2.9-3.8 6.1-4.6ZM4 16c4 0 6.5 1.1 8 3-2.5 1-5.8.2-8-3Zm16 0c-2.2 3.2-5.5 4-8 3 1.5-1.9 4-3 8-3Z"/></svg>'
    },
    {
      id: 'bersama',
      label: 'Tumbuh\nBersama',
      color: '#0F172A',
      desc: 'Tumbuh Bersama — Diskusi terarah dan pendampingan privat bersama konselor Help Center.',
      icon: '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><circle cx="12" cy="7.5" r="2.8"/><path d="M7.5 18c0-2.5 2-4.2 4.5-4.2s4.5 1.7 4.5 4.2v1h-9v-1Z"/><circle cx="5.5" cy="9.5" r="2.1"/><path d="M2 18.5c0-1.9 1.4-3.2 3.3-3.2.9 0 1.6.3 2.1.7-.7 1-.9 2.1-.9 3v.5H2v-1Z"/><circle cx="18.5" cy="9.5" r="2.1"/><path d="M22 18.5v1h-4.5V19c0-.9-.2-2-.9-3 .5-.4 1.2-.7 2.1-.7 1.9 0 3.3 1.3 3.3 3.2Z"/></svg>'
    }
  ];

  const silhouetteSvg = `
    <svg viewBox="0 0 200 220" aria-hidden="true">
      <circle cx="85" cy="52" r="22"/><path d="M35 215c2-52 22-82 50-82s48 30 50 82H35Z"/>
      <circle cx="142" cy="72" r="18"/><path d="M104 215c2-42 16-66 38-66s36 24 38 66h-76Z"/>
    </svg>
  `;

  appEl.innerHTML = `
    <div class="landing-shell">
      <div class="spectrum-bar"></div>
      <header class="landing-header">
        <div class="brand-lockup">
          <img src="/assets/wise-living-logo.jpeg" alt="Wise Living" class="brand-logo">
        </div>
        <div class="landing-nav-actions">
          <button class="btn ghost sm" id="landing-breath">🌿 Jeda Napas</button>
          <button class="btn primary sm" id="landing-login-btn">Masuk ke Akun Saya</button>
        </div>
      </header>

      <section class="wise-hero-banner">
        <svg class="hero-wave-bg" viewBox="0 0 1440 620" preserveAspectRatio="none" aria-hidden="true">
          <g class="hero-wave-layer">
            <path d="M-80,140 C260,40 480,240 860,120 C1150,30 1320,160 1520,80 L1520,340 C1280,240 1050,360 720,250 C400,150 180,290 -80,220 Z" fill="#ffffff" opacity="0.38"/>
            <path d="M-60,360 C240,260 540,470 920,330 C1180,235 1350,320 1520,260 L1520,560 L-60,560 Z" fill="#ffffff" opacity="0.28"/>
            <path d="M-60,240 C300,320 560,160 980,270 C1220,330 1380,220 1520,250" fill="none" stroke="#ffffff" stroke-width="22" opacity="0.26"/>
          </g>
        </svg>

        <div class="hero-silhouettes" aria-hidden="true">
          <div class="hero-silhouette-left">${silhouetteSvg}</div>
          <div class="hero-silhouette-right">${silhouetteSvg}</div>
        </div>

        <div class="hero-banner-inner anim-enter">
          <h1 class="wise-hero-heading">Temukan Potensi Diri Anda</h1>
          <p class="wise-hero-sub">Kembangkan Talenta, Raih Kehidupan yang Lebih Baik.</p>

          <div class="hero-phone-wrap">
            <div class="hero-phone-landscape">
              <img src="/assets/wise-hero-screen.jpg" alt="Wise Living — Life with purpose, Find your potential, We help you solve it" class="hero-phone-screen-img">
            </div>
          </div>
        </div>

        <div class="hero-pillars-bar">
          <div class="hero-pillars-grid">
            ${pillars
              .map(
                (p, idx) => `
              <button class="pillar-item ${idx === 0 ? 'active' : ''}" data-pillar="${idx}">
                <span class="pillar-circle" style="background:${p.color}">${p.icon}</span>
                <span class="pillar-label">${esc(p.label).replace('\n', '<br>')}</span>
              </button>`
              )
              .join('')}
          </div>
          <div class="pillar-hint-banner" id="pillar-hint-banner">
            <span id="pillar-hint-text">${esc(pillars[0].desc)}</span>
          </div>
          <div style="margin-top:16px">
            <button class="btn primary" id="hero-start-btn" style="padding:13px 28px;font-size:15px">Masuk ke Akun Saya →</button>
          </div>
        </div>
      </section>

      <footer class="landing-footer">
        <span>© 2026 Wise Living · Kenali Diri Anda. Ciptakan Hidup yang Bijaksana.</span>
        <div style="display:flex;gap:14px;align-items:center">
          <button class="btn sm ghost" id="footer-admin-btn">Akses Admin / Konselor</button>
        </div>
      </footer>
    </div>
  `;

  document.querySelectorAll('[data-pillar]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-pillar]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelector('#pillar-hint-text').textContent = pillars[Number(btn.dataset.pillar)].desc;
    });
  });

  document.querySelector('#landing-breath')?.addEventListener('click', () => openBreathingAnchor());
  document.querySelector('#landing-login-btn')?.addEventListener('click', () => {
    state.pendingRoute = null;
    openAuthModal('user');
  });
  document.querySelector('#hero-start-btn')?.addEventListener('click', () => {
    state.pendingRoute = null;
    openAuthModal('user');
  });
  document.querySelector('#footer-admin-btn')?.addEventListener('click', () => {
    state.pendingRoute = null;
    openAuthModal('admin');
  });
}

async function loginAsDemo(role) {
  try {
    await api('/api/auth/demo', { role });
    state.me = await api('/api/me');
    closeModal();
    toast(`Masuk ke Mode Demo (${state.me.user?.name || role}).`, 'success');
    if (role === 'peserta' && state.pendingRoute === 'natural') {
      state.pendingRoute = null;
      return renderNaturalMapping();
    }
    if (role === 'peserta' && state.pendingRoute === 'ability') {
      state.pendingRoute = null;
      return renderAbilityMapping();
    }
    state.pendingRoute = null;
    navigate(role === 'peserta' ? 'home' : 'admin');
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openAuthModal(roleHint = 'user') {
  const isAdminHint = roleHint === 'admin';
  openModal({
    eyebrow: isAdminHint ? 'Akses Pengelola & Konselor' : 'Masuk ke Akun Peserta',
    title: isAdminHint ? 'Masuk Admin / Konselor' : 'Masuk ke Akun Saya',
    body: `
      <p class="muted" style="font-size:13.5px;margin:4px 0 16px;line-height:1.65">
        ${
          isAdminHint
            ? 'Masukkan username dan password akun Admin atau Konselor Wise Living.'
            : 'Gunakan username dan password awal yang diberikan oleh admin. Setelah masuk, Anda dapat mengganti password melalui menu akun. Jika lupa, ajukan reset password ke admin.'
        }
      </p>
      <div id="auth-tab-body"></div>
      ${
        state.meta?.demoEnabled
          ? `
        <details class="demo-box">
          <summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--muted)">Mode Uji Coba Cepat (Demo)</summary>
          <p class="muted" style="font-size:12px;margin:6px 0 0">Untuk pengujian sistem tanpa mengetik password:</p>
          <div class="demo-btn-grid">
            <button class="btn sm" type="button" id="demo-peserta">Peserta Demo</button>
            <button class="btn sm" type="button" id="demo-konselor">Konselor</button>
            <button class="btn sm" type="button" id="demo-admin">Superadmin</button>
          </div>
        </details>`
          : ''
      }
    `
  });

  const bodyEl = modalRoot.querySelector('#auth-tab-body');

  const showLoginForm = () => {
    bodyEl.innerHTML = `
      <form id="login-form">
        <label class="form-label">Username atau Email<input class="field" name="username" autocomplete="username" required placeholder="${isAdminHint ? 'admin atau konselor' : 'Masukkan username dari admin'}"></label>
        <label class="form-label">Password<input class="field" type="password" name="password" autocomplete="current-password" required placeholder="Masukkan password Anda"></label>
        <button class="btn primary" type="submit" style="width:100%">Masuk</button>
      </form>
      <div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center">
        <span class="muted" style="font-size:12px">Lupa password? Admin dapat membantu reset.</span>
        <button class="btn sm ghost" type="button" id="btn-forgot">Minta Reset Password</button>
      </div>
    `;
    decoratePasswords(bodyEl);
    bodyEl.querySelector('#login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      const btn = f.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        await api('/api/auth/login', { username: f.elements.username.value, password: f.elements.password.value });
        state.me = await api('/api/me');
        closeModal();
        toast(`Selamat datang, ${state.me.user?.name || state.me.email}!`, 'success');
        if (!state.me.admin && state.pendingRoute === 'natural') {
          state.pendingRoute = null;
          return renderNaturalMapping();
        }
        if (!state.me.admin && state.pendingRoute === 'ability') {
          state.pendingRoute = null;
          return renderAbilityMapping();
        }
        state.pendingRoute = null;
        navigate(state.me.admin ? 'admin' : 'home');
      } catch (err) {
        toast(err.message, 'error');
        btn.disabled = false;
      }
    });
    bodyEl.querySelector('#btn-forgot')?.addEventListener('click', showForgotForm);
  };

  const showForgotForm = () => {
    bodyEl.innerHTML = `
      <p class="muted" style="font-size:13.5px;margin-top:0">Masukkan username Anda. Permintaan pemulihan akan dikirim ke panel admin untuk verifikasi dan pembuatan password baru.</p>
      <form id="forgot-form">
        <label class="form-label">Username<input class="field" name="username" required placeholder="Username Anda"></label>
        <div style="display:flex;gap:10px">
          <button class="btn" type="button" id="back-to-login">← Kembali</button>
          <button class="btn primary" type="submit" style="flex:1">Kirim Permintaan ke Admin</button>
        </div>
      </form>
    `;
    bodyEl.querySelector('#back-to-login')?.addEventListener('click', showLoginForm);
    bodyEl.querySelector('#forgot-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/auth/forgot', { username: e.currentTarget.elements.username.value });
        toast(res.message, 'success');
        showLoginForm();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  };

  modalRoot.querySelector('#demo-peserta')?.addEventListener('click', () => loginAsDemo('peserta'));
  modalRoot.querySelector('#demo-konselor')?.addEventListener('click', () => loginAsDemo('konselor'));
  modalRoot.querySelector('#demo-admin')?.addEventListener('click', () => loginAsDemo('admin'));

  showLoginForm();
}

function openChangePasswordModal() {
  openModal({
    title: 'Ganti Password',
    body: `
      <p class="muted" style="font-size:13.5px">Gunakan 8–128 karakter. Setelah tersimpan, Anda perlu masuk kembali.</p>
      <form id="change-pw-form">
        <label class="form-label">Password Saat Ini<input class="field" type="password" name="current" required></label>
        <label class="form-label">Password Baru<input class="field" type="password" name="password" minlength="8" maxlength="128" required></label>
        <label class="form-label">Ulangi Password Baru<input class="field" type="password" name="confirm" required></label>
        <button class="btn primary" type="submit" style="width:100%">Simpan Password Baru</button>
      </form>
    `
  });
  const form = modalRoot.querySelector('#change-pw-form');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.elements.password.value !== form.elements.confirm.value) {
      return toast('Pengulangan password belum sama.', 'error');
    }
    try {
      await api('/api/auth/change', { current: form.elements.current.value, password: form.elements.password.value });
      state.me = null;
      closeModal();
      toast('Password berhasil diubah. Silakan masuk kembali.', 'success');
      renderLanding();
      openAuthModal('login');
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

// ---------- PARTICIPANT DASHBOARD ----------

async function renderHome() {
  const [r, j] = await Promise.all([api('/api/report'), api('/api/journey')]);
  const ready = ['natural', 'iq', 'eq'].filter((k) => canModule(k));
  const doneCount = ready.filter((k) => r.rows.some((row) => row.kind === k)).length;
  const activeGoals = r.goals.filter((g) => !g.done);
  const doneGoals = r.goals.filter((g) => g.done).length;
  const goalPct = r.goals.length ? Math.round((doneGoals / r.goals.length) * 100) : 0;
  const discussed = j.cases.some((c) => c.status === 'Selesai');
  const latestCase = j.cases[0];
  const latestEq = r.rows.find((row) => row.kind === 'eq');

  let next = {
    title: 'Mulai kenali potensi diri Anda',
    text: 'Pilih salah satu tes pemetaan yang tersedia untuk memahami kekuatan dan kesadaran diri Anda.',
    btn: 'Buka Pemetaan Diri',
    action: () => navigate('mapping'),
    stage: 0
  };
  if (ready.length && doneCount < ready.length) {
    const missing = ready.find((k) => !r.rows.some((row) => row.kind === k));
    next = {
      title: doneCount ? 'Lengkapi gambaran profil diri Anda' : 'Mulai dari asesmen pertama',
      text: `Modul ${REPORT_NAMES[missing] || missing} siap dikerjakan. Jawab dengan tenang dan sesuai kondisi diri Anda.`,
      btn: 'Buka Tes Tersedia',
      action: () => navigate('mapping'),
      stage: 0
    };
  } else if (r.rows.length && !discussed && !j.cases.length) {
    next = {
      title: 'Bahas hasil bersama konselor',
      text: 'Hasil asesmen Anda sudah tercatat. Konselor Help Center dapat membantu Anda memaknai hasil dan menentukan fokus langkah.',
      btn: 'Buka Help Center',
      action: () => navigate('journey', { stage: 1 }),
      stage: 1
    };
  } else if (!activeGoals.length) {
    next = {
      title: 'Tentukan satu tujuan kecil berikutnya',
      text: 'Tuliskan hal yang ingin Anda capai minggu ini beserta langkah pertamanya.',
      btn: 'Tulis Tujuan Saya',
      action: () => navigate('journey', { stage: 2 }),
      stage: 2
    };
  } else {
    next = {
      title: 'Catat langkah kecil hari ini',
      text: `Tujuan aktif: "${activeGoals[0].title}". Luangkan 2 menit untuk refleksi progres dan suasana hati Anda.`,
      btn: 'Check-in Harian',
      action: () => navigate('journey', { stage: 3 }),
      stage: 3
    };
  }

  const roadmapSteps = [
    {
      title: 'Kenali Diri',
      badge: `${doneCount}/${ready.length} tes selesai`,
      body: 'Kerjakan asesmen yang tersedia untuk memetakan kesadaran, nalar, emosi, dan kondisi mental.',
      actionLabel: 'Buka Pemetaan Diri',
      onClick: () => navigate('mapping'),
      progress: ready.length ? Math.round((doneCount / ready.length) * 100) : 0
    },
    {
      title: 'Bahas Bersama Konselor',
      badge: discussed ? 'Selesai' : j.cases.length ? `${j.cases.length} percakapan` : 'Belum ada sesi',
      body: 'Bagikan hasil tes dan tujuan secara terarah untuk berdiskusi bersama konselor Help Center.',
      actionLabel: 'Buka Help Center',
      onClick: () => navigate('journey', { stage: 1 })
    },
    {
      title: 'Capai Tujuan',
      badge: r.goals.length ? `${doneGoals}/${r.goals.length} tercapai` : 'Mulai menulis',
      body: 'Tetapkan target nyata, alasan pribadi, dan langkah kecil agar pertumbuhan terukur.',
      actionLabel: 'Kelola Tujuan',
      onClick: () => navigate('journey', { stage: 2 })
    },
    {
      title: 'Langkah Harian & Evaluasi',
      badge: j.daily.length ? `${j.daily.length} catatan` : 'Mulai catatan',
      body: 'Pantau tren suasana hati 7 hari terakhir serta tinjau evaluasi berkala.',
      actionLabel: 'Tulis Catatan Harian',
      onClick: () => navigate('journey', { stage: 3 })
    }
  ];

  renderShell(
    `
    <div class="anim-enter">
      <div style="margin-bottom:20px">
        <span class="eyebrow">Dashboard Pertumbuhan Pribadi</span>
        <h1 style="margin:6px 0 4px;font-size:clamp(26px,3.4vw,36px)">Halo, ${esc(state.me.user.name.split(' ')[0])}!</h1>
        <p class="muted" style="margin:0">Mari lanjutkan perjalanan mengenal diri dan bertumbuh secara bijaksana.</p>
      </div>

      <section class="spotlight-card">
        <div>
          <span class="eyebrow">Langkah Berikutnya yang Disarankan</span>
          <h2>${esc(next.title)}</h2>
          <p>${esc(next.text)}</p>
        </div>
        <button class="btn" id="spotlight-cta">${esc(next.btn)} →</button>
      </section>

      <section class="card" style="margin-bottom:24px">
        <span class="eyebrow">Kenali Diri & Potensi</span>
        <h2 style="margin:6px 0 4px">Pilih Jalur Asesmen Anda</h2>
        <p class="muted" style="margin:0 0 18px">Silakan pilih salah satu dari dua jalur pemetaan diri di bawah ini.</p>
        <div class="report-cards-grid">
          <article class="option-choice-card" style="--card-accent:#0891B2;padding:22px">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px">
                <strong style="font-size:17px;color:var(--navy)">1. Tes Gambaran Alami yang Dimiliki</strong>
                <span class="pill">52 Pernyataan</span>
              </div>
              <p class="muted" style="font-size:13.5px;margin:0 0 14px">Pemetaan gaya perilaku alami dan pusat kesadaran diri dalam satu rangkaian tes.</p>
            </div>
            <button class="btn primary sm" id="home-opt-natural">Buka Tes Gambaran Alami →</button>
          </article>
          <article class="option-choice-card" style="--card-accent:#4F46E5;padding:22px">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px">
                <strong style="font-size:17px;color:var(--navy)">2. Tes Kemampuan yang Dimiliki</strong>
                <span class="pill">4 Modul Tes</span>
              </div>
              <p class="muted" style="font-size:13.5px;margin:0 0 14px">Tes Kemampuan Intelektual, Emosional, Spiritual, dan Pencarian Tujuan Hidup.</p>
            </div>
            <button class="btn primary sm" id="home-opt-ability">Buka Tes Kemampuan →</button>
          </article>
        </div>
      </section>

      <section class="kpi-grid">
        <div class="kpi-card">
          <span class="muted">Asesmen Selesai</span>
          <b>${new Set(r.rows.map((x) => x.kind)).size} <small>/ ${ready.length || 4} aktif</small></b>
          <small>${r.rows.length} total riwayat tercatat</small>
        </div>
        <div class="kpi-card">
          <span class="muted">Tujuan Berjalan</span>
          <b>${activeGoals.length}</b>
          <small>${doneGoals} tujuan telah tercapai</small>
        </div>
        <div class="kpi-card">
          <span class="muted">Catatan Harian</span>
          <b>${j.daily.length}</b>
          <small>${j.daily[0] ? 'Terakhir: ' + esc(j.daily[0].day) : 'Belum ada catatan'}</small>
        </div>
        <div class="kpi-card">
          <span class="muted">Pendampingan</span>
          <b>${j.cases.length}</b>
          <small>${latestCase ? esc(latestCase.status) : 'Belum ada percakapan'}</small>
        </div>
      </section>

      <div class="dashboard-grid">
        <div style="display:grid;gap:20px">
          <div class="card">
            <h2 style="margin:0 0 14px">Peta Langkah Saya</h2>
            <div class="roadmap-list">
              ${roadmapSteps
                .map(
                  (s, i) => `
                <details class="roadmap-step" ${i === next.stage ? 'open' : ''}>
                  <summary>
                    <span class="step-badge">${i + 1}</span>
                    <span style="flex:1">${esc(s.title)}</span>
                    <span class="pill info">${esc(s.badge)}</span>
                  </summary>
                  <div class="roadmap-body">
                    <p class="muted" style="margin:0 0 12px">${esc(s.body)}</p>
                    ${
                      s.progress !== undefined
                        ? `<div class="progress-track"><div class="progress-fill" style="width:${s.progress}%"></div></div>`
                        : ''
                    }
                    <button class="btn sm primary" data-step-go="${i}">${esc(s.actionLabel)}</button>
                  </div>
                </details>`
                )
                .join('')}
            </div>
          </div>

          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
              <h2 style="margin:0">Hasil Asesmen Terbaru</h2>
              <button class="btn sm" id="home-all-results">Lihat Semua</button>
            </div>
            ${
              r.rows.length
                ? r.rows
                    .slice(0, 3)
                    .map(
                      (row, idx) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 0;border-bottom:1px solid var(--border)">
                    <div>
                      <strong>${esc(REPORT_NAMES[row.kind] || row.kind)}</strong>
                      <div style="font-size:14px;color:var(--navy)">${esc(describeResult(row))}</div>
                      <small class="muted">${formatDate(row.created)}</small>
                    </div>
                    <button class="btn sm" data-home-print="${idx}">Lihat Laporan</button>
                  </div>`
                    )
                    .join('')
                : '<p class="muted">Hasil tes Anda akan muncul di sini setelah Anda menyelesaikan asesmen pertama.</p>'
            }
          </div>
        </div>

        <aside style="display:grid;gap:18px">
          <div class="card" style="text-align:center">
            <span class="eyebrow">Progres Tujuan</span>
            <div style="margin:16px 0 8px">${renderGoalRingSvg(goalPct, 146)}</div>
            <p class="muted" style="margin:0;font-size:13.5px">${doneGoals} dari ${r.goals.length} target selesai</p>
            <button class="btn sm" id="aside-goals-btn" style="margin-top:14px;width:100%">Buka Goal Planner</button>
          </div>

          ${
            latestEq
              ? `
            <div class="card">
              <span class="eyebrow">Spektrum EQ Terbaru</span>
              <h3 style="margin:6px 0 8px">5 Pilar Kecerdasan Emosional</h3>
              ${renderEqRadarSvg(latestEq.result.scores)}
            </div>`
              : ''
          }

          <div class="card" style="background:linear-gradient(135deg,#fffbeb,#ffffff)">
            <span class="eyebrow" style="color:var(--amber)">Help Center</span>
            <h3 style="margin:6px 0 8px">Butuh teman diskusi?</h3>
            <p class="muted" style="font-size:13.5px;margin:0 0 14px">Anda tidak perlu memahami semua hasil sendirian. Konselor siap mendampingi langkah Anda.</p>
            <button class="btn primary" id="aside-counselor-btn" style="width:100%">Hubungi Konselor</button>
          </div>
        </aside>
      </div>
    </div>
    `,
    'home'
  );

  document.querySelector('#spotlight-cta')?.addEventListener('click', next.action);
  document.querySelector('#home-opt-natural')?.addEventListener('click', renderNaturalMapping);
  document.querySelector('#home-opt-ability')?.addEventListener('click', renderAbilityMapping);
  document.querySelectorAll('[data-step-go]').forEach((btn) => {
    btn.addEventListener('click', () => roadmapSteps[Number(btn.dataset.stepGo)].onClick());
  });
  document.querySelector('#home-all-results')?.addEventListener('click', () => navigate('results'));
  document.querySelectorAll('[data-home-print]').forEach((btn) => {
    btn.addEventListener('click', () => renderPrintReport(r.rows[Number(btn.dataset.homePrint)].id));
  });
  document.querySelector('#aside-goals-btn')?.addEventListener('click', () => navigate('journey', { stage: 2 }));
  document.querySelector('#aside-counselor-btn')?.addEventListener('click', () => navigate('journey', { stage: 1 }));
}

// ---------- MAPPING & ASSESSMENTS ----------

function renderMappingHub() {
  renderShell(
    `
    <div class="anim-enter">
      <span class="eyebrow">Kenali Diri & Potensi</span>
      <h1 style="margin:6px 0 6px">Pilih Kategori Asesmen</h1>
      <p class="muted" style="max-width:680px;margin:0 0 28px">
        Silakan pilih salah satu dari dua jalur pemetaan diri di bawah ini sesuai tahapan Anda.
      </p>

      <div class="report-cards-grid">
        <article class="module-showcase-card" style="--card-accent:#0891B2;display:flex;flex-direction:column;justify-content:space-between;padding:28px">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
              <div class="mod-icon-badge" style="width:52px;height:52px;font-size:26px">⌘</div>
              <span class="pill">${canModule('natural') ? 'Aktif · 52 Pernyataan' : 'Menunggu Aktivasi Admin'}</span>
            </div>
            <h2 style="margin:4px 0 8px;font-size:22px">1. Tes Gambaran Alami yang Dimiliki</h2>
            <p class="muted" style="font-size:14.5px;margin:0 0 16px">
              Mengenali kecenderungan warna perilaku alami dan pusat kesadaran Anda melalui 52 pernyataan singkat (~11–13 menit) dengan hasil grafik warna dan interpretasi AI.
            </p>
            <ul class="muted" style="font-size:14px;padding-left:18px;margin:0 0 22px;display:grid;gap:6px">
              <li>52 pernyataan langsung dalam 1 alur terpadu</li>
              <li>Grafik dominasi warna (paling dominan hingga terendah)</li>
              <li>Penjelasan kombinasi warna & saran bertumbuh</li>
            </ul>
          </div>
          <button class="btn primary" id="open-natural-mapping" style="width:100%;padding:13px">
            Buka Tes Gambaran Alami →
          </button>
        </article>

        <article class="module-showcase-card" style="--card-accent:#4F46E5;display:flex;flex-direction:column;justify-content:space-between;padding:28px">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
              <div class="mod-icon-badge" style="width:52px;height:52px;font-size:26px">✧</div>
              <span class="pill">4 Modul Tersedia</span>
            </div>
            <h2 style="margin:4px 0 8px;font-size:22px">2. Tes Kemampuan yang Dimiliki</h2>
            <p class="muted" style="font-size:14.5px;margin:0 0 16px">
              Mengukur kapasitas intelektual, emosional, kondisi mental, serta pencarian makna dan tujuan hidup:
            </p>
            <ul class="muted" style="font-size:14px;padding-left:18px;margin:0 0 22px;display:grid;gap:6px">
              <li>Tes Kemampuan Intelektual</li>
              <li>Tes Kemampuan Emosional</li>
              <li>Tes Kemampuan Spiritual</li>
              <li>Tes Pencarian Tujuan Hidup</li>
            </ul>
          </div>
          <button class="btn primary" id="open-ability-mapping" style="width:100%;padding:13px">
            Buka Tes Kemampuan →
          </button>
        </article>
      </div>
    </div>
    `,
    'mapping'
  );

  document.querySelector('#open-natural-mapping')?.addEventListener('click', renderNaturalMapping);
  document.querySelector('#open-ability-mapping')?.addEventListener('click', renderAbilityMapping);
}

function renderNaturalMapping() {
  const active = canModule('natural');

  renderShell(
    `
    <div class="anim-enter" style="max-width:860px;margin:0 auto">
      <button class="btn sm" id="natural-back" style="margin-bottom:16px">← Kembali ke Kenali Diri & Potensi</button>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px">
          <div>
            <span class="eyebrow">Tes Gambaran Alami · 52 Pernyataan</span>
            <h1 style="margin:6px 0 8px">Tes Gambaran Alami yang Dimiliki</h1>
          </div>
          <span class="pill ${active ? '' : 'danger'}">${active ? 'Aktif · ~11–13 Menit' : 'Menunggu Aktivasi Admin'}</span>
        </div>
        <p class="muted" style="max-width:720px;margin:0 0 20px">
          Tes ini membantu memetakan kecenderungan perilaku alami dan cara Anda memandang kendali atas hidup Anda. Kerjakan seluruh 52 pernyataan secara berurutan.
        </p>

        <div style="padding:20px 22px;border:1px solid #bae6fd;border-radius:16px;background:#f0f9ff;margin-bottom:20px">
          <h3 style="margin:0 0 10px;color:var(--navy)">Panduan Pemilihan & Cara Menjawab</h3>
          <ul style="margin:0;padding-left:20px;display:grid;gap:8px;color:var(--ink2);font-size:14.5px">
            <li><b>Tidak ada jawaban benar atau salah:</b> Pilihlah jawaban yang paling menggambarkan diri dan kebiasaan nyata Anda selama <b>3 bulan terakhir</b>, bukan yang dianggap paling ideal.</li>
            <li><b>Jawab secara spontan & jujur:</b> Ikuti kesan pertama yang paling sesuai dengan keseharian Anda tanpa terlalu lama menimbang-nimbang.</li>
            <li><b>Wajib diisi seluruhnya:</b> Setiap pernyataan hanya memiliki 1 pilihan jawaban dari skala 1 sampai 4. Pastikan semua terisi sebelum melanjutkan ke halaman berikutnya.</li>
            <li><b>Hasil langsung tersedia:</b> Setelah selesai, Anda langsung mendapatkan grafik dominasi warna beserta penjelasan kombinasi dan saran bertumbuh (dapat diunduh ke PDF A4).</li>
          </ul>
        </div>

        <div style="margin-bottom:22px">
          <div style="font-size:13px;font-weight:700;color:var(--muted);margin-bottom:10px;text-transform:uppercase;letter-spacing:0.06em">Arti Pilihan Jawaban (Skala 1–4)</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
            <div class="card" style="padding:12px 14px;background:#ffffff"><b>1 · STS</b><div class="muted" style="font-size:12.5px">Sangat Tidak Setuju (sangat jarang / tidak sesuai diri saya)</div></div>
            <div class="card" style="padding:12px 14px;background:#ffffff"><b>2 · TS</b><div class="muted" style="font-size:12.5px">Tidak Setuju (kurang sesuai dengan kebiasaan saya)</div></div>
            <div class="card" style="padding:12px 14px;background:#ffffff"><b>3 · S</b><div class="muted" style="font-size:12.5px">Setuju (cukup sering / sesuai dengan diri saya)</div></div>
            <div class="card" style="padding:12px 14px;background:#ffffff"><b>4 · SS</b><div class="muted" style="font-size:12.5px">Sangat Setuju (sangat sesuai & sering saya lakukan)</div></div>
          </div>
        </div>

        <button class="btn primary" id="start-natural-btn" ${active ? '' : 'disabled'} style="padding:14px 28px;font-size:15px">
          ${active ? 'Mulai Tes Sekarang (52 Pernyataan) →' : 'Belum Diaktifkan oleh Admin'}
        </button>
      </div>
    </div>
    `,
    'mapping'
  );

  document.querySelector('#natural-back')?.addEventListener('click', renderMappingHub);
  document.querySelector('#start-natural-btn')?.addEventListener('click', () => {
    runNaturalTest(Array(52).fill(null), crypto.randomUUID(), 0);
  });
}

function runNaturalTest(allAnswers, submissionId, page) {
  const discQs = (state.meta.discQuestions || []).map((q) => q.text);
  const locQs = state.meta.locQuestions || [];
  const allQuestions = [...discQs, ...locQs];
  const labels = ['Sangat Tidak Setuju (STS)', 'Tidak Setuju (TS)', 'Setuju (S)', 'Sangat Setuju (SS)'];

  // 8 pages total: pages 0..3 -> 7 items each (28 items), pages 4..7 -> 6 items each (24 items)
  const pageRanges = [
    [0, 7],
    [7, 14],
    [14, 21],
    [21, 28],
    [28, 34],
    [34, 40],
    [40, 46],
    [46, 52]
  ];

  const renderPage = () => {
    const [start, end] = pageRanges[page];
    const done = allAnswers.filter(Boolean).length;
    const slice = allQuestions.slice(start, end);

    renderShell(
      `
      <div class="test-runner anim-enter">
        <div class="runner-sticky-bar">
          <div style="flex:1">
            <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700">
              <span>Tes Gambaran Alami · Halaman ${page + 1} / ${pageRanges.length}</span>
              <span id="nat-count">${done} / 52 terjawab</span>
            </div>
            <div class="progress-track" style="margin:6px 0 0"><div class="progress-fill" id="nat-prog" style="width:${(done / 52) * 100}%"></div></div>
          </div>
          <button class="btn sm ghost" id="nat-exit">Batal</button>
        </div>

        ${slice
          .map((qText, j) => {
            const idx = start + j;
            return `
            <fieldset class="question-card">
              <legend>${idx + 1}. ${esc(qText)}</legend>
              <div class="choice-list">
                ${[1, 2, 3, 4]
                  .map(
                    (val) => `
                  <label class="choice-item">
                    <input type="radio" name="nat-${idx}" value="${val}" ${allAnswers[idx] === val ? 'checked' : ''}>
                    <span>${labels[val - 1]} · <small class="muted">Skor ${val}</small></span>
                  </label>`
                  )
                  .join('')}
              </div>
            </fieldset>`;
          })
          .join('')}

        <div style="display:flex;justify-content:space-between;gap:12px;margin-top:20px">
          ${page > 0 ? '<button class="btn" id="nat-prev">← Sebelumnya</button>' : '<span></span>'}
          ${
            page < pageRanges.length - 1
              ? '<button class="btn primary" id="nat-next">Halaman Selanjutnya →</button>'
              : '<button class="btn primary" id="nat-submit">Selesaikan & Lihat Hasil →</button>'
          }
        </div>
      </div>
      `,
      'mapping'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });

    document.querySelectorAll('input[type="radio"]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const idx = Number(inp.name.split('-')[1]);
        allAnswers[idx] = Number(inp.value);
        const n = allAnswers.filter(Boolean).length;
        document.querySelector('#nat-count').textContent = `${n} / 52 terjawab`;
        document.querySelector('#nat-prog').style.width = `${(n / 52) * 100}%`;
      });
    });

    document.querySelector('#nat-exit')?.addEventListener('click', async () => {
      if (await confirmDialog({ title: 'Batalkan Tes Gambaran Alami?', message: 'Jawaban yang belum dikirim tidak akan tersimpan.' })) {
        renderNaturalMapping();
      }
    });

    document.querySelector('#nat-prev')?.addEventListener('click', () => {
      page--;
      renderPage();
    });

    document.querySelector('#nat-next')?.addEventListener('click', () => {
      if (allAnswers.slice(start, end).some((x) => !x)) {
        return toast('Jawab seluruh pernyataan pada halaman ini terlebih dahulu.', 'error');
      }
      page++;
      renderPage();
    });

    document.querySelector('#nat-submit')?.addEventListener('click', async (e) => {
      if (allAnswers.some((x) => !x)) return toast('Seluruh 52 pernyataan wajib dijawab.', 'error');
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Menyusun hasil & interpretasi…';
      try {
        const saved = await api('/api/results', {
          id: submissionId,
          kind: 'natural',
          answers: {
            disc: allAnswers.slice(0, 28),
            loc: allAnswers.slice(28, 52)
          }
        });
        showNaturalResult(saved);
      } catch (err) {
        toast(err.message, 'error');
        btn.disabled = false;
        btn.textContent = 'Selesaikan & Lihat Hasil →';
      }
    });
  };
  renderPage();
}

function showNaturalResult(r) {
  const interp = r.interpretation || {};
  renderShell(
    `
    <div class="test-runner anim-enter" style="max-width:960px">
      <div class="card" style="margin-bottom:20px;background:linear-gradient(135deg,#f0f9ff 0%,#ffffff 100%)">
        <span class="eyebrow">Hasil Tes Gambaran Alami · Matriks 4 × 3</span>
        <h1 style="margin:8px 0 6px">${esc(interp.headline || interp.archetype || 'Profil Gambaran Alami Anda')}</h1>
        ${r.created ? `<p class="muted" style="margin:0">${formatDate(r.created)}</p>` : ''}
      </div>

      <div class="dashboard-grid" style="margin-bottom:20px">
        <div class="card">
          <span class="eyebrow">Dominasi Warna Perilaku (Terurut)</span>
          <h3 style="margin:6px 0 14px">Dari Paling Dominan ke Paling Rendah</h3>
          ${renderDiscSortedBarsSvg(r.disc.scores)}
        </div>
        <div class="card">
          <span class="eyebrow">Pusat Kesadaran (Mean Adil 1–4)</span>
          <h3 style="margin:6px 0 14px">Orientasi Kendali Diri</h3>
          ${renderLocNormalizedBars(r.loc.scores, r.loc.dominant)}
          <p class="muted" style="font-size:12.5px;margin:14px 0 0">Perbandingan memakai skor rata-rata (Mean) agar adil karena jumlah soal I (9), P (8), dan C (7) berbeda.</p>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px">
        <span class="eyebrow">Interpretasi AI · Kombinasi Warna</span>
        <h3 style="margin:6px 0 10px">Apa Arti Kombinasi Ini untuk Anda?</h3>
        <p style="white-space:pre-wrap;line-height:1.75;margin:0">${esc(interp.combinationSummary || '')}</p>
      </div>

      <div class="card" style="margin-bottom:22px;border-left:5px solid var(--emerald)">
        <span class="eyebrow" style="color:var(--emerald)">Saran Bertumbuh · Rekomendasi AI</span>
        <h3 style="margin:6px 0 10px">Langkah Praktis untuk Berkembang</h3>
        <p style="white-space:pre-wrap;line-height:1.8;margin:0">${esc(interp.growthAdvice || '')}</p>
      </div>

      <div style="display:flex;gap:10px;flex-wrap:wrap">
        ${r.id ? '<button class="btn primary" id="nat-res-pdf">Lihat & Unduh Laporan PDF A4 →</button>' : ''}
        <button class="btn" id="nat-res-home">Kembali ke Beranda</button>
      </div>
    </div>
    `,
    'mapping'
  );
  document.querySelector('#nat-res-home')?.addEventListener('click', () => navigate('home'));
  document.querySelector('#nat-res-pdf')?.addEventListener('click', () => renderPrintReport(r.id));
}

function renderAbilityMapping() {
  const abilities = [
    {
      key: 'iq',
      name: '1. Tes Kemampuan Intelektual',
      subtitle: 'Tes IQ Kognitif · 32 Soal',
      desc: 'Mengukur penalaran verbal, numerik & deret angka, logika silogisme, dan penalaran spasial dengan batas waktu per subtes.',
      icon: '✧',
      accent: '#0284C7',
      ready: true,
      minutes: 45
    },
    {
      key: 'eq',
      name: '2. Tes Kemampuan Emosional',
      subtitle: 'Tes EQ Goleman · 20 Pernyataan',
      desc: 'Memetakan 5 pilar kecerdasan emosional: Kesadaran Diri, Pengelolaan Diri, Motivasi, Empati, dan Keterampilan Sosial.',
      icon: '♡',
      accent: '#E11D48',
      ready: true,
      minutes: 8
    },
    {
      key: 'sq',
      name: '3. Tes Kemampuan Spiritual',
      subtitle: 'Nilai Spiritual & Makna Batin',
      desc: 'Memetakan kedalaman kesadaran spiritual, ketenangan batin, rasa syukur, dan kepekaan terhadap makna kehidupan.',
      icon: '✦',
      accent: '#059669',
      ready: false,
      minutes: 10
    },
    {
      key: 'purpose',
      name: '4. Tes Pencarian Tujuan Hidup',
      subtitle: 'Nilai Inti & Arah Hidup',
      desc: 'Menjelajahi nilai inti, makna kontribusi, dan keselarasan arah kehidupan jangka panjang Anda.',
      icon: '✳',
      accent: '#D97706',
      ready: false,
      minutes: 12
    }
  ];

  renderShell(
    `
    <div class="anim-enter">
      <button class="btn sm" id="ability-back" style="margin-bottom:16px">← Kembali ke Kenali Diri & Potensi</button>
      <span class="eyebrow">Kategori 2 · Kapasitas Diri</span>
      <h1 style="margin:6px 0 6px">Tes Kemampuan yang Dimiliki</h1>
      <p class="muted" style="max-width:700px;margin:0 0 24px">
        Pilih salah satu dari empat tes kemampuan di bawah ini. Akses tiap modul diatur oleh admin.
      </p>

      <div class="report-cards-grid">
        ${abilities
          .map((a) => {
            const enabled = canModule(a.key);
            const launchable = a.ready && enabled;
            return `
            <article class="module-showcase-card" style="--card-accent:${a.accent};display:flex;flex-direction:column;justify-content:space-between">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
                  <div class="mod-icon-badge">${a.icon}</div>
                  <span class="pill ${!a.ready ? 'warn' : enabled ? '' : 'danger'}">
                    ${!a.ready ? 'Materi Disiapkan' : enabled ? `Aktif · ~${a.minutes} mnt` : 'Menunggu Aktivasi Admin'}
                  </span>
                </div>
                <h3 style="margin:0 0 4px;font-size:19px">${esc(a.name)}</h3>
                <div class="muted" style="font-size:12.5px;font-weight:600;margin-bottom:10px">${esc(a.subtitle)}</div>
                <p class="muted" style="font-size:14px;margin:0 0 18px">${esc(a.desc)}</p>
              </div>
              <button class="btn ${launchable ? 'primary' : ''}" data-launch-ability="${a.key}" ${launchable ? '' : 'disabled'}>
                ${!a.ready ? 'Soal Sedang Disiapkan' : enabled ? 'Mulai Tes →' : 'Menunggu Aktivasi Admin'}
              </button>
            </article>`;
          })
          .join('')}
      </div>
    </div>
    `,
    'mapping'
  );

  document.querySelector('#ability-back')?.addEventListener('click', renderMappingHub);
  document.querySelectorAll('[data-launch-ability]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.launchAbility;
      if (key === 'iq') openIqIntro();
      else if (key === 'eq') runEqTest();
      else if (key === 'dass') openDassIntro();
    });
  });
}

// 1) LOC Test
function openLocIntro() {
  renderShell(
    `
    <div class="test-runner anim-enter">
      <button class="btn sm" id="loc-back" style="margin-bottom:16px">← Kembali ke Tes Gambaran Alami</button>
      <div class="card">
        <span class="eyebrow">Tes Kesadaran · Locus of Control (IPC v2)</span>
        <h1 style="margin:8px 0">Kenali Pusat Kendali Hidup Anda</h1>
        <p class="muted">Terdapat 24 pernyataan dalam 4 halaman. Tidak ada jawaban benar atau salah — pilihlah yang paling sesuai dengan keyakinan Anda sehari-hari.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin:18px 0">
          <div class="card" style="padding:14px;background:#f8fbff"><b>STS (1)</b><div class="muted" style="font-size:12.5px">Sangat Tidak Setuju</div></div>
          <div class="card" style="padding:14px;background:#f8fbff"><b>TS (2)</b><div class="muted" style="font-size:12.5px">Tidak Setuju</div></div>
          <div class="card" style="padding:14px;background:#f8fbff"><b>S (3)</b><div class="muted" style="font-size:12.5px">Setuju</div></div>
          <div class="card" style="padding:14px;background:#f8fbff"><b>SS (4)</b><div class="muted" style="font-size:12.5px">Sangat Setuju</div></div>
        </div>
        <button class="btn primary" id="loc-start-btn">Mulai 24 Pernyataan →</button>
      </div>
    </div>
    `,
    'mapping'
  );
  document.querySelector('#loc-back')?.addEventListener('click', renderNaturalMapping);
  document.querySelector('#loc-start-btn')?.addEventListener('click', () => runLocTest(Array(24).fill(null), 0));
}

function runLocTest(answers, page) {
  const qs = state.meta.locQuestions;
  const labels = ['Sangat Tidak Setuju (STS)', 'Tidak Setuju (TS)', 'Setuju (S)', 'Sangat Setuju (SS)'];

  const renderPage = () => {
    const done = answers.filter(Boolean).length;
    const slice = qs.slice(page * 6, page * 6 + 6);
    renderShell(
      `
      <div class="test-runner anim-enter">
        <div class="runner-sticky-bar">
          <div style="flex:1">
            <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700">
              <span>Tes Kesadaran · Halaman ${page + 1} / 4</span>
              <span id="loc-count">${done} / 24 terjawab</span>
            </div>
            <div class="progress-track" style="margin:6px 0 0"><div class="progress-fill" id="loc-prog" style="width:${(done / 24) * 100}%"></div></div>
          </div>
          <button class="btn sm ghost" id="loc-exit">Batal</button>
        </div>

        ${slice
          .map((q, j) => {
            const idx = page * 6 + j;
            return `
            <fieldset class="question-card">
              <legend>${idx + 1}. ${esc(q)}</legend>
              <div class="choice-list">
                ${[1, 2, 3, 4]
                  .map(
                    (val) => `
                  <label class="choice-item">
                    <input type="radio" name="loc-${idx}" value="${val}" ${answers[idx] === val ? 'checked' : ''}>
                    <span>${labels[val - 1]} · <small class="muted">Skor ${val}</small></span>
                  </label>`
                  )
                  .join('')}
              </div>
            </fieldset>`;
          })
          .join('')}

        <div style="display:flex;justify-content:space-between;gap:12px;margin-top:20px">
          ${page > 0 ? '<button class="btn" id="loc-prev">← Sebelumnya</button>' : '<span></span>'}
          ${
            page < 3
              ? '<button class="btn primary" id="loc-next">Halaman Selanjutnya →</button>'
              : '<button class="btn primary" id="loc-submit">Kirim & Lihat Hasil →</button>'
          }
        </div>
      </div>
      `,
      'mapping'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });

    document.querySelectorAll('input[type="radio"]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const idx = Number(inp.name.split('-')[1]);
        answers[idx] = Number(inp.value);
        const n = answers.filter(Boolean).length;
        document.querySelector('#loc-count').textContent = `${n} / 24 terjawab`;
        document.querySelector('#loc-prog').style.width = `${(n / 24) * 100}%`;
      });
    });

    document.querySelector('#loc-exit')?.addEventListener('click', async () => {
      if (await confirmDialog({ title: 'Keluar dari Tes?', message: 'Jawaban yang belum dikirim tidak akan tersimpan.' })) {
        renderMappingHub();
      }
    });

    document.querySelector('#loc-prev')?.addEventListener('click', () => {
      page--;
      renderPage();
    });

    document.querySelector('#loc-next')?.addEventListener('click', () => {
      if (answers.slice(page * 6, page * 6 + 6).some((x) => !x)) {
        return toast('Jawab keenam pernyataan pada halaman ini terlebih dahulu.', 'error');
      }
      page++;
      renderPage();
    });

    document.querySelector('#loc-submit')?.addEventListener('click', async (e) => {
      if (answers.some((x) => !x)) return toast('Seluruh 24 soal wajib dijawab.', 'error');
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        const res = await api('/api/attempts', { answers, version: 'loc-ipc-v2' });
        showLocResult(res);
      } catch (err) {
        toast(err.message, 'error');
        btn.disabled = false;
      }
    });
  };
  renderPage();
}

function showLocResult(r) {
  const names = { I: 'Internal', P: 'Powerful Others', C: 'Chance' };
  const desc = {
    I: 'Anda cenderung yakin bahwa hasil hidup sangat dipengaruhi oleh usaha, keputusan, dan kemampuan pribadi.',
    P: 'Anda cenderung merasa keputusan atau hasil hidup banyak dipengaruhi figur berwenang atau orang lain di sekitar.',
    C: 'Anda cenderung melihat faktor nasib, kebetulan, atau keadaan tak terduga memegang peran besar dalam hidup.'
  };
  const dom = r.dominant || [];
  renderShell(
    `
    <div class="test-runner anim-enter">
      <div class="card">
        <span class="eyebrow">Hasil Tes Kesadaran · LOC-IPC v2</span>
        <h1 style="margin:8px 0">${dom.length === 1 ? `Dominan ${names[dom[0]]}` : `Skor Tertinggi Setara: ${dom.map((d) => names[d]).join(' & ')}`}</h1>
        <p class="muted">${formatDate(r.created)}</p>
        <div style="margin:22px 0">${renderLocBarsSvg(r)}</div>
        <div style="background:#f8fbff;border:1px solid var(--border);border-radius:14px;padding:18px;margin-bottom:20px">
          ${dom.map((k) => `<p style="margin:6px 0"><b>${k} · ${names[k]}:</b> ${desc[k]}</p>`).join('')}
        </div>
        <p class="muted" style="font-size:13px">Catatan: Jumlah item tiap dimensi berbeda (I: 9 soal, P: 8 soal, C: 7 soal), sehingga skor ditampilkan bersama rentangnya masing-masing.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px">
          <button class="btn primary" id="res-home">Kembali ke Beranda</button>
          <button class="btn" id="res-print">Lihat & Cetak Laporan</button>
        </div>
      </div>
    </div>
    `,
    'mapping'
  );
  document.querySelector('#res-home')?.addEventListener('click', () => navigate('home'));
  document.querySelector('#res-print')?.addEventListener('click', () => renderPrintReport(r.id));
}

// 2) IQ Test (3 Timed Subtests + SVG Spatial Figures)
function openIqIntro() {
  const sections = state.meta.iqSections;
  renderShell(
    `
    <div class="test-runner anim-enter">
      <button class="btn sm" id="iq-back" style="margin-bottom:16px">← Kembali ke Tes Kemampuan</button>
      <div class="card">
        <span class="eyebrow">Kapasitas Nalar · Tes IQ Kognitif</span>
        <h1 style="margin:8px 0">Petunjuk Tes IQ (32 Soal)</h1>
        <p class="muted">Kerjakan secara mandiri tanpa kalkulator. Tes terdiri dari 3 subtes berbatas waktu otomatis:</p>
        <div style="display:grid;gap:10px;margin:18px 0">
          ${sections
            .map(
              (s, i) => `
            <div class="card" style="padding:14px 18px;background:#f8fbff;display:flex;justify-content:space-between;align-items:center">
              <span><b>Subtes ${i + 1}:</b> ${esc(s.name)}</span>
              <span class="pill info">${s.end - s.start} soal · ${s.minutes} menit</span>
            </div>`
            )
            .join('')}
        </div>
        <button class="btn primary" id="iq-start-btn">Mulai Subtes 1 →</button>
      </div>
    </div>
    `,
    'mapping'
  );
  document.querySelector('#iq-back')?.addEventListener('click', renderAbilityMapping);
  document.querySelector('#iq-start-btn')?.addEventListener('click', () => {
    runIqSection(Array(32).fill(null), crypto.randomUUID(), 0);
  });
}

function runIqSection(answers, submissionId, sectionIdx) {
  const section = state.meta.iqSections[sectionIdx];
  const items = state.meta.iqItems.slice(section.start, section.end);

  renderShell(
    `
    <div class="test-runner anim-enter">
      <div class="runner-sticky-bar">
        <div>
          <span class="eyebrow">Subtes ${sectionIdx + 1} / 3</span>
          <div style="font-weight:700;color:var(--navy)">${esc(section.name)}</div>
        </div>
        <div class="timer-badge" id="iq-clock" role="timer">--:--</div>
      </div>

      <form id="iq-form">
        ${items
          .map(([question, ...options], j) => {
            const n = section.start + j + 1;
            return `
            <fieldset class="question-card">
              <legend>${n}. ${esc(question)}</legend>
              ${renderIqSpatialFigure(n)}
              <div class="choice-list">
                ${options
                  .map((opt, k) => {
                    const letter = 'ABCD'[k];
                    return `
                    <label class="choice-item">
                      <input type="radio" name="iq-${n}" value="${letter}">
                      <span><b>${letter}.</b> ${esc(opt)}</span>
                    </label>`;
                  })
                  .join('')}
              </div>
            </fieldset>`;
          })
          .join('')}
        <button class="btn primary" type="submit" style="width:100%;padding:14px">
          ${sectionIdx < 2 ? 'Kunci Subtes & Lanjut ke Subtes Berikutnya →' : 'Selesaikan Tes & Hitung Hasil →'}
        </button>
      </form>
    </div>
    `,
    'mapping'
  );
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const form = document.querySelector('#iq-form');
  const clock = document.querySelector('#iq-clock');
  const deadline = Date.now() + section.minutes * 60000;

  const commitAndAdvance = async () => {
    clearInterval(state.iqTimer);
    state.iqTimer = null;
    const fd = new FormData(form);
    for (let i = section.start; i < section.end; i++) {
      answers[i] = fd.get(`iq-${i + 1}`) || null;
    }
    if (sectionIdx < 2) {
      runIqSection(answers, submissionId, sectionIdx + 1);
    } else {
      try {
        const res = await api('/api/results', { kind: 'iq', id: submissionId, answers });
        showIqResult(res);
      } catch (err) {
        toast(err.message, 'error');
      }
    }
  };

  const tick = () => {
    if (!form.isConnected) {
      clearInterval(state.iqTimer);
      return;
    }
    const sec = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    clock.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    clock.classList.toggle('warning', sec <= 120 && sec > 30);
    clock.classList.toggle('urgent', sec <= 30);
    if (sec === 0) commitAndAdvance();
  };

  state.iqTimer = setInterval(tick, 250);
  tick();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ok = await confirmDialog({
      title: sectionIdx < 2 ? 'Kunci Subtes Ini?' : 'Kirim Semua Jawaban IQ?',
      message: 'Jawaban pada subtes ini akan dikunci sebelum melanjutkan.',
      confirmLabel: 'Ya, Lanjutkan'
    });
    if (ok) commitAndAdvance();
  });
}

function showIqResult(r) {
  const sections = state.meta.iqSections;
  renderShell(
    `
    <div class="test-runner anim-enter">
      <div class="card">
        <span class="eyebrow">Hasil Kapasitas Nalar · Tes IQ</span>
        <h1 style="margin:8px 0">${esc(r.category)} <small class="muted" style="font-size:18px">(Rentang ${esc(r.range)})</small></h1>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;margin:22px 0">
          <div class="kpi-card" style="background:#f0f9ff;border-color:#bae6fd">
            <span class="muted">Total Jawaban Benar</span>
            <b>${r.total} / 32</b>
          </div>
          ${sections
            .map(
              (s, i) => `
            <div class="kpi-card">
              <span class="muted">${esc(s.name)}</span>
              <b>${r.subscores[i]} / ${s.end - s.start}</b>
            </div>`
            )
            .join('')}
        </div>
        <p class="muted" style="font-size:13.5px">Rentang dan kategori mengikuti tabel konversi internal materi Wise Living. Asesmen IQ klinis memerlukan pengukuran baku oleh profesional.</p>
        <div style="display:flex;gap:10px;margin-top:18px">
          <button class="btn primary" id="iq-done-home">Kembali ke Beranda</button>
          <button class="btn" id="iq-done-hist">Lihat Riwayat & PDF</button>
        </div>
      </div>
    </div>
    `,
    'mapping'
  );
  document.querySelector('#iq-done-home')?.addEventListener('click', () => navigate('home'));
  document.querySelector('#iq-done-hist')?.addEventListener('click', () => navigate('results'));
}

// 3) EQ Test
function runEqTest() {
  const items = state.meta.eqPillars.flatMap(([, qs]) => qs);
  const options = ['Sangat Tidak Setuju', 'Tidak Setuju', 'Setuju', 'Sangat Setuju'];
  const submissionId = crypto.randomUUID();

  renderShell(
    `
    <div class="test-runner anim-enter">
      <div class="runner-sticky-bar">
        <div>
          <span class="eyebrow">Model Daniel Goleman</span>
          <div style="font-weight:700;color:var(--navy)">Tes Kecerdasan Emosional (20 Pernyataan)</div>
        </div>
        <button class="btn sm ghost" id="eq-cancel">Batal</button>
      </div>
      <form id="eq-form">
        ${items
          .map(
            (q, i) => `
          <fieldset class="question-card">
            <legend>${i + 1}. ${esc(q)}</legend>
            <div class="choice-list">
              ${options
                .map(
                  (lbl, j) => `
                <label class="choice-item">
                  <input type="radio" name="eq-${i}" value="${j + 1}" required>
                  <span>${lbl} · <small class="muted">Skor ${j + 1}</small></span>
                </label>`
                )
                .join('')}
            </div>
          </fieldset>`
          )
          .join('')}
        <button class="btn primary" type="submit" style="width:100%;padding:14px">Lihat Profil Radar EQ →</button>
      </form>
    </div>
    `,
    'mapping'
  );
  window.scrollTo({ top: 0, behavior: 'smooth' });

  document.querySelector('#eq-cancel')?.addEventListener('click', renderAbilityMapping);
  document.querySelector('#eq-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    const fd = new FormData(form);
    try {
      const res = await api('/api/results', {
        id: submissionId,
        kind: 'eq',
        answers: items.map((_, i) => Number(fd.get(`eq-${i}`)))
      });
      showEqResult(res);
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
    }
  });
}

function showEqResult(r) {
  const vals = r.scores.map((s) => s.score);
  const max = Math.max(...vals);
  const min = Math.min(...vals);
  const topNames = r.scores.filter((s) => s.score === max).map((s) => s.name).join(', ');
  const lowNames = r.scores.filter((s) => s.score === min).map((s) => s.name).join(', ');

  renderShell(
    `
    <div class="test-runner anim-enter">
      <div class="card">
        <span class="eyebrow">Hasil Tes EQ · Model Daniel Goleman</span>
        <h1 style="margin:8px 0">Skor Keseluruhan: ${r.total} / 80</h1>
        <div class="dashboard-grid" style="margin:20px 0;align-items:center">
          <div>${renderEqRadarSvg(r.scores)}</div>
          <div style="display:grid;gap:10px">
            ${r.scores
              .map(
                (s) => `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:13.5px;font-weight:600">
                  <span>${esc(s.name)}</span>
                  <span>${s.score} / 16</span>
                </div>
                <div class="bar-track" style="margin-top:4px"><div class="bar-fill" style="width:${(s.score / 16) * 100}%;background:#4F46E5"></div></div>
              </div>`
              )
              .join('')}
          </div>
        </div>
        <div style="background:#f8fbff;border:1px solid var(--border);border-radius:14px;padding:18px;margin-bottom:20px">
          ${
            max === min
              ? '<p style="margin:0">Kelima pilar berada pada skor yang seimbang.</p>'
              : `<p style="margin:0 0 8px"><b>Kekuatan paling menonjol:</b> ${esc(topNames)}</p>
                 <p style="margin:0"><b>Area latihan berikutnya:</b> ${esc(lowNames)}</p>`
          }
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn primary" id="eq-home">Kembali ke Beranda</button>
          <button class="btn" id="eq-hist">Lihat Laporan Lengkap</button>
        </div>
      </div>
    </div>
    `,
    'mapping'
  );
  document.querySelector('#eq-home')?.addEventListener('click', () => navigate('home'));
  document.querySelector('#eq-hist')?.addEventListener('click', () => navigate('results'));
}

// 4) DASS-21 Test (with optional Breathing Anchor)
function openDassIntro() {
  renderShell(
    `
    <div class="test-runner anim-enter">
      <button class="btn sm" id="dass-back" style="margin-bottom:16px">← Kembali ke Tes Kemampuan</button>
      <div class="card">
        <span class="eyebrow">Skrining Mandiri · Adaptasi DASS-21</span>
        <h1 style="margin:8px 0">Kinerja Mental (DASS-21)</h1>
        <p class="muted">Pilih jawaban yang paling menggambarkan pengalaman Anda selama <b>7 hari terakhir</b>. Instrumen ini membantu refleksi kondisi stres, kecemasan, dan suasana hati — bukan diagnosis klinis.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:20px">
          <button class="btn" id="dass-breath-first">🌿 Jeda Napas 10 Detik Sebelum Mulai</button>
          <button class="btn primary" id="dass-go">Mulai Langsung →</button>
        </div>
      </div>
    </div>
    `,
    'mapping'
  );
  document.querySelector('#dass-back')?.addEventListener('click', renderAbilityMapping);
  document.querySelector('#dass-breath-first')?.addEventListener('click', () => openBreathingAnchor(runDassTest));
  document.querySelector('#dass-go')?.addEventListener('click', runDassTest);
}

function runDassTest() {
  const items = state.meta.dassItems;
  const options = ['Tidak pernah', 'Kadang-kadang', 'Sering / Cukup sering', 'Sangat sering / Hampir setiap saat'];
  const submissionId = crypto.randomUUID();

  renderShell(
    `
    <div class="test-runner anim-enter">
      <div class="runner-sticky-bar">
        <div>
          <span class="eyebrow">Adaptasi DASS-21 · 7 Hari Terakhir</span>
          <div style="font-weight:700;color:var(--navy)">21 Pernyataan Kondisi Mental</div>
        </div>
        <button class="btn sm ghost" id="dass-cancel">Batal</button>
      </div>
      <form id="dass-form">
        ${items
          .map(
            ([, q], i) => `
          <fieldset class="question-card">
            <legend>${i + 1}. ${esc(q)}</legend>
            <div class="choice-list">
              ${options
                .map(
                  (lbl, val) => `
                <label class="choice-item">
                  <input type="radio" name="dass-${i}" value="${val}" required>
                  <span>${lbl} · <small class="muted">Skor ${val}</small></span>
                </label>`
                )
                .join('')}
            </div>
          </fieldset>`
          )
          .join('')}
        <button class="btn primary" type="submit" style="width:100%;padding:14px">Lihat Hasil Skrining →</button>
      </form>
    </div>
    `,
    'mapping'
  );
  window.scrollTo({ top: 0, behavior: 'smooth' });

  document.querySelector('#dass-cancel')?.addEventListener('click', renderAbilityMapping);
  document.querySelector('#dass-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    const fd = new FormData(form);
    try {
      const res = await api('/api/results', {
        id: submissionId,
        kind: 'dass',
        answers: items.map((_, i) => Number(fd.get(`dass-${i}`)))
      });
      showDassResult(res);
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
    }
  });
}

function showDassResult(r) {
  const badgeClass = (lvl) => (lvl === 'Normal' ? '' : lvl === 'Ringan' ? 'warn' : 'danger');
  renderShell(
    `
    <div class="test-runner anim-enter">
      <div class="card">
        <span class="eyebrow">Hasil Skrining DASS-21</span>
        <h1 style="margin:8px 0">Gambaran Kondisi Mental (7 Hari Terakhir)</h1>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:22px 0">
          ${r.scores
            .map(
              (s) => `
            <div class="kpi-card">
              <span class="muted">${esc(s.name)}</span>
              <b>${s.score}</b>
              <span class="pill ${badgeClass(s.level)}" style="width:fit-content">${esc(s.level)}</span>
              <small>Skor mentah ${s.raw} × 2</small>
            </div>`
            )
            .join('')}
        </div>
        <div style="background:#f8fbff;border:1px solid var(--border);border-radius:14px;padding:18px;margin-bottom:20px">
          <p style="margin:0 0 8px"><b>Catatan:</b> Hasil ini merupakan indikasi skrining mandiri dan bukan diagnosis klinis.</p>
          <p class="muted" style="margin:0;font-size:13.5px">Jika salah satu skala berada pada tingkat sedang, parah, atau sangat parah, atau mengganggu aktivitas harian Anda, Anda sangat dianjurkan berkonsultasi dengan psikolog klinis atau konselor.</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn primary" id="dass-home">Kembali ke Beranda</button>
          <button class="btn" id="dass-counselor">Diskusikan di Help Center</button>
        </div>
      </div>
    </div>
    `,
    'mapping'
  );
  document.querySelector('#dass-home')?.addEventListener('click', () => navigate('home'));
  document.querySelector('#dass-counselor')?.addEventListener('click', () => navigate('journey', { stage: 1 }));
}

// ---------- 6-STAGE JOURNEY ----------

const JOURNEY_STAGES = [
  'Kenali Diri',
  'Tumbuh Bersama',
  'Capai Tujuan',
  'Langkah Harian',
  'Evaluasi Diri',
  'Rencana Hidup'
];

async function renderJourney(stage = 0) {
  const [j, r] = await Promise.all([api('/api/journey'), api('/api/report')]);
  const tabsHtml = `
    <div class="journey-tabs">
      ${JOURNEY_STAGES.map((name, i) => `<button class="journey-tab ${stage === i ? 'active' : ''}" data-jstage="${i}">0${i + 1} · ${name}</button>`).join('')}
    </div>
  `;

  let bodyHtml = '';

  if (stage === 0) {
    const completed = new Set(r.rows.map((x) => x.kind));
    const readyCount = ['loc', 'iq', 'eq', 'dass'].filter((k) => canModule(k)).length;
    bodyHtml = `
      <div class="card">
        <h2>Peta Perjalanan Bertumbuh</h2>
        <p class="muted">Enam tahap Wise Living membantu Anda menghubungkan hasil asesmen dengan tindakan harian dan pendampingan konselor.</p>
        <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);margin-top:18px">
          <div class="kpi-card"><span class="muted">Modul Selesai</span><b>${completed.size} / ${readyCount || 4}</b></div>
          <div class="kpi-card"><span class="muted">Tujuan Aktif</span><b>${r.goals.filter((g) => !g.done).length}</b></div>
          <div class="kpi-card"><span class="muted">Catatan Harian</span><b>${j.daily.length}</b></div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn primary" id="j0-mapping">Buka Pemetaan Diri</button>
          <button class="btn" id="j0-report">Laporan Perkembangan</button>
        </div>
      </div>
    `;
  } else if (stage === 1) {
    bodyHtml = `
      <div class="dashboard-grid">
        <div class="card">
          <h3>Mulai Diskusi dengan Help Center</h3>
          <p class="muted" style="font-size:14px">Konselor akan membantu memaknai hasil tes Anda dan merumuskan fokus pengembangan diri.</p>
          <form id="support-new-form">
            <label class="form-label">Topik Diskusi<input class="field" name="topic" maxlength="160" required placeholder="Contoh: Memahami hasil EQ dan langkah berikutnya"></label>
            <label class="form-label">Pesan Anda<textarea class="field" name="body" rows="4" required placeholder="Ceritakan hal yang ingin Anda bahas…"></textarea></label>
            <label class="choice-item" style="margin-bottom:16px">
              <input type="checkbox" name="shareMapping" required>
              <span style="font-size:13.5px">Saya menyetujui pembagian hasil tes dan tujuan kepada Help Center untuk keperluan pendampingan.</span>
            </label>
            <button class="btn primary" type="submit">Kirim ke Help Center</button>
          </form>
        </div>
        <div class="card">
          <h3>Percakapan Saya (${j.cases.length})</h3>
          <div style="display:grid;gap:10px">
            ${
              j.cases
                .map(
                  (c) => `
              <button class="card" data-open-case="${esc(c.id)}" style="text-align:left;padding:14px 16px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <strong style="color:var(--navy)">${esc(c.topic)}</strong>
                  <span class="pill info">${esc(c.status)}</span>
                </div>
                <small class="muted">Diperbarui ${formatDate(c.updated)}</small>
              </button>`
                )
                .join('') || '<p class="muted">Belum ada percakapan pendampingan.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (stage === 2) {
    bodyHtml = `
      <div class="dashboard-grid">
        <div class="card">
          <h3>Tambah Tujuan Baru (Goal Planner)</h3>
          <form id="goal-detail-form">
            <label class="form-label">Tujuan yang Ingin Dicapai<input class="field" name="title" maxlength="160" required placeholder="Contoh: Berani menyampaikan ide di rapat"></label>
            <label class="form-label">Mengapa Tujuan Ini Penting?<textarea class="field" name="reason" rows="2" required></textarea></label>
            <label class="form-label">Langkah Kecil Pertama<textarea class="field" name="steps" rows="2" required></textarea></label>
            <label class="form-label">Ukuran Keberhasilan<textarea class="field" name="measure" rows="2" maxlength="500" required></textarea></label>
            <label class="form-label">Target Tanggal (opsional)<input class="field" type="date" name="due"></label>
            <button class="btn primary" type="submit">Simpan Tujuan</button>
          </form>
        </div>
        <div class="card">
          <h3>Daftar Tujuan (${r.goals.length})</h3>
          <div style="display:grid;gap:12px">
            ${
              r.goals
                .map((g, i) => {
                  const det = j.goalDetails.find((d) => d.goal_id === g.id);
                  return `
                  <div style="padding:14px;border:1px solid var(--border);border-radius:14px;background:${g.done ? '#f0fdf4' : '#ffffff'}">
                    <label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer">
                      <input type="checkbox" data-toggle-goal="${i}" ${g.done ? 'checked' : ''} style="margin-top:4px;accent-color:var(--emerald)">
                      <div>
                        <strong style="${g.done ? 'text-decoration:line-through;color:var(--muted)' : 'color:var(--navy)'}">${esc(g.title)}</strong>
                        <div class="muted" style="font-size:12.5px">${g.due ? 'Target: ' + esc(g.due) : 'Tanpa tanggal'} · ${g.done ? 'Tercapai' : 'Sedang diusahakan'}</div>
                      </div>
                    </label>
                    ${
                      det
                        ? `<div class="muted" style="font-size:13px;margin-top:10px;padding-left:24px">
                             ${det.steps ? `<div><b>Langkah:</b> ${esc(det.steps)}</div>` : ''}
                             ${det.measure ? `<div><b>Ukuran:</b> ${esc(det.measure)}</div>` : ''}
                           </div>`
                        : ''
                    }
                  </div>`;
                })
                .join('') || '<p class="muted">Belum ada tujuan tersimpan.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (stage === 3) {
    bodyHtml = `
      <div class="dashboard-grid">
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <h3 style="margin:0">Check-in Langkah Harian</h3>
            <button class="btn sm" id="btn-legacy-journal">Buka Jurnal Bebas</button>
          </div>
          <form id="daily-checkin-form">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
              <label class="form-label">Tanggal<input class="field" type="date" name="day" value="${todayJakarta()}" required></label>
              <label class="form-label">Suasana Hati (1–5)
                <select class="field" name="mood" required>
                  <option value="">Pilih kondisi…</option>
                  <option value="1">1 · Sangat berat</option>
                  <option value="2">2 · Berat</option>
                  <option value="3">3 · Biasa saja</option>
                  <option value="4">4 · Baik</option>
                  <option value="5">5 · Sangat baik</option>
                </select>
              </label>
            </div>
            <label class="form-label">Tujuan Terkait
              <select class="field" name="goalId">
                <option value="">Catatan umum</option>
                ${r.goals.map((g) => `<option value="${esc(g.id)}">${esc(g.title)}</option>`).join('')}
              </select>
            </label>
            <label class="form-label">Langkah yang Dilakukan Hari Ini<textarea class="field" name="action" rows="2" required></textarea></label>
            <label class="form-label">Hambatan (opsional)<textarea class="field" name="obstacle" rows="2"></textarea></label>
            <label class="form-label">Pembelajaran Hari Ini (opsional)<textarea class="field" name="learning" rows="2"></textarea></label>
            <label class="form-label">Bantuan yang Dibutuhkan (opsional)<textarea class="field" name="need" rows="2"></textarea></label>
            <label class="choice-item" style="margin-bottom:16px">
              <input type="checkbox" name="shared">
              <span style="font-size:13.5px">Bagikan catatan ini kepada Help Center pada percakapan pendampingan saya.</span>
            </label>
            <button class="btn primary" type="submit">Simpan Catatan Harian</button>
          </form>
        </div>
        <div class="card">
          <h3>Catatan Terbaru (${j.daily.length})</h3>
          <div style="display:grid;gap:12px">
            ${
              j.daily
                .slice(0, 10)
                .map(
                  (d) => `
              <article style="padding:14px;border:1px solid var(--border);border-radius:14px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                  <strong>${esc(d.day)}</strong>
                  <span class="pill ${d.shared ? 'info' : ''}">Mood ${d.mood}/5 · ${d.shared ? 'Dibagikan' : 'Pribadi'}</span>
                </div>
                <p style="margin:4px 0;font-size:14px"><b>Langkah:</b> ${esc(d.action)}</p>
                ${d.learning ? `<p class="muted" style="margin:4px 0;font-size:13px"><b>Pembelajaran:</b> ${esc(d.learning)}</p>` : ''}
              </article>`
                )
                .join('') || '<p class="muted">Belum ada catatan harian.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (stage === 4) {
    const minDay = new Date(Date.now() - 6 * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    const recent = j.daily.filter((d) => d.day <= todayJakarta() && d.day >= minDay);
    const daysSet = new Set(recent.map((d) => d.day));
    const doneGoals = r.goals.filter((g) => g.done).length;
    bodyHtml = `
      <div class="dashboard-grid">
        <div class="card">
          <h3>Tren Suasana Hati 7 Hari Terakhir</h3>
          <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);margin:14px 0">
            <div class="kpi-card"><span class="muted">Hari Tercatat</span><b>${daysSet.size}</b></div>
            <div class="kpi-card"><span class="muted">Total Catatan</span><b>${recent.length}</b></div>
            <div class="kpi-card"><span class="muted">Tujuan Tercapai</span><b>${doneGoals}/${r.goals.length}</b></div>
          </div>
          ${renderMoodSparklineSvg(recent)}
          <small class="muted">Skala 1 (sangat berat) hingga 5 (sangat baik) berdasarkan refleksi harian Anda.</small>
        </div>
        <div class="card">
          <h3>Catatan Evaluasi dari Help Center</h3>
          ${
            j.reviews
              .map(
                (rev) => `
            <article style="padding:14px;border:1px solid var(--border);border-radius:14px;margin-bottom:12px;background:#f8fbff">
              <small class="muted">Periode ${esc(rev.period_start)} s.d. ${esc(rev.period_end)}</small>
              <p style="margin:8px 0 4px"><b>Kekuatan & Kemajuan:</b><br>${esc(rev.strengths)}</p>
              <p style="margin:4px 0"><b>Fokus Pengembangan:</b><br>${esc(rev.focus)}</p>
              <p style="margin:4px 0 0"><b>Langkah Disepakati:</b><br>${esc(rev.next_step)}</p>
            </article>`
              )
              .join('') || '<p class="muted">Evaluasi akan muncul setelah Anda membahas progres bersama konselor Help Center.</p>'
          }
        </div>
      </div>
    `;
  } else if (stage === 5) {
    bodyHtml = `
      <div class="dashboard-grid">
        <div class="card">
          <h3>Susun Rencana Hidup Bijaksana</h3>
          <form id="life-plan-form">
            <label class="form-label">Jangka Waktu
              <select class="field" name="horizon">
                <option>1 bulan</option>
                <option selected>3 bulan</option>
                <option>6 bulan</option>
                <option>12 bulan</option>
              </select>
            </label>
            <label class="form-label">Arah yang Ingin Dituju<textarea class="field" name="direction" rows="3" required></textarea></label>
            <label class="form-label">Alasan & Nilai yang Mendasari<textarea class="field" name="reason" rows="2" required></textarea></label>
            <label class="form-label">Langkah Pertama Minggu Ini<textarea class="field" name="firstStep" rows="2" required></textarea></label>
            <button class="btn primary" type="submit">Simpan Rencana Hidup</button>
          </form>
        </div>
        <div class="card">
          <h3>Rencana Hidup Tersimpan (${j.plans.length})</h3>
          <div style="display:grid;gap:12px">
            ${
              j.plans
                .map(
                  (p) => `
              <article style="padding:16px;border:1px solid var(--border);border-radius:14px">
                <span class="pill info">${esc(p.horizon)}</span>
                <h4 style="margin:10px 0 6px">${esc(p.direction)}</h4>
                <p class="muted" style="margin:4px 0;font-size:13.5px"><b>Alasan:</b> ${esc(p.reason)}</p>
                <p style="margin:4px 0 0;font-size:13.5px"><b>Langkah pertama:</b> ${esc(p.first_step)}</p>
              </article>`
                )
                .join('') || '<p class="muted">Belum ada rencana hidup yang tersimpan.</p>'
            }
          </div>
        </div>
      </div>
    `;
  }

  renderShell(
    `
    <div class="anim-enter">
      <span class="eyebrow">My Growth Journey</span>
      <h1 style="margin:6px 0 4px">Perjalanan Pertumbuhan Diri</h1>
      <p class="muted" style="margin:0">Dari mengenal diri, berdiskusi dengan konselor, hingga merencanakan masa depan.</p>
      ${tabsHtml}
      ${bodyHtml}
    </div>
    `,
    'journey'
  );

  document.querySelectorAll('[data-jstage]').forEach((b) => {
    b.addEventListener('click', () => renderJourney(Number(b.dataset.jstage)));
  });

  document.querySelector('#j0-mapping')?.addEventListener('click', () => navigate('mapping'));
  document.querySelector('#j0-report')?.addEventListener('click', renderProgressReport);

  document.querySelector('#support-new-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    try {
      const saved = await api('/api/support', {
        topic: f.elements.topic.value,
        body: f.elements.body.value,
        shareMapping: f.elements.shareMapping.checked
      });
      toast('Percakapan dikirim ke Help Center.', 'success');
      adminCtrl.renderSupportCase(saved.id, false);
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.querySelectorAll('[data-open-case]').forEach((btn) => {
    btn.addEventListener('click', () => adminCtrl.renderSupportCase(btn.dataset.openCase, false));
  });

  document.querySelector('#goal-detail-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    try {
      await api('/api/journey/goals', {
        title: f.elements.title.value,
        reason: f.elements.reason.value,
        steps: f.elements.steps.value,
        measure: f.elements.measure.value,
        due: f.elements.due.value
      });
      toast('Tujuan baru tersimpan.', 'success');
      renderJourney(2);
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.querySelectorAll('[data-toggle-goal]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      try {
        await api('/api/goals', { action: 'toggle', id: r.goals[Number(cb.dataset.toggleGoal)].id, done: cb.checked });
        toast(cb.checked ? 'Selamat! Tujuan ditandai tercapai.' : 'Status tujuan diperbarui.', 'success');
        renderJourney(2);
      } catch (err) {
        cb.checked = !cb.checked;
        toast(err.message, 'error');
      }
    });
  });

  const dailySubmissionId = crypto.randomUUID();
  document.querySelector('#daily-checkin-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    try {
      await api('/api/journey/daily', {
        id: dailySubmissionId,
        day: f.elements.day.value,
        mood: Number(f.elements.mood.value),
        goalId: f.elements.goalId.value || null,
        action: f.elements.action.value,
        obstacle: f.elements.obstacle.value,
        learning: f.elements.learning.value,
        need: f.elements.need.value,
        shared: f.elements.shared.checked
      });
      toast('Catatan harian tersimpan.', 'success');
      renderJourney(3);
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.querySelector('#btn-legacy-journal')?.addEventListener('click', openLegacyJournalModal);

  document.querySelector('#life-plan-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    try {
      await api('/api/journey/plans', {
        horizon: f.elements.horizon.value,
        direction: f.elements.direction.value,
        reason: f.elements.reason.value,
        firstStep: f.elements.firstStep.value
      });
      toast('Rencana hidup tersimpan.', 'success');
      renderJourney(5);
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

async function openLegacyJournalModal() {
  const rows = await api('/api/journals');
  openModal({
    eyebrow: 'Jurnal Refleksi Bebas',
    title: 'Cerita & Pengalaman Harian',
    wide: true,
    body: `
      <form id="legacy-journal-form">
        <label class="form-label">Judul Refleksi<input class="field" name="title" required maxlength="100"></label>
        <label class="form-label">Cerita Anda<textarea class="field" name="story" rows="4" required maxlength="5000"></textarea></label>
        <button class="btn primary" type="submit">Simpan Jurnal</button>
      </form>
      <div style="margin-top:20px;display:grid;gap:10px">
        ${rows.map((r) => `<div style="border-left:3px solid var(--cyan);padding:8px 14px;background:#f8fbff;border-radius:0 10px 10px 0"><small class="muted">${formatDate(r.created)}</small><h4 style="margin:4px 0">${esc(r.title)}</h4><p style="margin:0;white-space:pre-wrap">${esc(r.story)}</p></div>`).join('') || '<p class="muted">Belum ada jurnal bebas.</p>'}
      </div>
    `
  });
  modalRoot.querySelector('#legacy-journal-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    try {
      await api('/api/journals', { title: f.elements.title.value, story: f.elements.story.value });
      toast('Jurnal tersimpan.', 'success');
      openLegacyJournalModal();
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

// ---------- REPORTS & PDF EXPORT ----------

async function renderHistory() {
  const { rows } = await api('/api/report');
  renderShell(
    `
    <div class="anim-enter">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;margin-bottom:20px">
        <div>
          <span class="eyebrow">Riwayat & Laporan</span>
          <h1 style="margin:6px 0 4px">Hasil Asesmen Saya</h1>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn" id="btn-progress-view">Laporan Perkembangan</button>
          <button class="btn primary" id="btn-print-latest" ${rows.length ? '' : 'disabled'}>Pratinjau Cetak & PDF</button>
        </div>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Modul Asesmen</th><th>Tanggal</th><th>Hasil Utama</th><th>Aksi</th></tr></thead>
            <tbody>
              ${
                rows
                  .map(
                    (r, i) => `
                <tr>
                  <td><b>${esc(REPORT_NAMES[r.kind] || r.kind)}</b><div class="muted" style="font-size:12px">${esc(r.version)}</div></td>
                  <td>${formatDate(r.created)}</td>
                  <td>${esc(describeResult(r))}</td>
                  <td><button class="btn sm" data-print-idx="${i}">Lihat & Unduh PDF</button></td>
                </tr>`
                  )
                  .join('') || '<tr><td colspan="4" class="muted">Belum ada riwayat asesmen.</td></tr>'
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
    `,
    'results'
  );
  document.querySelector('#btn-progress-view')?.addEventListener('click', renderProgressReport);
  document.querySelector('#btn-print-latest')?.addEventListener('click', () => renderPrintReport(rows[0].id));
  document.querySelectorAll('[data-print-idx]').forEach((b) => {
    b.addEventListener('click', () => renderPrintReport(rows[Number(b.dataset.printIdx)].id));
  });
}

async function renderProgressReport() {
  const data = await api('/api/report');
  const { rows, goals } = data;
  const done = goals.filter((g) => g.done).length;
  const pct = goals.length ? Math.round((done / goals.length) * 100) : 0;

  renderShell(
    `
    <div class="anim-enter">
      <button class="btn sm" id="prog-back" style="margin-bottom:16px">← Kembali ke Riwayat</button>
      <div class="dashboard-grid" style="grid-template-columns:280px 1fr">
        <aside class="card" style="text-align:center">
          <span class="eyebrow">Gambaran Diri</span>
          <div style="margin:18px 0 10px">${renderGoalRingSvg(pct, 150)}</div>
          <p style="margin:0 0 14px"><b>${done}</b> dari <b>${goals.length}</b> tujuan selesai</p>
          <hr style="border:0;border-top:1px solid var(--border);margin:14px 0">
          <div class="muted" style="font-size:13.5px">${rows.length} hasil tes tercatat</div>
        </aside>

        <div style="display:grid;gap:18px">
          <div class="report-cards-grid">
            ${Object.entries(REPORT_NAMES)
              .map(([kind, name]) => {
                const latest = rows.find((r) => r.kind === kind);
                return `
                <article class="card">
                  <span class="eyebrow">${esc(name)}</span>
                  <h3 style="margin:8px 0 4px">${latest ? esc(describeResult(latest)) : 'Belum dikerjakan'}</h3>
                  <small class="muted">${latest ? formatDate(latest.created) : 'Mulai melalui menu Kenali Diri'}</small>
                </article>`;
              })
              .join('')}
          </div>

          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px">
              <h3 style="margin:0">Resume Perkembangan Diri</h3>
              <button class="btn sm primary" id="btn-gen-summary" ${rows.length ? '' : 'disabled'}>Perbarui Rangkuman</button>
            </div>
            <p id="summary-text" style="white-space:pre-wrap;line-height:1.75">${esc(data.summary || buildResumeText(rows))}</p>
            <small class="muted" id="summary-meta">${data.hasOpenAiKey ? 'Terhubung ke OpenAI / Engine Lokal' : 'Disusun oleh mesin rangkuman Wise Living'}</small>
          </div>
        </div>
      </div>
    </div>
    `,
    'results'
  );

  document.querySelector('#prog-back')?.addEventListener('click', renderHistory);
  document.querySelector('#btn-gen-summary')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Menyusun…';
    try {
      const res = await api('/api/report/summary', {});
      document.querySelector('#summary-text').textContent = res.summary;
      toast('Rangkuman berhasil diperbarui.', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Perbarui Rangkuman';
    }
  });
}

function getPrintDimensions(row) {
  const r = row.result;
  if (row.kind === 'natural') {
    return (r.disc?.scores || []).map((s, idx) => ({
      name: `#${idx + 1} ${s.colorName} (${s.letter}) · ${s.traitName}`,
      value: s.mean,
      max: 4,
      ratio: s.pctIndex / 100,
      color: s.hex,
      displayValue: `${s.sharePct}% · Mean ${s.mean.toFixed(2)} / 4,00`
    }));
  }
  if (row.kind === 'eq') return r.scores.map((s) => ({ name: s.name, value: s.score, max: 16 }));
  if (row.kind === 'dass') return r.scores.map((s) => ({ name: `${s.name} · ${s.level}`, value: s.score, max: 42 }));
  if (row.kind === 'iq') {
    return ['Verbal & Kata', 'Numerik & Deret Angka', 'Silogisme & Spasial'].map((name, i) => ({
      name,
      value: r.subscores[i],
      max: [12, 12, 8][i]
    }));
  }
  if (row.version === 'loc-ipc-v2') {
    return [
      { name: 'I · Internal', value: r.i_score ?? r.iScore, max: 36 },
      { name: 'P · Powerful Others', value: r.p_score ?? r.pScore, max: 32 },
      { name: 'C · Chance', value: r.c_score ?? r.cScore, max: 28 }
    ];
  }
  return [{ name: 'Skor versi lama', value: r.score, max: 100 }];
}

async function renderPrintReport(selectedId, participantData = null) {
  const data = participantData || (await api('/api/report'));
  const rows = data.rows;
  if (!rows.length) {
    toast('Belum ada hasil tes untuk dicetak.', 'error');
    return navigate('results');
  }
  const row = rows.find((r) => r.id === selectedId) || rows[0];
  const dimensions = getPrintDimensions(row);
  const isNatural = row.kind === 'natural';
  const locDimensions = isNatural
    ? (row.result.loc?.scores || []).map((s) => ({
        name: `${s.name} (${s.letter})`,
        value: s.mean,
        max: 4,
        ratio: s.pctIndex / 100,
        color: s.hex,
        displayValue: `Mean ${s.mean.toFixed(2)} / 4,00 (${s.pctIndex}%)`
      }))
    : null;
  const natInterp = isNatural ? row.result.interpretation || {} : null;

  const notes = {
    natural:
      'Gabungan DISC 28 butir dan Tes Pusat Kesadaran 24 butir berfungsi sebagai alat refleksi edukatif dan bahan percakapan konseling, bukan instrumen diagnosis klinis atau penentu tunggal kelayakan kerja.',
    eq: 'Skor tiap pilar merupakan penjumlahan 4 pernyataan (4–16). Total berada pada rentang 20–80.',
    iq: 'Setiap jawaban benar bernilai 1. Rentang konversi mengikuti tabel internal Wise Living; asesmen klinis memerlukan pengukuran baku oleh profesional.',
    dass: 'Skor tiap skala dihitung dari 7 pernyataan dikalikan 2. Hasil merupakan indikasi skrining mandiri, bukan diagnosis klinis.',
    loc: 'Skor merupakan penjumlahan langsung tiap dimensi sesuai jumlah soal masing-masing dimensi.'
  };

  const participantName = data.participant?.name || state.me.user.name;
  const resumeText = buildResumeText([row]);

  renderShell(
    `
    <div class="anim-enter">
      <div class="card no-print" style="margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <button class="btn sm" id="print-back">← Kembali</button>
          <select class="field" id="print-select" style="margin:0;max-width:340px">
            ${rows.map((r) => `<option value="${esc(r.id)}" ${r.id === row.id ? 'selected' : ''}>${esc(REPORT_NAMES[r.kind] || r.kind)} · ${formatDate(r.created)}</option>`).join('')}
          </select>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn" id="btn-print-a4">Cetak A4</button>
          <button class="btn primary" id="btn-download-pdf">Unduh PDF</button>
        </div>
      </div>
      <p id="print-status" class="muted no-print" role="status"></p>

      <article class="print-document">
        <div class="doc-header">
          <div>
            <img src="/assets/wise-living-logo.jpeg" alt="Wise Living" class="brand-logo" style="height:52px;margin-bottom:8px">
            <div class="eyebrow">Wise Living Assessment</div>
            <h1 style="margin:4px 0 0;font-size:26px">Laporan Hasil Asesmen</h1>
          </div>
          <span class="pill">Dokumen Pribadi A4</span>
        </div>

        <div class="doc-meta-grid">
          <div><small class="muted">Nama Peserta</small><div><b>${esc(participantName)}</b></div></div>
          <div><small class="muted">Modul Asesmen</small><div><b>${esc(REPORT_NAMES[row.kind] || row.kind)}</b></div></div>
          <div><small class="muted">Tanggal Asesmen</small><div><b>${formatDate(row.created)}</b></div></div>
        </div>

        <div class="dashboard-grid" style="margin-bottom:24px">
          <div class="card" style="background:#f8fbff">
            <span class="eyebrow">Hasil Utama</span>
            <h2 style="margin:8px 0">${esc(isNatural ? natInterp?.headline || describeResult(row) : describeResult(row))}</h2>
            <small class="muted">Versi: ${esc(row.version)}</small>
          </div>
          <div class="card">
            <h3 style="margin:0 0 12px">${isNatural ? 'Grafik Dominasi Warna (Tertinggi → Terendah)' : 'Rincian Skor Dimensi'}</h3>
            <div style="display:grid;gap:12px">
              ${dimensions
                .map(
                  (d) => `
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:13.5px;gap:8px">
                    <span style="display:inline-flex;align-items:center;gap:6px">
                      ${d.color ? `<span style="width:10px;height:10px;border-radius:3px;background:${d.color};display:inline-block"></span>` : ''}
                      ${esc(d.name)}
                    </span>
                    <b>${esc(d.displayValue || `${d.value} / ${d.max}`)}</b>
                  </div>
                  <div class="bar-track" style="margin-top:5px;height:12px">
                    <div class="bar-fill" style="width:${Math.max(4, Math.min(100, (d.ratio !== undefined ? d.ratio : d.value / d.max) * 100))}%;background:${d.color || 'var(--cyan)'}"></div>
                  </div>
                </div>`
                )
                .join('')}
            </div>
          </div>
        </div>

        ${
          locDimensions
            ? `<div class="card" style="margin-bottom:22px">
                 <h3 style="margin:0 0 12px">Pusat Kesadaran (Rata-rata Adil Skala 1–4)</h3>
                 ${renderLocNormalizedBars(row.result.loc.scores, row.result.loc.dominant)}
               </div>`
            : ''
        }

        ${
          isNatural && natInterp
            ? `<div style="margin-bottom:20px">
                 <h3 style="border-left:4px solid var(--cyan);padding-left:12px">Penjelasan Kombinasi Warna & Pusat Kesadaran (Interpretasi AI)</h3>
                 <p style="white-space:pre-wrap;line-height:1.75">${esc(natInterp.combinationSummary)}</p>
               </div>
               <div style="margin-bottom:20px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:14px;padding:18px 20px">
                 <h3 style="margin:0 0 10px;color:#166534">Saran Bertumbuh untuk Anda (Rekomendasi AI)</h3>
                 <p style="white-space:pre-wrap;line-height:1.8;margin:0">${esc(natInterp.growthAdvice)}</p>
               </div>`
            : `<div style="margin-bottom:20px">
                 <h3 style="border-left:4px solid var(--cyan);padding-left:12px">Ringkasan Hasil</h3>
                 <p style="white-space:pre-wrap;line-height:1.7">${esc(resumeText)}</p>
               </div>`
        }

        ${
          data.summary
            ? `<div style="margin-bottom:20px">
                 <h3 style="border-left:4px solid var(--indigo);padding-left:12px">Resume Perjalanan Keseluruhan</h3>
                 <p style="white-space:pre-wrap;line-height:1.7">${esc(data.summary)}</p>
               </div>`
            : ''
        }

        <div style="border-top:1px solid var(--border);padding-top:16px;font-size:13px" class="muted">
          <b>Catatan Penilaian:</b> ${esc(notes[row.kind] || '')}
        </div>
      </article>
    </div>
    `,
    participantData ? 'admin' : 'results'
  );

  document.querySelector('#print-back')?.addEventListener('click', () => {
    if (participantData) adminCtrl.renderParticipantDetail(participantData.participant.email);
    else navigate('results');
  });
  document.querySelector('#print-select')?.addEventListener('change', (e) => {
    renderPrintReport(e.target.value, participantData);
  });
  const statusEl = document.querySelector('#print-status');
  document.querySelector('#btn-print-a4')?.addEventListener('click', () => printReportDocument(statusEl));

  const pdfBtn = document.querySelector('#btn-download-pdf');
  pdfBtn?.addEventListener('click', () => {
    downloadReportPdf(
      {
        kind: row.kind,
        day: row.created.slice(0, 10),
        name: participantName,
        moduleName: REPORT_NAMES[row.kind] || row.kind,
        date: formatDate(row.created),
        description: isNatural ? natInterp?.headline || describeResult(row) : describeResult(row),
        version: row.version,
        dimensionsTitle: isNatural ? 'Grafik Dominasi Warna (Paling Dominan → Terendah)' : 'Rincian Skor Dimensi',
        dimensions,
        locDimensions,
        combinationSummary: natInterp?.combinationSummary || '',
        growthAdvice: natInterp?.growthAdvice || '',
        resume: resumeText,
        summary: data.summary || '',
        notes: notes[row.kind] || '',
        logoUrl: document.querySelector('.print-document img')?.src
      },
      statusEl,
      pdfBtn
    );
  });
}

// ---------- ROUTER & BOOTSTRAP ----------

const adminCtrl = createAdminController({
  api,
  esc,
  formatDate,
  reportNames: REPORT_NAMES,
  describeResult,
  toast,
  openModal,
  closeModal,
  confirmDialog,
  renderShell,
  navigate,
  getMeta: () => state.meta,
  getMe: () => state.me,
  openPrintReport: renderPrintReport
});

async function navigate(route, opts = {}) {
  try {
    if (!state.me) return renderLanding();
    if (route === 'home') return await renderHome();
    if (route === 'mapping') return renderMappingHub();
    if (route === 'journey') return await renderJourney(opts.stage ?? 0);
    if (route === 'results') return await renderHistory();
    if (route === 'admin') return await adminCtrl.renderAdminDashboard();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function bootstrap() {
  try {
    state.meta = await api('/api/meta');
    try {
      state.me = await api('/api/me');
    } catch {
      state.me = null;
    }
    if (state.me?.user?.active || state.me?.admin) {
      await navigate(state.me.admin && !state.me.user ? 'admin' : 'home');
    } else {
      renderLanding();
    }
  } catch (err) {
    appEl.innerHTML = `<div style="padding:40px;text-align:center"><h2>Gagal Memuat Wise Living</h2><p class="muted">${esc(err.message)}</p></div>`;
  }
}

bootstrap();
