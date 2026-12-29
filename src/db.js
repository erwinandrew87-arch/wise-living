import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { hashPassword, SUPERADMIN_EMAIL } from './auth.js';
import { scoreLoc, scoreNatural, scoreEq, scoreIq, scoreDass, NATURAL_VERSION } from './scoring.js';

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS participants (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  modules TEXT NOT NULL DEFAULT '[]',
  created TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS participant_roles (
  email TEXT PRIMARY KEY,
  role TEXT NOT NULL DEFAULT 'participant'
);
CREATE TABLE IF NOT EXISTS credentials (
  email TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  revision TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  revision TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS auth_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  until_time INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS archived_accounts (
  email TEXT PRIMARY KEY,
  deleted TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS recovery_requests (
  email TEXT PRIMARY KEY,
  requested INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  answers TEXT NOT NULL,
  score INTEGER NOT NULL,
  s_count INTEGER NOT NULL,
  ts_count INTEGER NOT NULL,
  s_score INTEGER NOT NULL,
  ts_score INTEGER NOT NULL,
  created TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS loc_attempts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  answers TEXT NOT NULL,
  i_score INTEGER NOT NULL,
  p_score INTEGER NOT NULL,
  c_score INTEGER NOT NULL,
  dominant TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT 'loc-ipc-v2',
  created TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS test_results (
  id TEXT NOT NULL,
  email TEXT NOT NULL,
  kind TEXT NOT NULL,
  version TEXT NOT NULL,
  result TEXT NOT NULL,
  created TEXT NOT NULL,
  PRIMARY KEY(email, id)
);
CREATE INDEX IF NOT EXISTS results_by_owner ON test_results(email, created);
CREATE TABLE IF NOT EXISTS journals (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  title TEXT NOT NULL,
  story TEXT NOT NULL,
  created TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS growth_goals (
  id TEXT NOT NULL,
  email TEXT NOT NULL,
  title TEXT NOT NULL,
  due TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  created TEXT NOT NULL,
  PRIMARY KEY(email, id)
);
CREATE TABLE IF NOT EXISTS goal_details (
  email TEXT NOT NULL,
  goal_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  steps TEXT NOT NULL,
  measure TEXT NOT NULL,
  PRIMARY KEY(email, goal_id)
);
CREATE TABLE IF NOT EXISTS daily_checkins (
  email TEXT NOT NULL,
  id TEXT NOT NULL,
  day TEXT NOT NULL,
  mood INTEGER NOT NULL,
  goal_id TEXT,
  action TEXT NOT NULL,
  obstacle TEXT NOT NULL,
  learning TEXT NOT NULL,
  need TEXT NOT NULL,
  shared INTEGER NOT NULL DEFAULT 0,
  created TEXT NOT NULL,
  PRIMARY KEY(email, id)
);
CREATE TABLE IF NOT EXISTS support_cases (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  topic TEXT NOT NULL,
  status TEXT NOT NULL,
  share_mapping INTEGER NOT NULL,
  created TEXT NOT NULL,
  updated TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS support_messages (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL,
  author TEXT NOT NULL,
  body TEXT NOT NULL,
  created TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS journey_reviews (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  case_id TEXT NOT NULL,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  strengths TEXT NOT NULL,
  focus TEXT NOT NULL,
  next_step TEXT NOT NULL,
  created TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS life_plans (
  id TEXT NOT NULL,
  email TEXT NOT NULL,
  horizon TEXT NOT NULL,
  direction TEXT NOT NULL,
  reason TEXT NOT NULL,
  first_step TEXT NOT NULL,
  created TEXT NOT NULL,
  PRIMARY KEY(email, id)
);
CREATE TABLE IF NOT EXISTS report_summaries (
  email TEXT PRIMARY KEY,
  fingerprint TEXT NOT NULL,
  content TEXT NOT NULL,
  created TEXT NOT NULL
);
`;

function dayOffset(daysAgo) {
  const d = new Date(Date.now() - daysAgo * 86400000);
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

function isoOffset(daysAgo) {
  return new Date(Date.now() - daysAgo * 86400000).toISOString();
}

export function openDatabase(dbPath = process.env.WISE_DB_PATH || path.join(process.cwd(), 'data', 'wise-living.db')) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA_SQL);
  return db;
}

export function seedDemoData(db) {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM participants').get();
  if (existing.count > 0) {
    // Ensure existing accounts with legacy 'loc' or 'dna' also receive the unified 'natural' module
    const rows = db.prepare('SELECT email, modules FROM participants').all();
    for (const row of rows) {
      const mods = JSON.parse(row.modules || '[]');
      if ((mods.includes('loc') || mods.includes('dna')) && !mods.includes('natural')) {
        mods.unshift('natural');
        db.prepare('UPDATE participants SET modules = ? WHERE email = ?').run(JSON.stringify([...new Set(mods)]), row.email);
      }
    }
    const demoNatural = db
      .prepare("SELECT id FROM test_results WHERE email = 'peserta@wiseliving.id' AND kind = 'natural'")
      .get();
    if (!demoNatural && db.prepare("SELECT email FROM participants WHERE email = 'peserta@wiseliving.id'").get()) {
      const discSample = [3, 4, 3, 2, 3, 4, 3, 2, 2, 4, 3, 2, 3, 4, 3, 2, 3, 4, 3, 2, 3, 4, 2, 2, 2, 1, 2, 3];
      const locSample = [4, 3, 4, 2, 2, 2, 2, 3, 2, 3, 2, 2, 3, 2, 2, 2, 4, 2, 2, 3, 3, 3, 4, 2];
      const natScore = scoreNatural(discSample, locSample);
      db.prepare('INSERT INTO test_results(id, email, kind, version, result, created) VALUES (?, ?, ?, ?, ?, ?)').run(
        crypto.randomUUID(),
        'peserta@wiseliving.id',
        'natural',
        NATURAL_VERSION,
        JSON.stringify(natScore),
        isoOffset(1)
      );
    }
    return;
  }

  const insertAccount = (email, name, username, password, role, modules) => {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt);
    db.prepare('INSERT INTO participants(email, name, active, modules, created) VALUES (?, ?, 1, ?, ?)').run(
      email,
      name,
      JSON.stringify(modules),
      isoOffset(10)
    );
    db.prepare('INSERT INTO participant_roles(email, role) VALUES (?, ?)').run(email, role);
    db.prepare('INSERT INTO credentials(email, username, salt, hash, revision) VALUES (?, ?, ?, ?, ?)').run(
      email,
      username,
      salt,
      hash,
      crypto.randomUUID()
    );
  };

  db.exec('BEGIN');
  try {
    insertAccount(SUPERADMIN_EMAIL, 'Erwin Andrew (Superadmin)', 'admin', 'wiseliving123', 'superadmin', [
      'natural',
      'iq',
      'eq',
      'sq',
      'dass'
    ]);
    insertAccount('konselor@wiseliving.id', 'Dr. Clara Wijaya (Konselor)', 'konselor', 'konselor123', 'admin', [
      'natural',
      'iq',
      'eq',
      'dass'
    ]);
    const demoEmail = 'peserta@wiseliving.id';
    insertAccount(demoEmail, 'Nadia Kirana', 'peserta', 'peserta123', 'participant', ['natural', 'iq', 'eq', 'dass']);

    // Seed unified Natural (DISC 28 + LOC 24) result
    const discSample = [3, 4, 3, 2, 3, 4, 3, 2, 2, 4, 3, 2, 3, 4, 3, 2, 3, 4, 3, 2, 3, 4, 2, 2, 2, 1, 2, 3];
    const locAnswers = [
      4, 3, 4, 2, 2, 2, 2, 3,
      2, 3, 2, 2, 3, 2, 2, 2,
      4, 2, 2, 3, 3, 3, 4, 2
    ];
    const natScore = scoreNatural(discSample, locAnswers);
    db.prepare('INSERT INTO test_results(id, email, kind, version, result, created) VALUES (?, ?, ?, ?, ?, ?)').run(
      crypto.randomUUID(),
      demoEmail,
      'natural',
      NATURAL_VERSION,
      JSON.stringify(natScore),
      isoOffset(1)
    );

    // Seed LOC-IPC v2 legacy record for backward compatibility
    const locScore = scoreLoc(locAnswers);
    db.prepare(
      'INSERT INTO loc_attempts(id, email, answers, i_score, p_score, c_score, dominant, version, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      crypto.randomUUID(),
      demoEmail,
      JSON.stringify(locAnswers),
      locScore.iScore,
      locScore.pScore,
      locScore.cScore,
      JSON.stringify(locScore.dominant),
      locScore.version,
      isoOffset(5)
    );

    // Seed EQ result
    const eqAnswers = [4, 3, 4, 3, 3, 3, 3, 3, 4, 3, 4, 3, 4, 3, 3, 3, 3, 2, 3, 3];
    const eqScore = scoreEq(eqAnswers);
    db.prepare('INSERT INTO test_results(id, email, kind, version, result, created) VALUES (?, ?, ?, ?, ?, ?)').run(
      crypto.randomUUID(),
      demoEmail,
      'eq',
      'eq-v1',
      JSON.stringify(eqScore),
      isoOffset(4)
    );

    // Seed IQ result
    const iqAnswers = [
      'B', 'C', 'D', 'B', 'B', 'B', 'C', 'B', 'A', 'B', 'A', 'D',
      'B', 'B', 'C', 'B', 'B', 'A', 'B', 'B', 'B', 'A', 'B', 'B',
      'B', 'C', 'B', 'C', 'B', 'C', 'A', 'B'
    ];
    const iqScore = scoreIq(iqAnswers);
    db.prepare('INSERT INTO test_results(id, email, kind, version, result, created) VALUES (?, ?, ?, ?, ?, ?)').run(
      crypto.randomUUID(),
      demoEmail,
      'iq',
      'iq-v1',
      JSON.stringify(iqScore),
      isoOffset(3)
    );

    // Seed DASS-21 result
    const dassAnswers = [1, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0];
    const dassScore = scoreDass(dassAnswers);
    db.prepare('INSERT INTO test_results(id, email, kind, version, result, created) VALUES (?, ?, ?, ?, ?, ?)').run(
      crypto.randomUUID(),
      demoEmail,
      'dass',
      'dass-adapted-v1',
      JSON.stringify(dassScore),
      isoOffset(2)
    );

    // Seed Goals
    const g1 = crypto.randomUUID();
    const g2 = crypto.randomUUID();
    const g3 = crypto.randomUUID();
    db.prepare('INSERT INTO growth_goals(id, email, title, due, done, created) VALUES (?, ?, ?, ?, ?, ?)').run(
      g1,
      demoEmail,
      'Menyampaikan 1 ide terstruktur di rapat mingguan',
      dayOffset(-7),
      0,
      isoOffset(4)
    );
    db.prepare('INSERT INTO goal_details(email, goal_id, reason, steps, measure) VALUES (?, ?, ?, ?, ?)').run(
      demoEmail,
      g1,
      'Melatih keterampilan sosial dan kepercayaan diri menyampaikan perspektif.',
      'Menyiapkan 2 poin catatan sebelum rapat dan mengucapkannya di 15 menit pertama.',
      'Berhasil menyampaikan ide minimal 1x per minggu selama 3 minggu.'
    );
    db.prepare('INSERT INTO growth_goals(id, email, title, due, done, created) VALUES (?, ?, ?, ?, ?, ?)').run(
      g2,
      demoEmail,
      'Jeda napas 3 menit sebelum merespons situasi tegang',
      dayOffset(-14),
      0,
      isoOffset(3)
    );
    db.prepare('INSERT INTO goal_details(email, goal_id, reason, steps, measure) VALUES (?, ?, ?, ?, ?)').run(
      demoEmail,
      g2,
      'Menjaga pengelolaan diri agar keputusan lebih tenang.',
      'Saat mulai terpicu, tarik napas 4 detik sebelum membalas pesan atau berbicara.',
      'Tercatat berhasil pada minimal 5 hari dalam seminggu.'
    );
    db.prepare('INSERT INTO growth_goals(id, email, title, due, done, created) VALUES (?, ?, ?, ?, ?, ?)').run(
      g3,
      demoEmail,
      'Menulis refleksi syukur & pembelajaran setiap malam',
      dayOffset(1),
      1,
      isoOffset(6)
    );
    db.prepare('INSERT INTO goal_details(email, goal_id, reason, steps, measure) VALUES (?, ?, ?, ?, ?)').run(
      demoEmail,
      g3,
      'Membangun kesadaran diri yang konsisten.',
      'Menulis 3 kalimat refleksi sebelum tidur.',
      'Tercapai 5 hari berturut-turut.'
    );

    // Seed 5 Daily Check-ins
    const dailySeeds = [
      [4, 3, g3, 'Menulis catatan refleksi malam sebelum tidur.', 'Terlambat mulai karena lelah.', 'Tidur lebih nyenyak saat pikiran tertuang.', '', 1],
      [3, 4, g2, 'Berhasil jeda 3 menit sebelum membalas email yang menuntut.', 'Sempat ingin langsung membalas cepat.', 'Respons tenang menghasilkan diskusi yang jauh lebih kooperatif.', '', 1],
      [2, 3, g1, 'Membuat 2 poin catatan untuk rapat evaluasi besok.', 'Ragu apakah ide cukup relevan.', 'Menulis poin membuat pikiran lebih jernih.', 'Minta masukan konselor soal cara membuka pembicaraan.', 1],
      [1, 5, g1, 'Berani menyampaikan usulan alur kerja baru di rapat tim.', 'Jantung berdebar di awal.', 'Rekan kerja menyambut baik dan memberi masukan membangun.', '', 1],
      [0, 4, g2, 'Melakukan latihan pernapasan 4 detik saat jadwal berubah mendadak.', 'Kaget dengan perubahan mendadak.', 'Tetap fokus menyusun ulang prioritas tanpa panik.', '', 0]
    ];
    for (const [daysAgo, mood, goalId, action, obstacle, learning, need, shared] of dailySeeds) {
      db.prepare(
        'INSERT INTO daily_checkins(email, id, day, mood, goal_id, action, obstacle, learning, need, shared, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(demoEmail, crypto.randomUUID(), dayOffset(daysAgo), mood, goalId, action, obstacle, learning, need, shared, isoOffset(daysAgo));
    }

    // Seed Support Case & Counselor Evaluation
    const caseId = crypto.randomUUID();
    db.prepare('INSERT INTO support_cases(id, email, topic, status, share_mapping, created, updated) VALUES (?, ?, ?, ?, 1, ?, ?)').run(
      caseId,
      demoEmail,
      'Memahami hasil EQ & melatih keterampilan sosial di tim',
      'Dalam Pendampingan',
      isoOffset(3),
      isoOffset(1)
    );
    db.prepare('INSERT INTO support_messages(id, case_id, author, body, created) VALUES (?, ?, ?, ?, ?)').run(
      crypto.randomUUID(),
      caseId,
      'Peserta',
      'Halo Dok, hasil EQ saya menunjukkan Kesadaran Diri dan Motivasi paling tinggi, tapi Keterampilan Sosial lebih rendah. Bagaimana langkah praktis melatihnya?',
      isoOffset(3)
    );
    db.prepare('INSERT INTO support_messages(id, case_id, author, body, created) VALUES (?, ?, ?, ?, ?)').run(
      crypto.randomUUID(),
      caseId,
      'Help Center',
      'Halo Nadia! Kekuatan Kesadaran Diri dan Motivasi Anda adalah modal besar. Kita bisa mulai dari langkah kecil yang terukur: menyiapkan 1–2 poin singkat sebelum rapat, lalu mempraktikkan teknik mendengarkan aktif. Saya lihat di catatan harian Anda sudah berhasil mencobanya — luar biasa!',
      isoOffset(1)
    );
    db.prepare(
      'INSERT INTO journey_reviews(id, email, case_id, period_start, period_end, strengths, focus, next_step, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      crypto.randomUUID(),
      demoEmail,
      caseId,
      dayOffset(6),
      dayOffset(0),
      'Konsistensi check-in harian dan keberanian mulai menyampaikan ide dalam rapat tim.',
      'Menjaga ketenangan saat situasi mendadak dan terus melatih komunikasi asertif.',
      'Lanjutkan latihan jeda napas dan evaluasi ulang perkembangan dua minggu lagi.',
      isoOffset(1)
    );

    // Seed Life Plan
    db.prepare('INSERT INTO life_plans(id, email, horizon, direction, reason, first_step, created) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      crypto.randomUUID(),
      demoEmail,
      '3 bulan',
      'Menjadi pribadi yang tenang mengambil keputusan dan komunikatif dalam kolaborasi tim.',
      'Agar potensi nalar dan motivasi internal berdampak lebih luas bagi tim dan kehidupan pribadi.',
      'Menjadwalkan sesi refleksi mingguan setiap Jumat sore dan mempertahankan check-in harian.',
      isoOffset(2)
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
