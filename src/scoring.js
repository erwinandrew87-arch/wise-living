export const IPC_VERSION = 'loc-ipc-v2';
export const NATURAL_VERSION = 'natural-disc28-loc24-v1';

export const IPC_ITEMS = {
  I: [1, 2, 3, 8, 10, 13, 17, 20, 23],
  P: [4, 5, 7, 9, 11, 14, 18, 22],
  C: [6, 12, 15, 16, 19, 21, 24]
};

export const VALID_MODULES = ['natural', 'loc', 'iq', 'eq', 'sq', 'purpose', 'dass', 'dna'];

export const DISC_META = {
  DISC_D: {
    key: 'DISC_D',
    letter: 'D',
    colorName: 'Merah',
    traitName: 'Dominance (Arah & Hasil)',
    hex: '#DC2626',
    softHex: '#FEF2F2',
    shortTraits: 'tegas, langsung pada inti persoalan, berani mengambil inisiatif, dan fokus pada hasil nyata'
  },
  DISC_I: {
    key: 'DISC_I',
    letter: 'I',
    colorName: 'Kuning',
    traitName: 'Influence (Interaksi & Pengaruh)',
    hex: '#D97706',
    softHex: '#FFFBEB',
    shortTraits: 'hangat, komunikatif, antusias membangun suasana, dan mudah menginspirasi orang lain'
  },
  DISC_S: {
    key: 'DISC_S',
    letter: 'S',
    colorName: 'Hijau',
    traitName: 'Steadiness (Dukungan & Kestabilan)',
    hex: '#16A34A',
    softHex: '#F0FDF4',
    shortTraits: 'tenang, sabar, konsisten menjaga harmoni, dan setia mendampingi proses tim'
  },
  DISC_C: {
    key: 'DISC_C',
    letter: 'C',
    colorName: 'Ungu',
    traitName: 'Conscientiousness (Ketelitian & Standar)',
    hex: '#7C3AED',
    softHex: '#F5F3FF',
    shortTraits: 'sistematis, teliti pada detail dan fakta, serta menjaga kualitas dan ketepatan kerja'
  }
};

export const LOC_META = {
  LOC_I: {
    key: 'LOC_I',
    letter: 'I',
    name: 'Internal',
    hex: '#0F766E',
    meaning: 'yakin bahwa arah dan hasil hidup banyak ditentukan oleh usaha, pilihan, serta kemampuan diri sendiri'
  },
  LOC_P: {
    key: 'LOC_P',
    letter: 'P',
    name: 'Powerful Others',
    hex: '#4338CA',
    meaning: 'cenderung mempertimbangkan atau merasa keputusan hidup banyak dipengaruhi oleh figur berwenang maupun orang sekitar'
  },
  LOC_C: {
    key: 'LOC_C',
    letter: 'C',
    name: 'Chance',
    hex: '#C2410C',
    meaning: 'cenderung melihat keberuntungan, takdir, dan situasi tak terduga memegang porsi besar dalam hasil yang terjadi'
  }
};

