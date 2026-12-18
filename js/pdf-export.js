import { extractBullets, formatDisplayDate, groupLogsByWeeks, parseISODate } from './store.js';

function formatMonthYear(isoStr) {
  if (!isoStr) return '';
  const dt = parseISODate(isoStr);
  return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).toUpperCase();
}

function loadImageAsJpegDataUrl(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxW = 900;
        const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
        const w = Math.round(img.naturalWidth * scale);
        const h = Math.round(img.naturalHeight * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.85), ratio: h / w });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Generates an official A4 Practical Training Logbook PDF matching the
 * UiTM Cawangan Melaka Kampus Jasin format from export_logbook.php.
 * Supports exporting all weeks or a single selected week.
 */
export async function exportLogbookPDF(student, logs, singleWeekNum = null) {
  if (!student.studentId || !student.organizationName || !student.trainingStart) {
    throw new Error('MISSING_TRAINING_INFO');
  }
  if (!logs || logs.length === 0) {
    throw new Error('NO_LOGS');
  }

  let weeks = groupLogsByWeeks(logs, student.trainingStart);
  if (singleWeekNum !== null) {
    weeks = weeks.filter((w) => w.weekNum === singleWeekNum);
  }
  if (weeks.length === 0) {
    throw new Error('NO_LOGS');
  }

  // Fallback to clean A4 print view if jsPDF CDN is unavailable offline
  if (!window.jspdf || !window.jspdf.jsPDF) {
    openPrintableFallback(student, weeks);
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const margin = 15;
  const contentW = pageW - margin * 2;

  // ---------------- COVER PAGE ----------------
  let y = 24;
  const logoImg = await loadImageAsJpegDataUrl('assets/uitm-logo-theme.png');
  if (logoImg) {
    const logoW = 24;
    const logoH = logoW * logoImg.ratio;
    doc.addImage(logoImg.dataUrl, 'JPEG', (pageW - logoW) / 2, y, logoW, logoH);
    y += logoH + 10;
  } else {
    y = 32;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(20, 20, 20);
  const instLines = [
    student.institutionLine1 || 'UNIVERSITI TEKNOLOGI MARA',
    student.institutionLine2 || 'CAWANGAN MELAKA',
    student.institutionLine3 || 'KAMPUS JASIN',
  ].filter(Boolean);
  for (const line of instLines) {
    doc.text(line.toUpperCase(), pageW / 2, y, { align: 'center' });
    y += 8;
  }

  y += 10;
  doc.setDrawColor(196, 155, 75);
  doc.setLineWidth(0.7);
  doc.line(margin + 35, y - 4, pageW - margin - 35, y - 4);

  doc.setFontSize(14);
  doc.text('PRACTICAL TRAINING LOGBOOK', pageW / 2, y + 6, { align: 'center' });
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(80, 80, 80);
  const periodText = `${formatMonthYear(student.trainingStart)} - ${formatMonthYear(student.trainingEnd || student.trainingStart)}`;
  doc.text(periodText, pageW / 2, y, { align: 'center' });
  y += 22;

  const infoRows = [
    ['STUDENT NAME', (student.name || '').toUpperCase()],
    ['STUDENT ID', student.studentId || ''],
    ['ORGANIZATION NAME', student.organizationName || ''],
    ['ORGANIZATION ADDRESS', student.organizationAddress || ''],
    ['TRAINING PERIOD', `${formatDisplayDate(student.trainingStart)} to ${formatDisplayDate(student.trainingEnd)}`],
  ];

  const labelW = 55;
  const valueW = contentW - labelW;
  doc.setDrawColor(40, 40, 40);
  doc.setLineWidth(0.3);

  for (const [label, value] of infoRows) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const valLines = doc.splitTextToSize(String(value || '—'), valueW - 6);
    const rowH = Math.max(10, valLines.length * 5.5 + 4);

    doc.setFillColor(245, 243, 238);
    doc.rect(margin, y, labelW, rowH, 'FD');
    doc.setFillColor(255, 255, 255);
    doc.rect(margin + labelW, y, valueW, rowH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(25, 25, 25);
    doc.text(label, margin + 3, y + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(35, 35, 35);
    doc.text(valLines, margin + labelW + 3, y + 6.5);
    y += rowH;
  }

  // ---------------- WEEKLY LOG PAGES ----------------
  for (const week of weeks) {
    doc.addPage();
    y = 18;

    const ensureSpace = (needed) => {
      if (y + needed > pageH - 22) {
        doc.addPage();
        y = 18;
      }
    };

    // Weekly Header Banner
    doc.setFillColor(18, 20, 17);
    doc.rect(margin, y, contentW, 10, 'F');
    doc.setFillColor(200, 155, 75);
    doc.rect(margin, y, 3, 10, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(245, 242, 235);
    const wkTitle = `WEEK ${week.weekNum}   (${formatDisplayDate(week.startDate)} - ${formatDisplayDate(week.endDate)})`;
    doc.text(wkTitle, margin + 6, y + 6.7);

    doc.setFontSize(9);
    doc.setTextColor(212, 168, 83);
    doc.text(`${week.totalHours.toFixed(1)} HRS  |  ${week.status.toUpperCase()}`, pageW - margin - 4, y + 6.7, { align: 'right' });
    y += 14;

    // Daily rows
    for (const day of week.daysList) {
      const bullets = day.entries.flatMap((e) => extractBullets(e.taskDescription));
      const formattedLines = [];
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      for (const b of bullets) {
        const wrapped = doc.splitTextToSize(`-  ${b}`, contentW - 6);
        formattedLines.push(...wrapped);
      }
      const boxH = Math.max(9, formattedLines.length * 4.8 + 5);
      ensureSpace(7 + boxH + 3);

      // Day header bar
      doc.setFillColor(242, 240, 235);
      doc.setDrawColor(180, 176, 168);
      doc.rect(margin, y, contentW, 7, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(25, 25, 25);
      const dayHours = day.entries.reduce((acc, e) => acc + Number(e.hours || 0), 0);
      doc.text(day.header.full, margin + 3, y + 4.8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text(`${dayHours.toFixed(1)} hrs`, pageW - margin - 3, y + 4.8, { align: 'right' });
      y += 7;

      // Bullet body box
      doc.setFillColor(255, 255, 255);
      doc.rect(margin, y, contentW, boxH, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(35, 35, 35);
      doc.text(formattedLines, margin + 3, y + 5);
      y += boxH + 3;
    }

    // One weekly photo evidence
    if (week.image) {
      const imgData = await loadImageAsJpegDataUrl(week.image);
      if (imgData) {
        const imgW = 72;
        const imgH = Math.min(62, imgW * imgData.ratio);
        ensureSpace(imgH + 14);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 100, 100);
        doc.text('Photo evidence for this week:', margin, y + 4);
        y += 6;
        doc.addImage(imgData.dataUrl, 'JPEG', margin, y, imgW, imgH);
        doc.setDrawColor(200, 200, 200);
        doc.rect(margin, y, imgW, imgH);
        y += imgH + 6;
      }
    }

    // Weekly Verification / Signature Box
    ensureSpace(28);
    const boxW = contentW / 2;
    doc.setDrawColor(60, 60, 60);
    doc.setLineWidth(0.3);
    doc.rect(margin, y, boxW, 18);
    doc.rect(margin + boxW, y, boxW, 18);

    if (week.status === 'approved') {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(31, 125, 75);
      doc.text('Digitally Verified & Approved', margin + boxW / 2, y + 10.5, { align: 'center' });
      doc.setTextColor(80, 80, 80);
      doc.text(formatDisplayDate(week.endDate), margin + boxW + boxW / 2, y + 10.5, { align: 'center' });
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 120, 120);
    doc.text("Organization Supervisor's Signature & Remark", margin + boxW / 2, y + 22.5, { align: 'center' });
    doc.text('Date', margin + boxW + boxW / 2, y + 22.5, { align: 'center' });
  }

  // Page numbering footer on all pages after cover
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(135, 135, 135);
    doc.text(`Page ${i} of ${totalPages}`, pageW / 2, pageH - 10, { align: 'center' });
  }

  const suffix = singleWeekNum !== null ? `_Week_${singleWeekNum}` : '';
  doc.save(`Practical_Training_Logbook${suffix}.pdf`);
}

function openPrintableFallback(student, weeks) {
  const win = window.open('', '_blank');
  if (!win) {
    alert('Please allow pop-ups to export your logbook PDF.');
    return;
  }
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Practical Training Logbook</title>
  <style>
    body { font-family: Arial, sans-serif; color: #1a1a1a; margin: 28px; }
    .cover { text-align: center; page-break-after: always; padding-top: 60px; }
    .cover h1 { margin: 4px 0; font-size: 20px; }
    table { width: 100%; border-collapse: collapse; margin: 24px 0; text-align: left; }
    th, td { border: 1px solid #333; padding: 8px 10px; font-size: 13px; }
    th { background: #f2f0eb; width: 32%; }
    .week { page-break-after: always; }
    .wk-head { background: #141613; color: #f5f2eb; padding: 10px 14px; font-weight: bold; border-left: 4px solid #c89b4b; }
    .day-head { background: #f2f0eb; padding: 6px 10px; font-weight: bold; font-size: 12px; border: 1px solid #ccc; margin-top: 10px; }
    .day-body { border: 1px solid #ccc; border-top: none; padding: 8px 12px; font-size: 12.5px; line-height: 1.5; }
    .sig { display: flex; margin-top: 18px; }
    .sig > div { flex: 1; border: 1px solid #333; height: 65px; position: relative; }
    .sig span { position: absolute; bottom: -18px; width: 100%; text-align: center; font-size: 10px; color: #666; }
  </style></head><body>
    <div class="cover">
      <img src="assets/uitm-logo-theme.png" alt="UiTM Logo" style="height:84px;margin:0 auto 14px;display:block;" />
      <h1>${student.institutionLine1 || 'UNIVERSITI TEKNOLOGI MARA'}</h1>
      <h1>${student.institutionLine2 || 'CAWANGAN MELAKA'}</h1>
      <h1>${student.institutionLine3 || 'KAMPUS JASIN'}</h1>
      <p style="margin-top:24px;font-weight:bold;">PRACTICAL TRAINING LOGBOOK</p>
      <p>${formatMonthYear(student.trainingStart)} - ${formatMonthYear(student.trainingEnd)}</p>
      <table>
        <tr><th>STUDENT NAME</th><td>${(student.name || '').toUpperCase()}</td></tr>
        <tr><th>STUDENT ID</th><td>${student.studentId || ''}</td></tr>
        <tr><th>ORGANIZATION NAME</th><td>${student.organizationName || ''}</td></tr>
        <tr><th>ORGANIZATION ADDRESS</th><td>${student.organizationAddress || ''}</td></tr>
      </table>
    </div>
    ${weeks.map((w) => `
      <div class="week">
        <div class="wk-head">WEEK ${w.weekNum} (${formatDisplayDate(w.startDate)} - ${formatDisplayDate(w.endDate)}) — ${w.totalHours.toFixed(1)} HRS</div>
        ${w.daysList.map((d) => `
          <div class="day-head">${d.header.full}</div>
          <div class="day-body">${d.entries.flatMap((e) => extractBullets(e.taskDescription)).map((b) => `<div>- ${b}</div>`).join('')}</div>
        `).join('')}
        ${w.image ? `<div style="margin-top:12px;"><img src="${w.image}" style="max-width:260px;border:1px solid #ccc;"></div>` : ''}
        <div class="sig">
          <div><span>Organization Supervisor's Signature &amp; Remark</span></div>
          <div><span>Date</span></div>
        </div>
      </div>
    `).join('')}
    <script>window.onload = () => window.print();</script>
  </body></html>`;
  win.document.write(html);
  win.document.close();
}
