/* KerjaKu AI — UI wiring (uses engine.js globals). No network calls. */
'use strict';

const SAMPLE_JD = `Posisi: Staff Administrasi
Perusahaan: PT Maju Bersama
Kami mencari Staff Administrasi yang menguasai Microsoft Excel, Google Sheets, dan administrasi. Bertanggung jawab atas data entry, pengarsipan dokumen, dan komunikasi dengan tim gudang. Diutamakan yang teliti, mampu bekerja dalam tim, dan menguasai pembukuan dasar. Penempatan Jakarta, gaji Rp 5.000.000 - Rp 6.500.000.`;

const SAMPLE_CV = `Nama: Budi Santoso
Email: budi.santoso@gmail.com | HP: 0812-3456-7890
Pengalaman: Staff Administrasi di PT Sinar Jaya (2023-2025). Mengelola data entry 200 dokumen per hari dengan Microsoft Excel dan Google Sheets. Meningkatkan akurasi arsip 25% dan menyusun laporan mingguan untuk manajer.
Keterampilan: Microsoft Excel, Google Sheets, Administrasi, Komunikasi, Kerja Tim, Teliti.`;

const $ = id => document.getElementById(id);
const CIRC = 2 * Math.PI * 52;

function setDonut(el, textEl, score) {
  el.style.strokeDasharray = CIRC;
  el.style.strokeDashoffset = CIRC * (1 - score / 100);
  el.style.stroke = score >= 80 ? '#059669' : score >= 60 ? '#d97706' : '#db2777';
  textEl.textContent = score;
}
function chip(text, cls) {
  const s = document.createElement('span');
  s.className = 'chip ' + cls; s.textContent = text; return s;
}

/* ---- Tabs ---- */
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    $('tab-' + btn.dataset.tab).classList.add('active');
  });
});