const MATRIX_4X3 = {
  DISC_D: {
    LOC_I: {
      archetype: 'Penggerak Mandiri',
      summary: 'Anda tegas, berorientasi solusi, dan percaya diri mengeksekusi rencana dengan kendali penuh di tangan sendiri.',
      watch: 'Rawan mengabaikan batas energi pribadi atau masukan pelengkap dari rekan tim.',
      grow: 'Latih mendengarkan sudut pandang tim sebelum memutuskan langkah besar agar eksekusi makin matang.'
    },
    LOC_P: {
      archetype: 'Tegas Namun Peka Otoritas',
      summary: 'Anda berani memimpin dan mengarahkan, tetapi keputusan Anda kadang tertekan atau sangat reaktif terhadap ekspektasi atasan maupun keluarga.',
      watch: 'Konflik batin antara keinginan bergerak cepat dan keharusan menyenangkan figur otoritas.',
      grow: 'Latih komunikasi asertif dan negosiasi berbasis data agar tetap mandiri tanpa memicu gesekan.'
    },
    LOC_C: {
      archetype: 'Pengambil Risiko Cepat',
      summary: 'Anda berani bertindak cepat menghadapi tantangan, namun ketika hasil meleset Anda mudah menganggapnya sebagai faktor nasib.',
      watch: 'Keputusan impulsif tanpa evaluasi pola kesalahan yang sebenarnya bisa dikendalikan.',
      grow: 'Biasakan melakukan review singkat pasca-keputusan untuk membedakan mana faktor usaha dan mana faktor luar.'
    }
  },
  DISC_I: {
    LOC_I: {
      archetype: 'Pengaruh Berbasis Aksi',
      summary: 'Anda antusias, hangat, sekaligus proaktif mewujudkan ide-ide besar bersama orang lain dengan keyakinan usaha pribadi.',
      watch: 'Sering terlalu bersemangat mengambil banyak komitmen sekaligus hingga energi tersebar.',
      grow: 'Fokuskan antusiasme pada 1–2 prioritas utama sampai tuntas sebelum membuka inisiatif baru.'
    },
    LOC_P: {
      archetype: 'Pencari Validasi Sosial',
      summary: 'Anda sangat mudah membangun kedekatan sosial, tetapi langkah Anda sering menunggu persetujuan atau penerimaan orang sekitar.',
      watch: 'Menunda keputusan penting hanya karena khawatir mengecewakan atau tidak disukai orang lain.',
      grow: 'Latih keberanian mengambil sikap mandiri dalam keputusan kecil sehari-hari meski berbeda pendapat.'
    },
    LOC_C: {
      archetype: 'Optimis Tanpa Kontrol',
      summary: 'Anda penuh energi positif dan selalu percaya "nanti pasti ada jalan", sehingga kerap bergantung pada momentum keberuntungan.',
      watch: 'Ide-ide cemerlang berhenti di tahap wacana karena kurangnya tindak lanjut terstruktur.',
      grow: 'Pasangkan semangat Anda dengan daftar langkah konkret harian dan jadwal evaluasi mingguan.'
    }
  },
  DISC_S: {
    LOC_I: {
      archetype: 'Penjaga Konsisten Mandiri',
      summary: 'Anda tenang, sabar, dan memiliki kendali diri yang stabil untuk menuntaskan tanggung jawab tanpa banyak drama.',
      watch: 'Terlalu nyaman dengan rutinitas yang sudah berjalan sehingga lambat merespons perubahan mendadak.',
      grow: 'Latih mengambil langkah kecil mencoba cara baru secara berkala agar keluwesan Anda ikut bertumbuh.'
    },
    LOC_P: {
      archetype: 'Pendukung Rentan Terbebani',
      summary: 'Anda sangat setia membantu dan menjaga harmoni, namun kerap sulit berkata "tidak" ketika figur sekitar memberi tekanan.',
      watch: 'Memendam kelelahan demi menjaga perasaan orang lain.',
      grow: 'Bangun batasan sehat (healthy boundaries) dengan menyampaikan kapasitas Anda secara sopan namun jelas.'
    },
    LOC_C: {
      archetype: 'Mengalir Mengikuti Arus',
      summary: 'Anda nyaman menjaga ketenangan dan menerima keadaan apa adanya, namun cenderung pasrah saat perubahan besar datang.',
      watch: 'Melewatkan peluang bertumbuh karena menunggu keadaan berubah dengan sendirinya.',
      grow: 'Ambil satu inisiatif kecil setiap minggu pada hal-hal yang sepenuhnya berada dalam kendali Anda.'
    }
  },
  DISC_C: {
    LOC_I: {
      archetype: 'Analis Pembelajar Mandiri',
      summary: 'Anda sistematis, tekun mencari fakta sendiri, dan percaya bahwa kualitas terbaik lahir dari persiapan yang matang.',
      watch: 'Perfeksionisme berlebih yang membuat Anda terlalu lama menunda eksekusi.',
      grow: 'Terapkan prinsip "cukup baik untuk diuji", lalu sempurnakan berdasarkan umpan balik nyata.'
    },
    LOC_P: {
      archetype: 'Perfeksionis Takut Salah',
      summary: 'Anda sangat teliti dan patuh pada standar demi menghindari kritik atau kesalahan di mata figur penilai.',
      watch: 'Rasa cemas berlebih terhadap penilaian orang lain sehingga menghambat kreativitas.',
      grow: 'Pisahkan antara standar mutu pekerjaan dengan harga diri pribadi; anggap masukan sebagai data belajar.'
    },
    LOC_C: {
      archetype: 'Perencana Peka Ketidakpastian',
      summary: 'Anda gemar menyusun detail rencana dengan rapi, namun mudah merasa gelisah ketika faktor eksternal tak terduga muncul.',
      watch: 'Kelelahan pikiran karena mencoba memprediksi semua hal di luar kendali manusia.',
      grow: 'Latih membedakan hal yang bisa dikontrol (rencana B sederhana) dan hal yang cukup diterima dengan tenang.'
    }
  }
};

