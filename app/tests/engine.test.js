/* KerjaKu AI — engine unit tests (node, no deps). Run: node app/tests/engine.test.js */
'use strict';
const E = require('../engine.js');
let pass = 0, fail = 0;
function t(name, cond) { if (cond) { pass++; console.log('  PASS', name); } else { fail++; console.log('  FAIL', name); } }

const JD = `Posisi: Staff Administrasi
Perusahaan: PT Maju Bersama
Kami mencari Staff Administrasi yang menguasai Microsoft Excel, Google Sheets, dan administrasi. Bertanggung jawab atas data entry, pengarsipan dokumen, dan komunikasi dengan tim gudang. Diutamakan yang teliti, mampu bekerja dalam tim, dan menguasai pembukuan dasar.`;
const CV = `Nama: Budi Santoso
Pengalaman: Staff Administrasi di PT Sinar Jaya (2023-2025). Mengelola data entry 200 dokumen per hari dengan Microsoft Excel dan Google Sheets. Meningkatkan akurasi arsip 25% dan menyusun laporan mingguan. Teliti, komunikatif, dan mampu bekerja dalam tim.
Keterampilan: Microsoft Excel, Google Sheets, Administrasi, Komunikasi, Kerja Tim.`;

t('tokenize splits & lowercases', E.tokenize('Hello World, Excel!').join(',') === 'hello,world,excel');
t('contentWords drops ID stopwords', !E.contentWords('saya mencari pekerjaan di perusahaan').includes('saya'));
t('contentWords drops EN stopwords', !E.contentWords('the job at the company').includes('the'));
t('findSkills detects Excel + Sheets', E.findSkills(JD).includes('Microsoft Excel') && E.findSkills(JD).includes('Google Sheets'));
t('findSkills detects soft skills', E.findSkills(JD).includes('Teliti') && E.findSkills(JD).includes('Kerja Tim'));
t('findSkills empty on empty text', E.findSkills('').length === 0);
t('topWords ranks frequent words', E.topWords('excel excel excel gudang gudang data', 2)[0].word === 'excel');
t('extractRoleCompany parses role', E.extractRoleCompany(JD).role.includes('Staff Administrasi'));
t('analyze score in range', (() => { const a = E.analyze(JD, CV); return a.score >= 0 && a.score <= 100; })());
t('analyze strong match on sample', E.analyze(JD, CV).score >= 70);
t('analyze deterministic', E.analyze(JD, CV).score === E.analyze(JD, CV).score);
t('analyze matched contains Excel', E.analyze(JD, CV).matched.includes('Microsoft Excel'));
t('analyze missing lists Pembukuan', E.analyze(JD, CV).missing.includes('Pembukuan'));
t('analyze empty CV scores low', E.analyze(JD, '').score < 40);
t('analyze empty JD does not crash', E.analyze('', CV).score >= 0);
t('rewriteBullets returns items', E.rewriteBullets(CV, ['Pembukuan']).length > 0);
t('rewriteBullets injects missing skill', E.rewriteBullets(CV, ['Pembukuan'])[0].rewritten.includes('Pembukuan'));
t('cover letter ID contains role', E.generateCoverLetter({ name: 'Budi', role: 'Staff Administrasi', company: 'PT Maju Bersama', matched: ['Microsoft Excel'], missing: [], lang: 'id' }).includes('Staff Administrasi'));
t('cover letter EN is English', E.generateCoverLetter({ name: 'Budi', role: 'Admin', company: '', matched: [], missing: [], lang: 'en' }).includes('Dear Hiring Manager'));
t('interviewQuestions admin role returns role qs', E.interviewQuestions('Staff Administrasi gudang', []).some(q => q.question.includes('arsip')));
t('interviewQuestions generic fallback', E.interviewQuestions('pekerjaan apa saja', []).length >= 6);
t('checkCV flags missing numbers', E.checkCV('Nama saya Budi. Saya rajin dan jujur.').findings.find(f => f.label.includes('angka'))?.ok === false);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
