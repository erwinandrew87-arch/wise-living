function buildPdfFromCanvases(canvases) {
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let byteLength = 0;

  const pushBytes = (bytes) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const pushStr = (str) => pushBytes(enc.encode(str));

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const pageIds = canvases.map((_, i) => 5 + i * 3);

  // 1: Catalog
  offsets[1] = byteLength;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets[2] = byteLength;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${canvases.length} >>\nendobj\n`);

  for (let i = 0; i < canvases.length; i++) {
    const canvas = canvases[i];
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const base64 = dataUrl.split(',')[1];
    const binary = atob(base64);
    const imgBytes = new Uint8Array(binary.length);
    for (let j = 0; j < binary.length; j++) imgBytes[j] = binary.charCodeAt(j);

    const imgId = 3 + i * 3;
    const contentId = 4 + i * 3;
    const pageId = 5 + i * 3;

    offsets[imgId] = byteLength;
    pushStr(
      `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
    );
    pushBytes(imgBytes);
    pushStr('\nendstream\nendobj\n');

    const drawCmd = `q 595 0 0 842 0 0 cm /Im${i} Do Q\n`;
    offsets[contentId] = byteLength;
    pushStr(`${contentId} 0 obj\n<< /Length ${drawCmd.length} >>\nstream\n${drawCmd}endstream\nendobj\n`);

    offsets[pageId] = byteLength;
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im${i} ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
  }

  const xrefOffset = byteLength;
  const totalObjs = 2 + canvases.length * 3;
  pushStr(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
  for (let id = 1; id <= totalObjs; id++) {
    pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const merged = new Uint8Array(byteLength);
  let cursor = 0;
  for (const part of chunks) {
    merged.set(part, cursor);
    cursor += part.length;
  }
  return merged;
}

export async function generateReportPdfBytes(model) {
  const width = 1190;
  const height = 1684;
  const margin = 88;
  const lineHeight = 34;
  let canvas;
  let ctx;
  let y;
  const pages = [];

  function beginPage() {
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Browser tidak mendukung pembuatan PDF ini.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Spectrum top accent bar matching Wise Living logo
    const grad = ctx.createLinearGradient(margin, 0, width - margin, 0);
    grad.addColorStop(0, '#0284C7');
    grad.addColorStop(0.35, '#4F46E5');
    grad.addColorStop(0.65, '#E11D48');
    grad.addColorStop(1, '#10B981');
    ctx.fillStyle = grad;
    ctx.fillRect(margin, 54, width - margin * 2, 6);

    ctx.font = '700 20px sans-serif';
    ctx.fillStyle = '#52657D';
    ctx.fillText('WISE LIVING · LAPORAN PRIBADI PESERTA', margin, 98);
    y = 148;
    pages.push(canvas);
  }

  function ensureSpace(required) {
    if (y + required > height - 105) beginPage();
  }

  function drawLine(text, { size = 23, bold = false, color = '#1E293B' } = {}) {
    ensureSpace(lineHeight);
    ctx.font = `${bold ? '700 ' : '400 '}${size}px sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(text, margin, y);
    y += lineHeight;
  }

  function drawParagraph(value, { size = 22, bold = false, color = '#334155' } = {}) {
    ctx.font = `${bold ? '700 ' : '400 '}${size}px sans-serif`;
    const maxWidth = width - 2 * margin;
    for (const para of String(value ?? '').split('\n')) {
      if (!para.trim()) {
        ensureSpace(16);
        y += 16;
        continue;
      }
      let current = '';
      for (const word of para.split(' ')) {
        const test = current ? `${current} ${word}` : word;
        if (current && ctx.measureText(test).width > maxWidth) {
          drawLine(current, { size, bold, color });
          current = word;
        } else {
          current = test;
        }
      }
      if (current) drawLine(current, { size, bold, color });
    }
    y += 14;
  }

  function drawSection(title) {
    ensureSpace(100);
    y += 18;
    ctx.fillStyle = '#0891B2';
    ctx.fillRect(margin, y - 22, 6, 30);
    ctx.font = '700 25px sans-serif';
    ctx.fillStyle = '#0F2942';
    ctx.fillText(title, margin + 20, y);
    y += 46;
  }

  beginPage();
  if (model.logoUrl) {
    try {
      const img = new Image();
      img.src = model.logoUrl;
      await img.decode();
      ctx.drawImage(img, margin, 122, 180, 118);
      y = 282;
    } catch {
      // Ignore logo decode errors
    }
  }

  drawParagraph('Laporan Hasil Asesmen', { size: 36, bold: true, color: '#0F2942' });
  drawParagraph(model.moduleName, { size: 26, bold: true, color: '#0891B2' });
  drawParagraph(`Nama peserta: ${model.name}`);
  drawParagraph(`Tanggal asesmen: ${model.date}`);

  drawSection('Hasil Utama');
  drawParagraph(model.description, { size: 27, bold: true, color: '#0F2942' });
  drawParagraph(`Versi instrumen: ${model.version}`, { size: 19, color: '#64748B' });

  drawSection(model.dimensionsTitle || 'Rincian Skor Dimensi');
  for (const dim of model.dimensions) {
    ensureSpace(105);
    const labelRight = dim.displayValue || `${dim.value} / ${dim.max}`;
    drawParagraph(`${dim.name}   |   ${labelRight}`, { size: 22, bold: true, color: '#1E293B' });
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(margin, y - 7, width - 2 * margin, 18);
    ctx.fillStyle = dim.color || '#0891B2';
    const ratio = dim.ratio !== undefined ? dim.ratio : Math.max(0, Math.min(1, dim.value / dim.max));
    ctx.fillRect(margin, y - 7, (width - 2 * margin) * Math.max(0.04, Math.min(1, ratio)), 18);
    y += 40;
  }

  if (model.locDimensions && model.locDimensions.length) {
    drawSection('Orientasi Pusat Kesadaran (Rata-rata Adil Skala 1–4)');
    for (const dim of model.locDimensions) {
      ensureSpace(105);
      drawParagraph(`${dim.name}   |   ${dim.displayValue}`, { size: 21, bold: true, color: '#1E293B' });
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(margin, y - 7, width - 2 * margin, 14);
      ctx.fillStyle = dim.color || '#0F766E';
      ctx.fillRect(margin, y - 7, (width - 2 * margin) * Math.max(0.04, Math.min(1, dim.ratio)), 14);
      y += 36;
    }
  }

  if (model.combinationSummary) {
    drawSection('Penjelasan Kombinasi Warna & Pusat Kesadaran (Interpretasi AI)');
    drawParagraph(model.combinationSummary);
  }

  if (model.growthAdvice) {
    drawSection('Saran Bertumbuh untuk Anda (Rekomendasi AI)');
    drawParagraph(model.growthAdvice);
  }

  if (!model.combinationSummary) {
    drawSection('Ringkasan Hasil');
    drawParagraph(model.resume);
  }

  if (model.summary) {
    drawSection('Resume Perjalanan Keseluruhan');
    drawParagraph(model.summary);
  }

  drawSection('Catatan Penilaian');
  drawParagraph(model.notes, { size: 20, color: '#475569' });

  for (let i = 0; i < pages.length; i++) {
    const pageCanvas = pages[i];
    const pCtx = pageCanvas.getContext('2d');
    pCtx.fillStyle = '#94A3B8';
    pCtx.font = '18px sans-serif';
    pCtx.fillText(`Wise Living · Halaman ${i + 1} dari ${pages.length}`, margin, height - 48);
  }

  return buildPdfFromCanvases(pages);
}

export async function downloadReportPdf(model, statusEl, buttonEl) {
  if (buttonEl) buttonEl.disabled = true;
  if (statusEl) statusEl.textContent = 'Menyiapkan dokumen PDF…';
  try {
    const bytes = await generateReportPdfBytes(model);
    const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `Wise-Living-${model.kind}-${model.day}.pdf`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    if (statusEl) statusEl.textContent = 'PDF berhasil diunduh. Periksa folder unduhan browser Anda.';
  } catch (err) {
    if (statusEl) statusEl.textContent = err.message || 'Gagal membuat PDF.';
  } finally {
    if (buttonEl) buttonEl.disabled = false;
  }
}

export function printReportDocument(statusEl) {
  const report = document.querySelector('.print-document');
  if (!report) return;
  document.querySelector('#report-print-frame')?.remove();
  const frame = document.createElement('iframe');
  frame.id = 'report-print-frame';
  frame.title = 'Cetak Laporan Wise Living';
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:900px;height:1200px;border:0';
  frame.onload = async () => {
    try {
      const target = frame.contentWindow;
      await target.document.fonts.ready;
      target.focus();
      target.print();
      if (statusEl) statusEl.textContent = 'Dialog cetak dibuka. Anda juga dapat memilih Save as PDF.';
    } catch {
      if (statusEl) statusEl.textContent = 'Gunakan tombol Unduh PDF untuk menyimpan laporan.';
    }
  };
  frame.srcdoc = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan Wise Living</title><link rel="stylesheet" href="/styles.css"><style>body{background:#fff;padding:20px}.print-document{box-shadow:none;border:0;max-width:none}</style></head><body>${report.outerHTML}</body></html>`;
  document.body.append(frame);
  if (statusEl) statusEl.textContent = 'Menyiapkan pratinjau cetak…';
}