export function scoreLoc(answers) {
  if (!Array.isArray(answers) || answers.length !== 24 || answers.some((x) => !Number.isInteger(x) || x < 1 || x > 4)) {
    throw new Error('Jawab seluruh 24 soal dengan pilihan STS, TS, S, atau SS.');
  }
  const totals = Object.fromEntries(
    Object.entries(IPC_ITEMS).map(([key, items]) => [key, items.reduce((sum, item) => sum + answers[item - 1], 0)])
  );
  const highest = Math.max(...Object.values(totals));
  return {
    iScore: totals.I,
    pScore: totals.P,
    cScore: totals.C,
    dominant: Object.keys(totals).filter((k) => totals[k] === highest),
    version: IPC_VERSION
  };
}

export function buildNaturalInterpretation(result) {
  const discSorted = result.disc.scores;
  const top1 = discSorted[0];
  const top2 = discSorted[1];
  const least = discSorted[3];
  const locSorted = result.loc.scores;
  const topLoc = locSorted[0];
  const secondLoc = locSorted[1];

  const m1 = DISC_META[top1.key];
  const m2 = DISC_META[top2.key];
  const mLeast = DISC_META[least.key];
  const locKey = topLoc.key;
  const matrix = MATRIX_4X3[top1.key][locKey];
  const isMixedLoc = result.loc.dominant === 'campuran';
  const colorGap = Number((top1.mean - top2.mean).toFixed(2));
  const isClosePair = colorGap < 0.35;

  const comboHeadline = isClosePair
    ? `Kombinasi ${m1.colorName} (${m1.letter}) & ${m2.colorName} (${m2.letter}) · ${matrix.archetype}`
    : `${m1.colorName} (${m1.letter}) Dominan dengan Nuansa ${m2.colorName} (${m2.letter}) · ${matrix.archetype}`;

  const comboParagraphs = [
    isClosePair
      ? `Profil alami Anda menunjukkan perpaduan seimbang antara warna ${m1.colorName} (${top1.sharePct}%, Mean ${top1.mean}) dan ${m2.colorName} (${top2.sharePct}%, Mean ${top2.mean}). Artinya, dalam keseharian Anda memadukan karakter yang ${m1.shortTraits}, sekaligus ${m2.shortTraits}.`
      : `Warna yang paling menonjol dalam diri Anda adalah ${m1.colorName} (${top1.sharePct}%, Mean ${top1.mean}), diikuti oleh ${m2.colorName} (${top2.sharePct}%, Mean ${top2.mean}) sebagai gaya pendukung. Secara alami Anda cenderung ${m1.shortTraits}, dan dalam situasi tertentu turut dilengkapi sisi ${m2.colorName} yang ${m2.shortTraits}.`,
    isMixedLoc
      ? `Dari sisi Pusat Kesadaran, orientasi Anda tergolong campuran karena ${LOC_META[topLoc.key].name} (Mean ${topLoc.mean}) dan ${LOC_META[secondLoc.key].name} (Mean ${secondLoc.mean}) berada pada tingkat yang hampir setara. ${matrix.summary}`
      : `Dari sisi Pusat Kesadaran, kecenderungan utama Anda adalah ${LOC_META[locKey].name} (Mean ${topLoc.mean} / indeks ${topLoc.pctIndex}%), yaitu ${LOC_META[locKey].meaning}. ${matrix.summary}`
  ];

  const growthSteps = [
    `1. Optimalkan Kekuatan Utama (${m1.colorName}–${m2.colorName}): Gunakan gaya ${m1.colorName} dan dukungan ${m2.colorName} pada peran atau proyek yang memang membutuhkan kecenderungan alami Anda.`,
    `2. Jaga Titik Rawan: ${matrix.watch}`,
    `3. Latihan Bertumbuh: ${matrix.grow}`,
    `4. Seimbangkan Sisi ${mLeast.colorName} (${mLeast.letter} · ${least.sharePct}%): Karena warna ${mLeast.colorName} paling rendah saat ini, latih sedikit demi sedikit kebiasaan untuk bersikap lebih ${mLeast.shortTraits} saat situasi menuntut.`
  ];

  return {
    archetype: matrix.archetype,
    headline: comboHeadline,
    combinationSummary: comboParagraphs.join('\n\n'),
    growthAdvice: growthSteps.join('\n'),
    source: 'wise-ai-engine'
  };
}

