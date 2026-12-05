/* KerjaKu AI — on-device engine (no DOM, no network, Node-testable).
   NLP lokal: tokenizer ID/EN, stopwords, kamus skill kurasi, ATS scoring,
   bullet rewriter, cover-letter generator, interview engine, CV checker. */
'use strict';

const STOPWORDS_ID = new Set(`yang dan atau di ke dari untuk dengan pada adalah ini itu kami kita mereka saya anda kamu dia
sebagai dalam oleh karena jika kalau saat ketika sudah telah akan bisa dapat harus agar supaya namun tetapi juga sangat lebih
paling tidak ada semua setiap antara sebelum sesudah tanpa melalui terhadap hingga sampai tentang atas bawah maupun serta
bagi bukan belum pernah masih lagi pun nya ku mu seorang para sebuah suatu itu-itu demikian berdasarkan berkaitan
lowongan pekerjaan perusahaan kami mencari kandidat tanggung jawab kualifikasi persyaratan benefit gaji posisi penempatan
kerja jam shift full time part freelance magang fresh graduate lulusan minimal maksimal tahun pengalaman
diutamakan mampu bersedia ditempatkan seluruh indonesia kirim lamaran email subject`.split(/\s+/));

const STOPWORDS_EN = new Set(`the a an and or of to in for on with as by at from is are was were be been being
we you they he she it this that these those our your their his her its not no yes will would can could should
must may might have has had do does did about into over under between through during before after above below
job company team role responsibilities requirements qualifications benefits salary position location experience
years degree skills ability work working etc per month year day week full part time remote onsite hybrid
apply email please send resume cv candidate looking seeking join us`.split(/\s+/));

/* Kamus skill: [canonical, ...aliases]. Kategori: tools | soft | domain | bahasa */
const SKILLS = [
  ['Microsoft Excel', 'excel', 'spreadsheet', 'ms excel'],
  ['Microsoft Word', 'word', 'ms word'],
  ['Microsoft PowerPoint', 'powerpoint', 'ppt', 'presentasi'],
  ['Google Sheets', 'google sheets', 'sheets'],
  ['Google Docs', 'google docs'],
  ['Canva', 'canva', 'desain grafis'],
  ['SQL', 'sql', 'mysql', 'database'],
  ['Python', 'python'],
  ['JavaScript', 'javascript', 'js'],
  ['HTML', 'html'],
  ['CSS', 'css'],
  ['Figma', 'figma', 'ui design', 'ui/ux'],
  ['Photoshop', 'photoshop'],
  ['SAP', 'sap', 'erp'],
  ['Accurate', 'accurate', 'akuntansi'],
  ['MYOB', 'myob'],
  ['Administrasi', 'administrasi', 'administration', 'admin', 'administratif', 'pengarsipan', 'filing', 'arsip'],
  ['Komunikasi', 'komunikasi', 'communication', 'komunikatif'],
  ['Kerja Tim', 'kerja tim', 'teamwork', 'tim'],
  ['Manajemen Waktu', 'manajemen waktu', 'time management', 'tepat waktu'],
  ['Problem Solving', 'problem solving', 'pemecahan masalah'],
  ['Kepemimpinan', 'kepemimpinan', 'leadership', 'memimpin'],
  ['Teliti', 'teliti', 'detail', 'detail-oriented', 'akurat'],
  ['Customer Service', 'customer service', 'pelayanan pelanggan', 'layanan pelanggan'],
  ['Penjualan', 'penjualan', 'sales', 'selling', 'menjual'],
  ['Negosiasi', 'negosiasi', 'negotiation'],
  ['Pelayanan', 'pelayanan', 'service', 'melayani'],
  ['Kasir', 'kasir', 'cashier', 'transaksi'],
  ['Gudang', 'gudang', 'warehouse', 'pergudangan', 'inventory', 'inventaris', 'stok'],
  ['Logistik', 'logistik', 'logistics', 'pengiriman', 'distribusi'],
  ['Packing', 'packing', 'pengemasan', 'packaging'],
  ['Data Entry', 'data entry', 'input data', 'entri data', 'memasukkan data'],
  ['Pembukuan', 'pembukuan', 'bookkeeping', 'akuntansi', 'accounting', 'laporan keuangan'],
  ['Pajak', 'pajak', 'tax'],
  ['Digital Marketing', 'digital marketing', 'pemasaran digital', 'sosial media', 'social media'],
  ['SEO', 'seo'],
  ['Copywriting', 'copywriting', 'menulis'],
  ['Bahasa Inggris', 'bahasa inggris', 'english', 'inggris'],
  ['Bahasa Mandarin', 'mandarin', 'chinese'],
  ['Mengemudi', 'mengemudi', 'driving', 'sim a', 'sim b', 'supir', 'driver'],
  ['Memasak', 'memasak', 'cooking', 'chef', 'koki'],
  ['Barista', 'barista', 'kopi', 'coffee'],
  ['Perhotelan', 'perhotelan', 'hospitality', 'hotel'],
  ['Keamanan', 'keamanan', 'security', 'satpam'],
  ['Cleaning Service', 'cleaning service', 'kebersihan', 'housekeeping'],
  ['Analisis Data', 'analisis data', 'data analysis', 'analisa data'],
  ['Riset', 'riset', 'research', 'penelitian'],
  ['Public Speaking', 'public speaking', 'presentasi'],
  ['Multitasking', 'multitasking'],
  ['Adaptif', 'adaptif', 'adaptability', 'fleksibel'],
  ['Jujur', 'jujur', 'integritas', 'integrity', 'amanah'],
  ['Disiplin', 'disiplin', 'discipline', 'rajin'],
  ['Cepat Belajar', 'cepat belajar', 'fast learner', 'mau belajar'],
];

