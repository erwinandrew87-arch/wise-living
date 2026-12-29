export function createAdminController({
  api,
  esc,
  formatDate,
  reportNames,
  describeResult,
  toast,
  openModal,
  closeModal,
  confirmDialog,
  renderShell,
  navigate,
  getMeta,
  getMe,
  openPrintReport
}) {
  async function renderAdminDashboard() {
    const me = getMe();
    if (!me?.admin) return navigate('home');
    const users = await api('/api/admin/users');
    const meta = getMeta();

    renderShell(
      `
      <div class="anim-enter">
        <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:14px;margin-bottom:22px">
          <div>
            <span class="eyebrow">${me.superadmin ? 'Superadmin' : 'Admin & Konselor'}</span>
            <h1 style="margin:6px 0 4px">Pusat Pengelolaan Wise Living</h1>
            <p class="muted" style="margin:0">Kelola peserta, hak akses modul tes, kredensial, dan percakapan Help Center.</p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            ${me.superadmin ? '<button class="btn" id="btn-credentials">Kelola Login & Password</button>' : ''}
            <button class="btn primary" id="btn-support-inbox">Inbox Help Center</button>
          </div>
        </div>

        ${
          me.superadmin
            ? `
          <details class="card" style="margin-bottom:20px">
            <summary style="cursor:pointer;font-weight:700;color:var(--navy)">+ Daftarkan Peserta Baru</summary>
            <form id="admin-add-user" style="margin-top:16px">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
                <label class="form-label">Nama Lengkap<input class="field" name="name" required maxlength="100" placeholder="Contoh: Raka Pratama"></label>
                <label class="form-label">Alamat Email<input class="field" name="email" type="email" required maxlength="254" placeholder="raka@email.com"></label>
              </div>
              <button class="btn primary" type="submit">Simpan Peserta</button>
            </form>
          </details>
        `
            : ''
        }

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px">
            <h3 style="margin:0">Daftar Peserta (${users.length})</h3>
            <input class="field" id="admin-search" type="search" placeholder="Cari nama atau email…" style="max-width:300px;margin:0">
          </div>
          <div id="admin-user-list" style="display:grid;gap:10px"></div>
        </div>
      </div>
      `,
      'admin'
    );

    const listEl = document.querySelector('#admin-user-list');
    const searchEl = document.querySelector('#admin-search');

    const drawList = () => {
      const term = (searchEl?.value || '').trim().toLowerCase();
      const filtered = users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(term));
      listEl.innerHTML =
        filtered
          .map(
            (u) => `
          <div class="card" style="padding:16px 20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
            <div>
              <strong style="color:var(--navy);font-size:15.5px">${esc(u.name)}</strong>
              <div class="muted" style="font-size:13px">${esc(u.email)}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                <span class="pill ${u.active ? '' : 'danger'}">${u.active ? 'Aktif' : 'Nonaktif'}</span>
                <span class="pill info">${u.role === 'admin' ? 'Admin / Konselor' : u.role === 'superadmin' ? 'Superadmin' : 'Peserta'}</span>
                ${u.modules
                  .map((m) => {
                    const mod = meta.modules.find((x) => x.key === m);
                    return `<span class="pill warn">${esc(mod ? mod.key.toUpperCase() : m)}</span>`;
                  })
                  .join('')}
              </div>
            </div>
            <button class="btn sm" data-open-user="${esc(u.email)}">Detail & Laporan →</button>
          </div>`
          )
          .join('') || '<p class="muted">Belum ada peserta yang cocok dengan pencarian.</p>';

      listEl.querySelectorAll('[data-open-user]').forEach((btn) => {
        btn.addEventListener('click', () => renderParticipantDetail(btn.dataset.openUser));
      });
    };

    searchEl?.addEventListener('input', drawList);
    drawList();

    document.querySelector('#btn-credentials')?.addEventListener('click', () => renderCredentialsPanel(false));
    document.querySelector('#btn-support-inbox')?.addEventListener('click', () => renderSupportInbox());

    const addForm = document.querySelector('#admin-add-user');
    addForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = addForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        await api('/api/admin/users', {
          name: addForm.elements.name.value,
          email: addForm.elements.email.value,
          active: true,
          modules: ['loc', 'iq', 'eq', 'dass']
        });
        toast('Peserta berhasil didaftarkan dengan modul awal aktif.', 'success');
        renderAdminDashboard();
      } catch (err) {
        toast(err.message, 'error');
        btn.disabled = false;
      }
    });
  }

  async function renderParticipantDetail(email) {
    const me = getMe();
    const meta = getMeta();
    const [users, data] = await Promise.all([
      api('/api/admin/users'),
      api('/api/admin/participant-report?email=' + encodeURIComponent(email))
    ]);
    const u = users.find((x) => x.email === email);
    if (!u) {
      toast('Peserta tidak ditemukan.', 'error');
      return renderAdminDashboard();
    }

    renderShell(
      `
      <div class="anim-enter">
        <button class="btn sm" id="back-admin" style="margin-bottom:16px">← Kembali ke Daftar Peserta</button>
        <div class="card" style="margin-bottom:20px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:14px">
            <div>
              <h1 style="margin:0 0 4px">${esc(u.name)}</h1>
              <p class="muted" style="margin:0 0 10px">${esc(u.email)}</p>
              <span class="pill ${u.active ? '' : 'danger'}">${u.active ? 'Akun Aktif' : 'Dinonaktifkan'}</span>
              <span class="pill info">${u.role === 'admin' ? 'Admin / Konselor' : u.role === 'superadmin' ? 'Superadmin' : 'Peserta'}</span>
            </div>
          </div>
        </div>

        ${
          me.superadmin && u.role !== 'superadmin'
            ? `
          <div class="card" style="margin-bottom:20px">
            <h3>Akses Modul Asesmen & Peran</h3>
            <form id="access-form">
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:14px 0">
                ${meta.modules
                  .map(
                    (m) => `
                  <label class="choice-item" style="padding:10px 14px">
                    <input type="checkbox" name="${m.key}" ${u.modules.includes(m.key) ? 'checked' : ''}>
                    <span><b>${esc(m.name)}</b></span>
                  </label>`
                  )
                  .join('')}
              </div>
              <label class="form-label">Peran Akun
                <select class="field" name="role" style="max-width:340px">
                  <option value="participant" ${u.role !== 'admin' ? 'selected' : ''}>Peserta</option>
                  <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin / Konselor (baca hasil & pendampingan)</option>
                </select>
              </label>
              <div style="display:flex;gap:10px;flex-wrap:wrap">
                <button class="btn primary" type="submit">Simpan Perubahan Akses</button>
                <button class="btn ${u.active ? 'danger' : ''}" type="button" id="toggle-active-btn">
                  ${u.active ? 'Nonaktifkan Akun' : 'Aktifkan Kembali Akun'}
                </button>
              </div>
            </form>
          </div>
        `
            : ''
        }

        <div class="card" style="margin-bottom:20px">
          <h3>Ringkasan Perkembangan</h3>
          <p style="white-space:pre-wrap;line-height:1.75">${esc(data.summary)}</p>
        </div>

        <div class="card">
          <h3>Riwayat Hasil Asesmen (${data.rows.length})</h3>
          ${
            data.rows.length
              ? data.rows
                  .map(
                    (r, i) => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 0;border-bottom:1px solid var(--border)">
                  <div>
                    <strong>${esc(reportNames[r.kind] || r.kind)}</strong>
                    <div class="muted" style="font-size:13px">${esc(describeResult(r))} · ${formatDate(r.created)}</div>
                  </div>
                  <button class="btn sm" data-view-report="${i}">Lihat & Cetak</button>
                </div>`
                  )
                  .join('')
              : '<p class="muted">Peserta belum menyelesaikan asesmen.</p>'
          }
        </div>
      </div>
      `,
      'admin'
    );

    document.querySelector('#back-admin')?.addEventListener('click', () => renderAdminDashboard());
    document.querySelectorAll('[data-view-report]').forEach((btn) => {
      btn.addEventListener('click', () => openPrintReport(data.rows[Number(btn.dataset.viewReport)].id, data));
    });

    const accessForm = document.querySelector('#access-form');
    accessForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const selectedMods = meta.modules.filter((m) => accessForm.elements[m.key]?.checked).map((m) => m.key);
      try {
        await api('/api/admin/users', { email: u.email, name: u.name, active: Boolean(u.active), modules: selectedMods });
        await api('/api/admin/participant-role', { email: u.email, role: accessForm.elements.role.value });
        toast('Hak akses dan peran peserta tersimpan.', 'success');
        renderParticipantDetail(u.email);
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    document.querySelector('#toggle-active-btn')?.addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: u.active ? 'Nonaktifkan Akun?' : 'Aktifkan Kembali Akun?',
        message: u.active
          ? `Akses login untuk ${u.name} akan dihentikan sementara. Riwayat tetap tersimpan.`
          : `Aktifkan kembali akses login untuk ${u.name}?`,
        confirmLabel: u.active ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan'
      });
      if (!ok) return;
      try {
        await api('/api/admin/deactivate', { email: u.email, active: !u.active });
        toast(u.active ? 'Akun dinonaktifkan.' : 'Akun diaktifkan kembali.', 'success');
        renderParticipantDetail(u.email);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  async function renderCredentialsPanel(showDeleted = false) {
    const rows = await api('/api/admin/credentials');
    const filtered = rows.filter((r) => Boolean(r.deleted) === showDeleted);

    renderShell(
      `
      <div class="anim-enter">
        <button class="btn sm" id="cred-back" style="margin-bottom:16px">← Kembali ke Admin</button>
        <div class="card">
          <h2>Kelola Username & Password</h2>
          <p class="muted">Buat login peserta, reset password (minimal 8 karakter), atau arsipkan akun.</p>
          <div style="display:flex;gap:8px;margin-bottom:18px">
            <button class="btn sm ${!showDeleted ? 'primary' : ''}" id="tab-active-users">Pengguna Aktif</button>
            <button class="btn sm ${showDeleted ? 'primary' : ''}" id="tab-deleted-users">Pengguna Diarsipkan</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Nama</th><th>Email & Username</th><th>Aksi</th></tr></thead>
              <tbody>
                ${
                  filtered
                    .map(
                      (r, i) => `
                  <tr>
                    <td>
                      <b>${esc(r.name)}</b>
                      ${!r.active ? '<div class="muted" style="font-size:12px">Nonaktif</div>' : ''}
                    </td>
                    <td>
                      <div>${esc(r.email)}</div>
                      <small class="muted">${r.username ? 'Username: ' + esc(r.username) : 'Login belum dibuat'}</small>
                      ${r.requested ? '<div><span class="pill warn">Meminta reset password</span></div>' : ''}
                    </td>
                    <td>
                      ${
                        showDeleted
                          ? `<button class="btn sm" data-restore="${i}">Pulihkan Akun</button>`
                          : `<div style="display:flex;gap:8px;flex-wrap:wrap">
                               <button class="btn sm" data-reset="${i}">${r.username ? 'Reset Password' : 'Buat Login'}</button>
                               <button class="btn sm danger" data-archive="${i}">Arsipkan</button>
                             </div>`
                      }
                    </td>
                  </tr>`
                    )
                    .join('') || '<tr><td colspan="3" class="muted">Tidak ada data pengguna.</td></tr>'
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
      `,
      'admin'
    );

    document.querySelector('#cred-back')?.addEventListener('click', () => renderAdminDashboard());
    document.querySelector('#tab-active-users')?.addEventListener('click', () => renderCredentialsPanel(false));
    document.querySelector('#tab-deleted-users')?.addEventListener('click', () => renderCredentialsPanel(true));

    document.querySelectorAll('[data-reset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = filtered[Number(btn.dataset.reset)];
        openModal({
          title: row.username ? 'Reset Password Peserta' : 'Buat Login Peserta',
          body: `
            <p class="muted"><b>${esc(row.name)}</b> (${esc(row.email)})</p>
            <form id="reset-cred-form">
              <label class="form-label">Username atau Email
                <input class="field" name="username" value="${esc(row.username || row.email)}" ${row.username ? 'readonly' : ''} required>
              </label>
              <label class="form-label">Password Baru (min. 8 karakter)
                <input class="field" type="password" name="password" minlength="8" maxlength="128" required>
              </label>
              <label class="form-label">Ulangi Password Baru
                <input class="field" type="password" name="confirm" minlength="8" maxlength="128" required>
              </label>
              <button class="btn primary" type="submit" style="width:100%">Simpan Kredensial</button>
            </form>
          `
        });
        const form = document.querySelector('#reset-cred-form');
        form?.addEventListener('submit', async (e) => {
          e.preventDefault();
          if (form.elements.password.value !== form.elements.confirm.value) {
            return toast('Pengulangan password tidak sama.', 'error');
          }
          try {
            await api('/api/admin/credentials', {
              email: row.email,
              username: form.elements.username.value,
              password: form.elements.password.value
            });
            closeModal();
            toast('Password peserta diperbarui.', 'success');
            renderCredentialsPanel(false);
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
    });

    document.querySelectorAll('[data-archive]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const row = filtered[Number(btn.dataset.archive)];
        const ok = await confirmDialog({
          title: 'Arsipkan Akun?',
          message: `Akun ${row.name} akan disembunyikan dan sesi loginnya dihentikan. Data tes tetap tersimpan.`,
          confirmLabel: 'Ya, Arsipkan'
        });
        if (!ok) return;
        try {
          await api('/api/admin/archive-account', { email: row.email, restore: false });
          toast('Akun diarsipkan.', 'success');
          renderCredentialsPanel(false);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    document.querySelectorAll('[data-restore]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const row = filtered[Number(btn.dataset.restore)];
        try {
          await api('/api/admin/archive-account', { email: row.email, restore: true });
          toast('Akun dipulihkan (status nonaktif). Aktifkan lewat Detail Peserta.', 'success');
          renderCredentialsPanel(true);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  async function renderSupportInbox() {
    const cases = await api('/api/support');
    renderShell(
      `
      <div class="anim-enter">
        <button class="btn sm" id="inbox-back" style="margin-bottom:16px">← Kembali ke Admin</button>
        <div class="card">
          <span class="eyebrow">Help Center · Konselor</span>
          <h1 style="margin:6px 0 8px">Inbox Pendampingan Peserta</h1>
          <p class="muted">Pilih percakapan untuk melihat hasil tes yang dibagikan, membalas pesan, dan menulis evaluasi.</p>
          <div style="display:grid;gap:10px;margin-top:18px">
            ${
              cases
                .map(
                  (c) => `
              <button class="card" data-case-id="${esc(c.id)}" style="text-align:left;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px">
                <div>
                  <strong style="color:var(--navy)">${esc(c.name || c.email)}</strong>
                  <div class="muted" style="font-size:13.5px">${esc(c.topic)}</div>
                  <small class="muted">Diperbarui ${formatDate(c.updated)}</small>
                </div>
                <span class="pill ${c.status === 'Selesai' ? '' : c.status === 'Dalam Pendampingan' ? 'info' : 'warn'}">${esc(c.status)}</span>
              </button>`
                )
                .join('') || '<p class="muted">Belum ada permintaan pendampingan dari peserta.</p>'
            }
          </div>
        </div>
      </div>
      `,
      'admin'
    );

    document.querySelector('#inbox-back')?.addEventListener('click', () => renderAdminDashboard());
    document.querySelectorAll('[data-case-id]').forEach((btn) => {
      btn.addEventListener('click', () => renderSupportCase(btn.dataset.caseId, true));
    });
  }

  async function renderSupportCase(caseId, fromAdmin = false) {
    const me = getMe();
    const { record, messages, shared } = await api('/api/support/case?id=' + encodeURIComponent(caseId));

    renderShell(
      `
      <div class="anim-enter">
        <button class="btn sm" id="case-back" style="margin-bottom:16px">← Kembali ke Daftar Percakapan</button>
        <div class="dashboard-grid" style="grid-template-columns:${shared ? '1.25fr 0.75fr' : '1fr'}">
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:16px">
              <div>
                <span class="eyebrow">Tumbuh Bersama · Help Center</span>
                <h2 style="margin:6px 0 4px">${esc(record.topic)}</h2>
              </div>
              <span class="pill ${record.status === 'Selesai' ? '' : 'info'}">${esc(record.status)}</span>
            </div>

            <div class="chat-stream">
              ${messages
                .map(
                  (m) => `
                <div class="chat-bubble ${m.author === 'Help Center' ? 'from-counselor' : 'from-participant'}">
                  <small>${esc(m.author)} · ${formatDate(m.created)}</small>
                  <p>${esc(m.body)}</p>
                </div>`
                )
                .join('')}
            </div>

            <form id="case-reply-form" style="margin-top:20px">
              <label class="form-label">Balas Pesan
                <textarea class="field" name="body" rows="3" required placeholder="Tulis pesan pendampingan…"></textarea>
              </label>
              <button class="btn primary" type="submit">Kirim Pesan</button>
            </form>
          </div>

          ${
            me.admin
              ? `
            <div style="display:grid;gap:18px">
              ${
                shared
                  ? `
                <div class="card">
                  <h3>Data yang Dibagikan Peserta</h3>
                  <details open>
                    <summary style="cursor:pointer;font-weight:700;color:var(--cyan)">Hasil Asesmen (${shared.rows.length})</summary>
                    <div style="margin-top:10px;display:grid;gap:8px">
                      ${shared.rows
                        .map(
                          (row) => `<div style="font-size:13.5px;border-bottom:1px solid var(--border);padding-bottom:6px"><b>${esc(reportNames[row.kind] || row.kind)}</b><br><span class="muted">${esc(describeResult(row))}</span></div>`
                        )
                        .join('') || '<p class="muted">Belum ada hasil tes.</p>'}
                    </div>
                  </details>
                  <details style="margin-top:14px">
                    <summary style="cursor:pointer;font-weight:700;color:var(--cyan)">Tujuan & Catatan Dibagikan</summary>
                    <div style="margin-top:10px;font-size:13.5px">
                      ${shared.goals.map((g) => `<p><b>${esc(g.title)}</b> (${g.done ? 'Tercapai' : 'Berproses'})</p>`).join('')}
                      ${shared.daily.map((d) => `<p><b>${esc(d.day)} (Mood ${d.mood}/5):</b> ${esc(d.action)}</p>`).join('')}
                    </div>
                  </details>
                </div>`
                  : ''
              }

              <div class="card">
                <h3>Status Pendampingan</h3>
                <form id="case-status-form">
                  <select class="field" name="status">
                    ${['Terbuka', 'Dalam Pendampingan', 'Selesai']
                      .map((s) => `<option ${record.status === s ? 'selected' : ''}>${s}</option>`)
                      .join('')}
                  </select>
                  <button class="btn" type="submit">Perbarui Status</button>
                </form>
              </div>

              <div class="card">
                <h3>Tulis Evaluasi Berkala</h3>
                <form id="case-review-form">
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
                    <label class="form-label">Mulai<input class="field" type="date" name="start" required></label>
                    <label class="form-label">Akhir<input class="field" type="date" name="end" required></label>
                  </div>
                  <label class="form-label">Kekuatan & Kemajuan<textarea class="field" name="strengths" rows="2" required></textarea></label>
                  <label class="form-label">Fokus Pengembangan<textarea class="field" name="focus" rows="2" required></textarea></label>
                  <label class="form-label">Langkah Disepakati<textarea class="field" name="nextStep" rows="2" required></textarea></label>
                  <button class="btn primary" type="submit" style="width:100%">Simpan Evaluasi</button>
                </form>
              </div>
            </div>`
              : ''
          }
        </div>
      </div>
      `,
      fromAdmin ? 'admin' : 'journey'
    );

    document.querySelector('#case-back')?.addEventListener('click', () => {
      if (fromAdmin || me.admin) renderSupportInbox();
      else navigate('journey', { stage: 1 });
    });

    document.querySelector('#case-reply-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      try {
        await api('/api/support/case?id=' + encodeURIComponent(caseId), { body: form.elements.body.value });
        toast('Pesan terkirim.', 'success');
        renderSupportCase(caseId, fromAdmin);
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    document.querySelector('#case-status-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/support/case?id=' + encodeURIComponent(caseId), {
          action: 'status',
          status: e.currentTarget.elements.status.value
        });
        toast('Status pendampingan diperbarui.', 'success');
        renderSupportCase(caseId, fromAdmin);
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    document.querySelector('#case-review-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      try {
        await api('/api/journey/review', {
          caseId,
          start: f.elements.start.value,
          end: f.elements.end.value,
          strengths: f.elements.strengths.value,
          focus: f.elements.focus.value,
          nextStep: f.elements.nextStep.value
        });
        toast('Evaluasi tersimpan untuk peserta.', 'success');
        renderSupportCase(caseId, fromAdmin);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  return {
    renderAdminDashboard,
    renderParticipantDetail,
    renderCredentialsPanel,
    renderSupportInbox,
    renderSupportCase
  };
}