export function scoreNatural(discAnswers, locAnswers) {
  if (!Array.isArray(discAnswers) || discAnswers.length !== 28 || discAnswers.some((x) => !Number.isInteger(x) || x < 1 || x > 4)) {
    throw new Error('Jawab seluruh 28 pernyataan Bagian A (Gaya Perilaku) dengan pilihan STS, TS, S, atau SS.');
  }
  if (!Array.isArray(locAnswers) || locAnswers.length !== 24 || locAnswers.some((x) => !Number.isInteger(x) || x < 1 || x > 4)) {
    throw new Error('Jawab seluruh 24 pernyataan Bagian B (Pusat Kesadaran) dengan pilihan STS, TS, S, atau SS.');
  }

  // Bagian A: DISC 28 (4 dimensions x 7 items; A25-A28 reverse scored 5 - x)
  const discOrder = ['DISC_D', 'DISC_I', 'DISC_S', 'DISC_C'];
  const discTotals = { DISC_D: 0, DISC_I: 0, DISC_S: 0, DISC_C: 0 };
  for (let i = 0; i < 28; i++) {
    const dim = discOrder[i % 4];
    const val = i >= 24 ? 5 - discAnswers[i] : discAnswers[i];
    discTotals[dim] += val;
  }
  const grandTotal = Object.values(discTotals).reduce((a, b) => a + b, 0);
  const discScores = discOrder
    .map((key) => {
      const raw = discTotals[key];
      const mean = Number((raw / 7).toFixed(2));
      const pctIndex = Math.round(((mean - 1) / 3) * 100);
      const sharePct = Math.round((raw / grandTotal) * 100);
      const meta = DISC_META[key];
      return {
        key,
        letter: meta.letter,
        colorName: meta.colorName,
        traitName: meta.traitName,
        hex: meta.hex,
        raw,
        max: 28,
        mean,
        pctIndex,
        sharePct
      };
    })
    .sort((a, b) => b.raw - a.raw);

  // Bagian B: LOC 24 (unequal items: 9 / 8 / 7 -> must compare by Mean = T / n)
  const locMap = {
    LOC_I: IPC_ITEMS.I,
    LOC_P: IPC_ITEMS.P,
    LOC_C: IPC_ITEMS.C
  };
  const locScores = Object.entries(locMap)
    .map(([key, items]) => {
      const total = items.reduce((sum, itemNo) => sum + locAnswers[itemNo - 1], 0);
      const count = items.length;
      const mean = Number((total / count).toFixed(2));
      const pctIndex = Math.round(((mean - 1) / 3) * 100);
      const meta = LOC_META[key];
      return {
        key,
        letter: meta.letter,
        name: meta.name,
        hex: meta.hex,
        count,
        total,
        max: count * 4,
        mean,
        pctIndex
      };
    })
    .sort((a, b) => b.mean - a.mean);

  const locGap = Number((locScores[0].mean - locScores[1].mean).toFixed(2));
  const locDominant = locGap < 0.25 ? 'campuran' : locScores[0].key;

  const base = {
    version: NATURAL_VERSION,
    disc: {
      scores: discScores,
      primary: discScores[0].key,
      secondary: discScores[1].key,
      least: discScores[3].key,
      grandTotal
    },
    loc: {
      scores: locScores,
      dominant: locDominant,
      topKey: locScores[0].key,
      gap: locGap
    }
  };
  base.interpretation = buildNaturalInterpretation(base);
  return base;
}