/* ---- Tab 1: Analisis ---- */
$('sampleBtn').addEventListener('click', () => {
  $('jdInput').value = SAMPLE_JD;
  $('cvInput').value = SAMPLE_CV;
  $('nameInput').value = 'Budi Santoso';
});
$('analyzeBtn').addEventListener('click', () => {
  const jd = $('jdInput').value.trim(), cv = $('cvInput').value.trim();
  if (!jd || !cv) { alert('Tempel dulu lowongan dan CV Anda (atau klik “Muat Contoh”).'); return; }
  const a = analyze(jd, cv);
  const meta = extractRoleCompany(jd);
  $('emptyState').hidden = true;
  $('resultBody').hidden = false;
  setDonut($('donutFg'), $('donutText'), a.score);
  $('verdictText').textContent = a.verdict;
  $('subSkill').textContent = a.skillScore + ' / 100';
  $('subKw').textContent = a.kwScore + ' / 100';
  $('subFmt').textContent = a.formatScore + ' / 100';
  $('matchCount').textContent = `(${a.matched.length})`;
  $('missCount').textContent = `(${a.missing.length})`;
  const mc = $('matchChips'); mc.innerHTML = '';
  a.matched.forEach(s => mc.appendChild(chip('✓ ' + s, 'ok')));
  if (!a.matched.length) mc.appendChild(chip('Tidak ada yang cocok — cek ejaan skill di CV.', 'miss'));
  const xc = $('missChips'); xc.innerHTML = '';
  a.missing.forEach(s => xc.appendChild(chip('+ ' + s, 'miss')));
  if (!a.missing.length) xc.appendChild(chip('Lengkap! Semua kata kunci lowongan ada di CV Anda.', 'ok'));
  const bl = $('bulletList'); bl.innerHTML = '';
  rewriteBullets(cv, a.missing).forEach(b => {
    const d = document.createElement('div');
    d.className = 'bullet';
    d.innerHTML = `<span class="orig">${escapeHtml(b.original)}</span><span class="new">✓ ${escapeHtml(b.rewritten)}</span>`;
    bl.appendChild(d);
  });
  const letter = generateCoverLetter({
    name: $('nameInput').value.trim(), role: meta.role, company: meta.company,
    matched: a.matched, missing: a.missing, lang: $('langSelect').value,
  });
  $('letterOut').textContent = letter;
  $('downloadBtn').onclick = () => downloadResult(a, meta, letter);
});
$('copyLetterBtn').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('letterOut').textContent); $('copyLetterBtn').textContent = '✅ Tersalin!'; setTimeout(() => $('copyLetterBtn').textContent = '📋 Salin', 2000); }
  catch (e) { alert('Gagal menyalin — blok teks surat lalu salin manual.'); }
});
function downloadResult(a, meta, letter) {
  const txt = `KERJAKU AI — HASIL ANALISIS LAMARAN\nPosisi: ${meta.role}\nPerusahaan: ${meta.company}\n\nSKOR KECOCOKAN ATS: ${a.score}/100\n${a.verdict}\nKeterampilan: ${a.skillScore}/100 | Kata kunci: ${a.kwScore}/100 | Format: ${a.formatScore}/100\n\nKATA KUNCI COCOK: ${a.matched.join(', ') || '-'}\nKATA KUNCI HILANG: ${a.missing.join(', ') || '-'}\n\nSURAT LAMARAN:\n${letter}\n`;
  const url = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'kerjaku-ai-hasil-analisis.txt'; link.click();
  URL.revokeObjectURL(url);
}
function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* ---- Tab 2: Wawancara ---- */
$('sampleRoleBtn').addEventListener('click', () => { $('roleInput').value = 'Staff Gudang'; });
$('genQBtn').addEventListener('click', () => {
  const role = $('roleInput').value.trim();
  if (!role) { alert('Tulis dulu posisi yang dilamar (atau klik contoh).'); return; }
  const qs = interviewQuestions(role, []);
  $('qEmpty').hidden = true;
  const list = $('qList'); list.hidden = false; list.innerHTML = '';
  const head = document.createElement('h3');
  head.textContent = `Pertanyaan untuk: ${role} (${qs.length} pertanyaan)`;
  list.appendChild(head);
  qs.forEach(q => {
    const d = document.createElement('div');
    d.className = 'qitem';
    d.innerHTML = `<span class="cat">${escapeHtml(q.category)}</span><p>${q.id}. ${escapeHtml(q.question)}</p>
      <details><summary>💡 Kerangka jawaban (STAR)</summary>
      <b>S:</b> ${escapeHtml(q.star.S)}<br><b>T:</b> ${escapeHtml(q.star.T)}<br>
      <b>A:</b> ${escapeHtml(q.star.A)}<br><b>R:</b> ${escapeHtml(q.star.R)}</details>`;
    list.appendChild(d);
  });
});

/* ---- Tab 3: Cek CV ---- */
$('sampleCvBtn').addEventListener('click', () => { $('cvCheckInput').value = SAMPLE_CV; });
$('checkCvBtn').addEventListener('click', () => {
  const cv = $('cvCheckInput').value.trim();
  if (!cv) { alert('Tempel dulu isi CV Anda (atau klik “Muat Contoh CV”).'); return; }
  const r = checkCV(cv);
  $('cvEmpty').hidden = true;
  $('cvResultBody').hidden = false;
  setDonut($('cvDonutFg'), $('cvDonutText'), r.score);
  $('cvVerdict').textContent = r.score >= 80 ? 'CV Anda ramah ATS — siap kirim!' : r.score >= 60 ? 'CV cukup baik — perbaiki poin yang ditandai.' : 'CV perlu dibenahi sebelum dikirim.';
  $('cvSummary').textContent = `${r.passed} dari ${r.total} pemeriksaan lolos.`;
  const fl = $('findingList'); fl.innerHTML = '';
  r.findings.forEach(f => {
    const d = document.createElement('div');
    d.className = 'finding';
    d.innerHTML = `<span class="icon">${f.ok ? '✅' : '⚠️'}</span><span><b>${escapeHtml(f.label)}</b>${f.ok ? '' : `<span class="fix">${escapeHtml(f.fix)}</span>`}</span>`;
    fl.appendChild(d);
  });
});
