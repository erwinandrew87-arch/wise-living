function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function renderGoalRingSvg(percent, size = 148) {
  const safe = Math.max(0, Math.min(100, Number(percent) || 0));
  const stroke = 11;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - safe / 100);
  const gradId = 'ringGrad-' + Math.random().toString(36).slice(2, 7);

  return `
    <div class="svg-ring-wrap" style="width:${size}px;height:${size}px">
      <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-label="Progres tujuan ${safe}%">
        <defs>
          <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0284C7"/>
            <stop offset="50%" stop-color="#4F46E5"/>
            <stop offset="100%" stop-color="#10B981"/>
          </linearGradient>
        </defs>
        <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="#E2E8F0" stroke-width="${stroke}" />
        <circle class="ring-progress" cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none"
          stroke="url(#${gradId})" stroke-width="${stroke}" stroke-linecap="round"
          stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"
          transform="rotate(-90 ${size / 2} ${size / 2})" />
      </svg>
      <div class="svg-ring-center">
        <strong>${safe}%</strong>
        <small>Tercapai</small>
      </div>
    </div>
  `;
}

export function renderEqRadarSvg(scores) {
  if (!Array.isArray(scores) || !scores.length) return '';
  const cx = 210;
  const cy = 156;
  const maxR = 80;
  const count = scores.length;
  const point = (index, ratio) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const rings = [0.25, 0.5, 0.75, 1]
    .map((r) => {
      const pts = scores.map((_, i) => point(i, r).map((v) => v.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="#DCE5F0" stroke-width="1" />`;
    })
    .join('');

  const axes = scores
    .map((_, i) => {
      const [x, y] = point(i, 1);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#DCE5F0" stroke-width="1" />`;
    })
    .join('');

  const dataPts = scores.map((s, i) => point(i, Math.max(0.1, s.score / 16)));
  const poly = dataPts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
  const dots = dataPts
    .map(
      ([x, y], i) =>
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#4F46E5" stroke="#ffffff" stroke-width="2"><title>${esc(scores[i].name)}: ${scores[i].score}/16</title></circle>`
    )
    .join('');

  const labels = scores
    .map((s, i) => {
      const [x, y] = point(i, 1.24);
      const anchor = x < cx - 15 ? 'end' : x > cx + 15 ? 'start' : 'middle';
      const dy = y < cy - 30 ? -6 : y > cy + 40 ? 10 : 0;
      const words = s.name.split(' ');
      if (words.length >= 2) {
        const line1 = words[0];
        const line2 = `${words.slice(1).join(' ')} (${s.score})`;
        return `<text x="${x.toFixed(1)}" y="${(y + dy - 4).toFixed(1)}" text-anchor="${anchor}" class="radar-label"><tspan x="${x.toFixed(1)}" dy="0">${esc(line1)}</tspan><tspan x="${x.toFixed(1)}" dy="13">${esc(line2)}</tspan></text>`;
      }
      return `<text x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${anchor}" class="radar-label">${esc(s.name)} (${s.score})</text>`;
    })
    .join('');

  return `
    <svg viewBox="0 0 420 310" class="radar-svg" role="img" aria-label="Grafik radar 5 pilar kecerdasan emosional">
      <defs>
        <linearGradient id="eqRadarFill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0284C7" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#E11D48" stop-opacity="0.22"/>
        </linearGradient>
      </defs>
      ${rings}
      ${axes}
      <polygon points="${poly}" fill="url(#eqRadarFill)" stroke="#4F46E5" stroke-width="2.5" class="radar-poly" />
      ${dots}
      ${labels}
    </svg>
  `;
}

export function renderDiscSortedBarsSvg(discScores) {
  if (!Array.isArray(discScores) || !discScores.length) return '';
  return `
    <div class="loc-bars">
      ${discScores
        .map((d, idx) => {
          return `
            <div class="loc-bar-row">
              <div class="loc-bar-head">
                <span style="display:inline-flex;align-items:center;gap:8px">
                  <span style="display:inline-block;width:12px;height:12px;border-radius:4px;background:${d.hex}"></span>
                  <strong>#${idx + 1} · ${esc(d.colorName)} (${esc(d.letter)})</strong>
                  <small class="muted">${esc(d.traitName)}</small>
                </span>
                <strong>${d.sharePct}% <small>(Mean ${d.mean.toFixed(2)} / 4,00)</small></strong>
              </div>
              <div class="bar-track" style="height:14px">
                <div class="bar-fill" style="width:${Math.max(6, d.pctIndex)}%;background:${d.hex}"></div>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export function renderLocNormalizedBars(locScores, dominant) {
  if (!Array.isArray(locScores) || !locScores.length) return '';
  return `
    <div class="loc-bars">
      ${locScores
        .map((d, idx) => {
          const isTop = idx === 0 || (dominant === 'campuran' && idx === 1);
          return `
            <div class="loc-bar-row">
              <div class="loc-bar-head">
                <span>
                  <strong>${esc(d.name)} (${esc(d.letter)})</strong>
                  <small class="muted">· ${d.count} butir</small>
                  ${isTop ? `<span class="pill info" style="margin-left:6px;padding:1px 8px;font-size:11px">${dominant === 'campuran' ? 'Campuran' : 'Tertinggi'}</span>` : ''}
                </span>
                <strong>Mean ${d.mean.toFixed(2)} <small>(Indeks ${d.pctIndex}% · Total ${d.total}/${d.max})</small></strong>
              </div>
              <div class="bar-track" style="height:12px">
                <div class="bar-fill" style="width:${Math.max(6, d.pctIndex)}%;background:${d.hex}"></div>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export function renderLocBarsSvg(locResult) {
  const dims = [
    { key: 'I', label: 'Internal (I)', value: locResult.i_score ?? locResult.iScore, min: 9, max: 36, color: '#0891B2' },
    { key: 'P', label: 'Powerful Others (P)', value: locResult.p_score ?? locResult.pScore, min: 8, max: 32, color: '#4F46E5' },
    { key: 'C', label: 'Chance (C)', value: locResult.c_score ?? locResult.cScore, min: 7, max: 28, color: '#D97706' }
  ];
  return `
    <div class="loc-bars">
      ${dims
        .map((d) => {
          const pct = Math.round(((d.value - d.min) / (d.max - d.min)) * 100);
          return `
            <div class="loc-bar-row">
              <div class="loc-bar-head">
                <span>${d.label}</span>
                <strong>${d.value} <small>(rentang ${d.min}–${d.max})</small></strong>
              </div>
              <div class="bar-track">
                <div class="bar-fill" style="width:${Math.max(4, pct)}%;background:${d.color}"></div>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export function renderMoodSparklineSvg(entries) {
  if (!entries.length) {
    return '<div class="empty-chart">Belum ada data check-in suasana hati 7 hari terakhir.</div>';
  }
  const ordered = entries.slice(0, 7).reverse();
  const w = 520;
  const h = 170;
  const padX = 36;
  const padY = 26;
  const stepX = ordered.length > 1 ? (w - padX * 2) / (ordered.length - 1) : 0;

  const pts = ordered.map((d, i) => {
    const x = ordered.length === 1 ? w / 2 : padX + i * stepX;
    const y = h - padY - ((d.mood - 1) / 4) * (h - padY * 2);
    return { x, y, mood: d.mood, day: d.day };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    pts.length > 1
      ? `${linePath} L ${pts.at(-1).x.toFixed(1)} ${h - padY} L ${pts[0].x.toFixed(1)} ${h - padY} Z`
      : '';

  const gridLines = [1, 2, 3, 4, 5]
    .map((m) => {
      const y = h - padY - ((m - 1) / 4) * (h - padY * 2);
      return `<line x1="${padX}" y1="${y.toFixed(1)}" x2="${w - padX}" y2="${y.toFixed(1)}" stroke="#E6EEF6" stroke-dasharray="3 3" />
              <text x="12" y="${(y + 4).toFixed(1)}" class="spark-axis">${m}</text>`;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${w} ${h + 22}" class="spark-svg" role="img" aria-label="Grafik tren suasana hati 7 hari">
      <defs>
        <linearGradient id="moodArea" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#0891B2" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#0891B2" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      ${gridLines}
      ${areaPath ? `<path d="${areaPath}" fill="url(#moodArea)" />` : ''}
      ${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="#0891B2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />` : ''}
      ${pts
        .map(
          (p) => `
        <g class="spark-point">
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6" fill="#ffffff" stroke="#0891B2" stroke-width="3">
            <title>${esc(p.day)} · Suasana hati ${p.mood}/5</title>
          </circle>
          <text x="${p.x.toFixed(1)}" y="${h + 10}" text-anchor="middle" class="spark-day">${esc(p.day.slice(5))}</text>
        </g>`
        )
        .join('')}
    </svg>
  `;
}

export function renderIqSpatialFigure(questionNumber) {
  if (questionNumber === 29) {
    return `
      <div class="iq-figure-box" role="img" aria-label="Objek acuan berbentuk siku kiri atas">
        <svg viewBox="0 0 120 120" width="96" height="96">
          <rect x="10" y="10" width="100" height="100" rx="16" fill="#F0F7FF" stroke="#BAE6FD" stroke-width="2"/>
          <path d="M 38 82 V 38 H 82" fill="none" stroke="#0F2942" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="82" cy="38" r="5" fill="#0891B2"/>
        </svg>
        <small>Objek Acuan (Putar 90° searah jarum jam)</small>
      </div>
    `;
  }
  if (questionNumber === 30) {
    return `
      <div class="iq-figure-box" role="img" aria-label="Deret pola: lingkaran kosong, lingkaran terisi, persegi kosong, tanda tanya">
        <svg viewBox="0 0 320 84" width="280" height="74">
          <circle cx="42" cy="42" r="22" fill="none" stroke="#0F2942" stroke-width="4"/>
          <path d="M 74 42 H 92" stroke="#94A3B8" stroke-width="2" stroke-dasharray="3 3"/>
          <circle cx="122" cy="42" r="22" fill="#0891B2"/>
          <path d="M 154 42 H 172" stroke="#94A3B8" stroke-width="2" stroke-dasharray="3 3"/>
          <rect x="182" y="20" width="44" height="44" rx="6" fill="none" stroke="#0F2942" stroke-width="4"/>
          <path d="M 236 42 H 254" stroke="#94A3B8" stroke-width="2" stroke-dasharray="3 3"/>
          <rect x="262" y="18" width="48" height="48" rx="10" fill="#EEF2FF" stroke="#4F46E5" stroke-width="2" stroke-dasharray="4 3"/>
          <text x="286" y="49" text-anchor="middle" font-size="22" font-weight="700" fill="#4F46E5">?</text>
        </svg>
        <small>Lengkapi pola bentuk keempat</small>
      </div>
    `;
  }
  if (questionNumber === 31) {
    return `
      <div class="iq-figure-box" role="img" aria-label="Objek acuan asimetris dan garis cermin vertikal">
        <svg viewBox="0 0 180 100" width="160" height="88">
          <path d="M 28 24 L 68 24 L 68 48 L 50 48 L 50 76 L 28 76 Z" fill="#0891B2" opacity="0.9"/>
          <line x1="92" y1="14" x2="92" y2="86" stroke="#E11D48" stroke-width="2.5" stroke-dasharray="5 4"/>
          <text x="132" y="55" text-anchor="middle" font-size="14" font-weight="700" fill="#64748B">Cermin</text>
        </svg>
        <small>Pencerminan kiri-kanan terhadap garis putus-putus</small>
      </div>
    `;
  }
  if (questionNumber === 32) {
    return `
      <div class="iq-figure-box" role="img" aria-label="Ilustrasi jaring kubus terbuka">
        <svg viewBox="0 0 180 96" width="160" height="84">
          <g fill="#E0F2FE" stroke="#0284C7" stroke-width="2">
            <rect x="44" y="34" width="24" height="24" rx="3"/>
            <rect x="68" y="34" width="24" height="24" rx="3"/>
            <rect x="92" y="34" width="24" height="24" rx="3"/>
            <rect x="116" y="34" width="24" height="24" rx="3"/>
            <rect x="68" y="10" width="24" height="24" rx="3" fill="#BAE6FD"/>
            <rect x="68" y="58" width="24" height="24" rx="3" fill="#BAE6FD"/>
          </g>
        </svg>
        <small>Visualisasi pola jaring-jaring 6 sisi kubus</small>
      </div>
    `;
  }
  return '';
}