const IQ_KEYS = ['BCDBBBCBABBD', 'BBCBBABBBBBB', 'BCBCBCAA'];
const IQ_BANDS = [
  [30, '130–140', 'Sangat Unggul'],
  [26, '120–129', 'Unggul'],
  [21, '110–119', 'Rata-rata Atas'],
  [15, '90–109', 'Rata-rata'],
  [10, '80–89', 'Rata-rata Bawah'],
  [0, '<79', 'Perlu Bimbingan']
];

export function scoreIq(answers) {
  if (!Array.isArray(answers) || answers.length !== 32 || answers.some((a) => ![null, 'A', 'B', 'C', 'D'].includes(a))) {
    throw new Error('Format jawaban tes IQ tidak sesuai.');
  }
  let offset = 0;
  const subscores = IQ_KEYS.map((key) => Array.from(key).filter((letter) => letter === answers[offset++]).length);
  const total = subscores.reduce((sum, score) => sum + score, 0);
  const [, range, category] = IQ_BANDS.find(([minimum]) => total >= minimum);
  return { subscores, total, range, category };
}

const EQ_NAMES = ['Kesadaran Diri', 'Pengelolaan Diri', 'Motivasi', 'Empati', 'Keterampilan Sosial'];

export function scoreEq(answers) {
  if (!Array.isArray(answers) || answers.length !== 20 || answers.some((v) => !Number.isInteger(v) || v < 1 || v > 4)) {
    throw new Error('Jawab seluruh 20 pernyataan EQ dengan pilihan yang tersedia.');
  }
  const scores = EQ_NAMES.map((name, i) => ({
    name,
    score: answers.slice(i * 4, i * 4 + 4).reduce((sum, v) => sum + v, 0)
  }));
  return { scores, total: scores.reduce((sum, item) => sum + item.score, 0) };
}

const DASS_MAPPINGS = [
  ['Depresi', [3, 5, 10, 13, 16, 17, 21], [9, 13, 20, 27]],
  ['Kecemasan', [2, 4, 7, 9, 15, 19, 20], [7, 9, 14, 19]],
  ['Stres', [1, 6, 8, 11, 12, 14, 18], [14, 18, 25, 33]]
];
const DASS_LEVELS = ['Normal', 'Ringan', 'Sedang', 'Parah', 'Sangat Parah'];

export function scoreDass(answers) {
  if (!Array.isArray(answers) || answers.length !== 21 || answers.some((v) => !Number.isInteger(v) || v < 0 || v > 3)) {
    throw new Error('Jawab seluruh 21 pernyataan DASS-21 dengan pilihan yang tersedia.');
  }
  return {
    scores: DASS_MAPPINGS.map(([name, items, limits]) => {
      const raw = items.reduce((sum, n) => sum + answers[n - 1], 0);
      const score = raw * 2;
      return { name, raw, score, level: DASS_LEVELS[limits.filter((n) => score > n).length] };
    })
  };
}