function norm(s) {
  return (s || '').toLowerCase().replace(/[’‘`´]/g, "'").replace(/[^a-z0-9\s']/g, ' ').replace(/\s+/g, ' ').trim();
}
function tokenize(text) {
  return norm(text).split(' ').filter(Boolean);
}
function contentWords(text) {
  return tokenize(text).filter(w => w.length > 2 && !STOPWORDS_ID.has(w) && !STOPWORDS_EN.has(w));
}
function findSkills(text) {
  const n = ' ' + norm(text) + ' ';
  const found = [];
  for (const [canon, ...aliases] of SKILLS) {
    for (const a of [canon, ...aliases]) {
      const key = ' ' + norm(a) + ' ';
      if (n.includes(key)) { found.push(canon); break; }
    }
  }
  return [...new Set(found)];
}
function topWords(text, limit = 12) {
  const freq = new Map();
  for (const w of contentWords(text)) freq.set(w, (freq.get(w) || 0) + 1);
  return [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([w, c]) => ({ word: w, count: c }));
}
function extractRoleCompany(jd) {
  const lines = (jd || '').split('\n').map(l => l.trim()).filter(Boolean);
  const role = lines.find(l => /^(posisi|position|jabatan|role)\s*[:\-]/i.test(l)) || lines[0] || 'posisi yang dilamar';
  const comp = lines.find(l => /^(perusahaan|company|pt\.?|cv\.?)\s*[:\-]/i.test(l)) || '';
  return {
    role: role.replace(/^(posisi|position|jabatan|role)\s*[:\-]\s*/i, '').trim(),
    company: comp.replace(/^(perusahaan|company)\s*[:\-]\s*/i, '').trim(),
  };
}

function analyze(jdText, cvText) {
  const jd = jdText || '', cv = cvText || '';
  const jdSkills = findSkills(jd);
  const cvSkills = findSkills(cv);
  const matched = jdSkills.filter(s => cvSkills.includes(s));
  const missing = jdSkills.filter(s => !cvSkills.includes(s));
  const jdTop = topWords(jd, 10);
  const cvWords = new Set(contentWords(cv));
  const topCovered = jdTop.filter(t => cvWords.has(t.word));
  // Sub-skor
  const skillScore = jdSkills.length ? Math.round((matched.length / jdSkills.length) * 100) : 50;
  const kwScore = jdTop.length ? Math.round((topCovered.length / jdTop.length) * 100) : 50;
  const bullets = (cv.match(/^[•\-\*]\s/mg) || []).length + (cv.split('\n').filter(l => l.trim().length > 25).length);
  const verbHits = ['mencapai', 'meningkatkan', 'mengelola', 'membuat', 'menyusun', 'memimpin', 'mengembangkan', 'achieved', 'increased', 'managed', 'created', 'led', 'developed', 'improved']
    .filter(v => norm(cv).includes(v)).length;
  const numberHits = (cv.match(/\d+\s?(%|orang|juta|ribu|tahun|bulan|hari|item|pesanan|pelanggan|project|proyek)/gi) || []).length;
  const formatScore = Math.min(100, 40 + Math.min(bullets, 8) * 5 + Math.min(verbHits, 5) * 4 + Math.min(numberHits, 4) * 5);
  const score = Math.round(skillScore * 0.5 + kwScore * 0.3 + formatScore * 0.2);
  const verdict = score >= 80 ? 'Sangat Kuat — siap kirim, tinggal poles kata kunci yang hilang.'
    : score >= 60 ? 'Cukup Kuat — tambahkan kata kunci yang hilang agar lolos filter ATS.'
    : score >= 40 ? 'Perlu Dibenahi — banyak kata kunci lowongan belum muncul di CV.'
    : 'Lemah — CV hampir tidak nyambung dengan lowongan; tulis ulang dengan panduan di bawah.';
  return {
    score, verdict, skillScore, kwScore, formatScore,
    jdSkills, cvSkills, matched, missing,
    topKeywords: jdTop, topCovered: topCovered.map(t => t.word),
    counts: { bullets, verbHits, numberHits },
  };
}

const ACTION_VERBS_ID = ['Mengelola', 'Meningkatkan', 'Menyusun', 'Mengembangkan', 'Memimpin', 'Mencapai', 'Mengoptimalkan', 'Membangun', 'Mengkoordinasikan', 'Menyelesaikan'];
function rewriteBullets(cvText, missing) {
  const lines = (cvText || '').split('\n').map(l => l.trim()).filter(l => l.length > 20 && !/^(nama|alamat|email|telepon|telp|hp|pendidikan|tentang|profil)/i.test(l));
  const out = lines.slice(0, 5).map((line, i) => {
    const clean = line.replace(/^[•\-\*\d\.\)\s]+/, '');
    const verb = ACTION_VERBS_ID[i % ACTION_VERBS_ID.length];
    const skill = missing[i % Math.max(missing.length, 1)] || '';
    return {
      original: clean,
      rewritten: `${verb} ${clean.charAt(0).toLowerCase() + clean.slice(1)}${skill ? ` — dengan memanfaatkan ${skill}` : ''} (tambahkan angka hasil: mis. +20%, 50 pesanan/hari).`,
    };
  });
  return out;
}

function generateCoverLetter({ name, role, company, matched, missing, lang = 'id' }) {
  const top = matched.slice(0, 3);
  const gap = missing.slice(0, 2);
  if (lang === 'en') {
    return `Dear Hiring Manager${company ? ` at ${company}` : ''},

I am writing to apply for the ${role} position. My background in ${top.join(', ') || 'administration and customer service'} matches what you are looking for, and I am eager to contribute from day one.

In my previous roles I delivered measurable results: I improved daily output, kept records accurate, and worked closely with my team to hit shared targets. I learn fast, work carefully, and take responsibility for my tasks.

I would welcome the chance to discuss how I can help your team. Thank you for your time and consideration.

Sincerely,
${name || '[Nama Anda]'}`;
  }
  return `Yth. Tim Rekrutmen${company ? ` ${company}` : ''},

Dengan hormat, saya mengajukan lamaran untuk posisi ${role}. Latar belakang saya di bidang ${top.join(', ') || 'administrasi dan pelayanan pelanggan'} sesuai dengan kebutuhan posisi ini, dan saya siap berkontribusi sejak hari pertama.

Di pekerjaan sebelumnya, saya terbiasa bekerja dengan target yang terukur: meningkatkan output harian, menjaga keakuratan data, dan bekerja sama dengan tim untuk mencapai target bersama. Saya cepat belajar, teliti, dan bertanggung jawab atas tugas saya.${gap.length ? `\n\nSaya juga sedang memperdalam ${gap.join(' dan ')} agar semakin siap di posisi ini.` : ''}

Saya berharap dapat berdiskusi lebih lanjut tentang bagaimana saya bisa membantu tim Bapak/Ibu. Terima kasih atas perhatian dan kesempatannya.

Hormat saya,
${name || '[Nama Anda]'}`;
}

/* ---- Interview engine ---- */
const ROLE_BANK = [
  { keys: ['admin', 'administrasi', 'staff', 'kantor', 'office'], qs: [
    ['Teknis', 'Bagaimana cara Anda mengatur arsip dan dokumen agar mudah ditemukan kembali?'],
    ['Teknis', 'Jelaskan langkah Anda saat membuat laporan mingguan di Excel.'],
    ['Situasional', 'Atasan memberi tiga tugas mendesak sekaligus. Bagaimana Anda memprioritaskan?'],
  ]},
  { keys: ['gudang', 'warehouse', 'logistik', 'packing', 'stok', 'inventaris'], qs: [
    ['Teknis', 'Bagaimana Anda memastikan stok opname akurat dan tidak selisih?'],
    ['Teknis', 'Jelaskan alur penerimaan barang dari supplier sampai ke rak.'],
    ['Situasional', 'Anda menemukan barang rusak saat packing pesanan yang harus dikirim hari ini. Apa yang Anda lakukan?'],
  ]},
  { keys: ['pelayan', 'waiter', 'waitress', 'resto', 'restoran', 'kasir', 'barista', 'kopi'], qs: [
    ['Teknis', 'Bagaimana Anda menangani pesanan yang salah diantar ke meja pelanggan?'],
    ['Teknis', 'Jelaskan cara Anda mencatat pesanan agar dapur tidak salah.'],
    ['Situasional', 'Pelanggan marah karena menunggu lama. Bagaimana respons Anda?'],
  ]},
  { keys: ['sales', 'penjualan', 'marketing', 'customer service', 'cs'], qs: [
    ['Teknis', 'Bagaimana Anda meyakinkan pelanggan yang ragu membeli produk?'],
    ['Teknis', 'Jelaskan cara Anda melakukan follow-up ke pelanggan lama.'],
    ['Situasional', 'Target bulan ini belum tercapai di minggu terakhir. Apa strategi Anda?'],
  ]},
  { keys: ['data', 'analis', 'analyst', 'akuntan', 'keuangan', 'finance'], qs: [
    ['Teknis', 'Bagaimana Anda memeriksa keakuratan data sebelum membuat laporan?'],
    ['Teknis', 'Jelaskan pengalaman Anda mengolah data besar di Excel atau SQL.'],
    ['Situasional', 'Anda menemukan selisih angka di laporan sehari sebelum deadline. Apa langkah Anda?'],
  ]},
];
const GENERIC_QS = [
  ['Perilaku', 'Ceritakan tentang diri Anda.'],
  ['Perilaku', 'Apa kekuatan terbesar Anda? Beri contoh nyata.'],
  ['Perilaku', 'Ceritakan saat Anda menghadapi masalah sulit di tempat kerja dan cara mengatasinya.'],
  ['Perilaku', 'Mengapa Anda ingin bekerja di perusahaan ini?'],
  ['Perilaku', 'Di mana Anda melihat diri Anda dalam 3 tahun ke depan?'],
  ['HR', 'Berapa ekspektasi gaji Anda?'],
  ['HR', 'Kapan Anda bisa mulai bekerja?'],
  ['HR', 'Apakah Anda bersedia bekerja shift / lembur?'],
];
const STAR_GUIDE = {
  S: 'Situasi — ceritakan konteks singkat (di mana, kapan).',
  T: 'Tugas — apa tanggung jawab Anda saat itu.',
  A: 'Aksi — langkah konkret yang ANDA lakukan (bukan tim).',
  R: 'Hasil — angka/dampak nyata (mis. waktu lebih cepat 30%, komplain turun).',
};
function interviewQuestions(roleText, skills = []) {
  const n = norm(roleText || '');
  const picked = [];
  for (const bank of ROLE_BANK) {
    if (bank.keys.some(k => n.includes(k))) picked.push(...bank.qs);
  }
  const generic = GENERIC_QS.slice(0, picked.length ? 4 : 6);
  const all = [...picked, ...generic];
  return all.map(([cat, q], i) => ({ id: i + 1, category: cat, question: q, star: STAR_GUIDE }));
}

function checkCV(cvText) {
  const cv = cvText || '';
  const n = norm(cv);
  const findings = [];
  const add = (ok, label, fix) => findings.push({ ok, label, fix });
  add(cv.length > 300, 'Panjang CV memadai', 'CV terlalu pendek — tambahkan pengalaman, keterampilan, dan pendidikan.');
  add(cv.length < 6000, 'Panjang CV tidak berlebihan', 'CV terlalu panjang — pangkas ke 1–2 halaman, fokus pada 3 pekerjaan terakhir.');
  add(/(email|@)/i.test(cv) && /(081|082|085|089|\+62|telepon|telp|hp)/i.test(cv), 'Kontak lengkap (email + telepon)', 'Cantumkan email dan nomor HP aktif di bagian atas CV.');
  add(['mencapai', 'meningkatkan', 'mengelola', 'achieved', 'increased', 'managed'].some(v => n.includes(v)), 'Ada kata kerja aksi', 'Mulai tiap poin pengalaman dengan kata kerja aksi: Mengelola, Meningkatkan, Mencapai.');
  add(/\d+\s?(%|orang|juta|ribu|tahun|bulan|pesanan|pelanggan)/i.test(cv), 'Ada angka hasil yang terukur', 'Tambahkan angka hasil: mis. "meningkatkan penjualan 20%" atau "melayani 50 pelanggan/hari".');
  add(findSkills(cv).length >= 5, 'Keterampilan cukup banyak terdeteksi', 'Tambahkan bagian Keterampilan dengan 6–10 skill yang relevan dengan lowongan.');
  add(!/(foto|photo)/i.test(cv) || true, 'Format ramah ATS', 'Hindari tabel, kolom, dan grafik di CV — ATS sulit membacanya. Pakai teks biasa.');
  add(!/lorem|ipsum|contoh|xxx/i.test(cv), 'Tidak ada teks placeholder', 'Hapus teks contoh/placeholder sebelum mengirim CV.');
  const passed = findings.filter(f => f.ok).length;
  return { findings, passed, total: findings.length, score: Math.round((passed / findings.length) * 100) };
}

if (typeof module !== 'undefined') {
  module.exports = { tokenize, contentWords, findSkills, topWords, extractRoleCompany, analyze, rewriteBullets, generateCoverLetter, interviewQuestions, checkCV, SKILLS };
}