export function scoreAssessment(kind, answers) {
  if (kind === 'natural') {
    return scoreNatural(answers?.disc, answers?.loc);
  }
  if (kind === 'iq') return scoreIq(answers);
  if (kind === 'eq') return scoreEq(answers);
  if (kind === 'dass') return scoreDass(answers);
  throw new Error('Jenis asesmen tidak dikenal.');
}

export const REPORT_NAMES = {
  natural: 'Gambaran Alami (DISC & Pusat Kesadaran)',
  loc: 'Kesadaran Diri',
  eq: 'Kecerdasan Emosional',
  iq: 'Kapasitas Nalar',
  dass: 'Kinerja Mental'
};

export function describeResult(row) {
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
  return row.version === IPC_VERSION
    ? `I ${r.i_score ?? r.iScore} · P ${r.p_score ?? r.pScore} · C ${r.c_score ?? r.cScore}`
    : `Versi lama · ${r.score} / 100`;
}

export function buildLocalSummary({ rows, goals, daily, reviews, plans }) {
  if (!rows.length) {
    return 'Mulailah dengan mengerjakan salah satu asesmen yang aktif. Ringkasan perkembangan pribadi Anda akan tersusun otomatis setelah hasil pertama tercatat.';
  }
  const latestByKind = Object.fromEntries(Object.keys(REPORT_NAMES).map((k) => [k, rows.find((r) => r.kind === k)]));
  const paragraphs = [];
  const headlineParts = Object.entries(latestByKind)
    .filter(([, row]) => row)
    .map(([kind, row]) => `${REPORT_NAMES[kind]}: ${describeResult(row)}`);
  paragraphs.push(`Ringkasan Hasil Terbaru — ${headlineParts.join('; ')}.`);

  if (latestByKind.natural?.result?.interpretation) {
    paragraphs.push(`Gambaran Alami (${latestByKind.natural.result.interpretation.archetype}): ${latestByKind.natural.result.interpretation.combinationSummary}`);
  }

  if (latestByKind.eq) {
    const scores = latestByKind.eq.result.scores;
    const max = Math.max(...scores.map((s) => s.score));
    const min = Math.min(...scores.map((s) => s.score));
    if (max === min) {
      paragraphs.push('Pada profil EQ, kelima pilar berada pada skor yang seimbang.');
    } else {
      const top = scores.filter((s) => s.score === max).map((s) => s.name).join(', ');
      const focus = scores.filter((s) => s.score === min).map((s) => s.name).join(', ');
      paragraphs.push(`Kekuatan EQ relatif tampak pada pilar ${top}, sedangkan ${focus} dapat menjadi area latihan bertahap berikutnya.`);
    }
  }

  if (latestByKind.dass) {
    const elevated = latestByKind.dass.result.scores.filter((s) => s.level !== 'Normal');
    if (elevated.length) {
      paragraphs.push(
        `Pada skrining DASS-21 tercatat indikator di atas Normal pada ${elevated.map((e) => `${e.name} (${e.level})`).join(', ')}. Skrining ini bukan diagnosis klinis; diskusikan dengan konselor atau profesional bila mengganggu aktivitas.`
      );
    } else {
      paragraphs.push('Skrining DASS-21 terbaru berada pada rentang Normal untuk ketiga skala.');
    }
  }

  const activeGoals = (goals || []).filter((g) => !g.done).length;
  const doneGoals = (goals || []).filter((g) => g.done).length;
  if (goals?.length || daily?.length || plans?.length || reviews?.length) {
    const rangeInfo = daily?.length ? ` (${daily.at(-1).day} s.d. ${daily[0].day})` : '';
    paragraphs.push(
      `Perjalanan Praktik — ${doneGoals} tujuan tercapai, ${activeGoals} tujuan berjalan, dan ${daily?.length || 0} catatan harian tersimpan${rangeInfo}.`
    );
  }

  paragraphs.push('Langkah Refleksi: (1) Pilih satu kebiasaan kecil minggu ini yang mendukung tujuan aktif Anda, dan (2) Bahas hasil terbaru bersama konselor di menu Tumbuh Bersama.');
  return paragraphs.join('\n\n');
}
