import { countWord } from './format'
import type { LanguageCode, OverallAuditStatus } from './schemas'

export interface Copy {
  navSamples: string
  navDocuments: string
  newAudit: string
  newAuditShort: string
  heroTitle: string
  heroLead: string
  runSampleA: string
  uploadDocs: string
  sheetMeta: (nights: number, cities: string) => string
  samplesTitle: string
  samplesIntro: string
  runSample: string
  sampleTitles: Record<'A' | 'B' | 'C', string>
  outcomeReady: string
  outcomeIssues: (red: number, manual: number) => string
  loadingSamples: string
  requestTitle: string
  requestPlaceholder: string
  regionLabel: string
  regionAuto: string
  simulateFx: string
  simulateLlm: string
  runAgent: string
  running: string
  documentsTitle: string
  addBlank: string
  uploadFile: string
  remove: string
  documentsEmpty: string
  fileTooBig: string
  binaryNote: string
  needDocuments: string
  errorTitle: string
  loadingTitle: string
  stampLabel: string
  stampLow: (red: number, manual: number, status: OverallAuditStatus) => string
  verdict: (red: number, manual: number, tidy: number, status: OverallAuditStatus) => string
  summary: (name: string, nights: number, cities: string, usedFallback: boolean, provider: string) => string
  readiness: string
  timelineTitle: string
  timelineHint: string
  findingsTitle: string
  findingsCounts: (red: number, manual: number, tidy: number) => string
  severity: { red_flag: string; manual_check: string; warning: string; pass: string }
  foundIn: string
  doThis: string
  balanceLabel: string
  balancePlaceholder: string
  currencyLabel: string
  rerun: string
  traceTitle: string
  traceStates: { done: string; fallback: string; skipped: string; flagged: string; failed: string }
  earlierTitle: string
  earlierPrivacy: string
  clear: string
  noHistory: string
  statusLabels: Record<OverallAuditStatus, string>
  gateTitle: string
  gateBody: string
  approve: string
  approved: string
  downloadReport: string
  locked: string
  draftsTitle: string
  draftsHint: string
  fixesFinding: (n: number) => string
  draftNote: string
  copyDraft: string
  copied: string
  toLine: string
  subjectLine: string
  footerPrivacy: string
  footerDisclaimer: string
  languageLabel: string
  gateBodyNoDrafts: string
  copyFailed: string
  timelineMissing: string
  sampleHeading: (name: string) => string
  sampleError: string
}

const lower = (s: string) => s.toLowerCase()

const en: Copy = {
  navSamples: 'Sample packets',
  navDocuments: 'Your documents',
  newAudit: 'Start a new audit',
  newAuditShort: 'New audit',
  heroTitle: 'Find the gap before the consulate does.',
  heroLead:
    'Upload your flight, hotel, leave letter, cover letter and bank statement. VisaGate lines them up on one timeline, checks names, cities and money, then writes the emails that fix what it finds. Nothing is copied or exported until you say so.',
  runSampleA: 'Run Sample A',
  uploadDocs: 'Upload my documents',
  sheetMeta: (n, c) => `${n} nights${c ? `, ${c}` : ''}`,
  samplesTitle: 'Sample packets',
  samplesIntro:
    'Each one loads real documents and runs the full agent. The small chart beside each is that packet\'s own timeline.',
  runSample: 'Run sample',
  sampleTitles: {
    A: 'Schengen trip with problems',
    B: 'A clean packet',
    C: 'Jakarta to Paris on a tight budget',
  },
  outcomeReady: 'Nothing to fix.',
  outcomeIssues: (r, m) =>
    `${countWord(r)} red ${r === 1 ? 'flag' : 'flags'}${m > 0 ? `, ${m} for you to check` : ''}.`,
  loadingSamples: 'Reading the samples...',
  requestTitle: 'Your request',
  requestPlaceholder:
    'For example: check my Schengen visa packet against the 100 EUR a day rule and draft the emails I need to send.',
  regionLabel: 'Destination',
  regionAuto: 'Detect from my documents',
  simulateFx: 'Pretend the exchange rate service is down',
  simulateLlm: 'Pretend the AI reading step failed',
  runAgent: 'Run VisaGate',
  running: 'Running...',
  documentsTitle: 'Your documents',
  addBlank: 'Add a blank document',
  uploadFile: 'Upload PDF, JPG, PNG or TXT',
  remove: 'Remove',
  documentsEmpty: 'No documents yet. Run a sample packet above, or add your own.',
  fileTooBig: 'is larger than 4 MB',
  binaryNote: 'Sent to the AI reader so it can read the text. VisaGate does not store it.',
  needDocuments: 'Add at least one document first.',
  errorTitle: 'The audit stopped',
  loadingTitle: 'Reading your documents',
  stampLabel: 'RED FLAGS',
  stampLow: (_r, m, s) => (m > 0 ? `and ${m} to check` : s === 'READY_TO_SUBMIT' ? 'ready to submit' : ''),
  verdict: (r, m, t, s) =>
    s === 'RED_FLAGS_FOUND'
      ? `Fix ${lower(countWord(r))} ${r === 1 ? 'thing' : 'things'} before you submit.`
      : s === 'NEEDS_MANUAL_CHECK'
        ? `${countWord(m)} ${m === 1 ? 'thing needs' : 'things need'} you before you submit.`
        : t > 0
          ? 'Ready to submit, with small things to tidy.'
          : 'Ready to submit. Nothing to fix.',
  summary: (name, n, c, fb, p) =>
    `${name}, ${n} nights${c ? `, ${c}` : ''}. ${fb ? 'The AI reading step was unavailable, so the built in parser read your documents.' : `Read with ${p}.`}`,
  readiness: 'readiness out of 100',
  timelineTitle: 'Your packet on one timeline',
  timelineHint: 'Each number below matches a finding.',
  findingsTitle: 'What to fix',
  findingsCounts: (r, m, t) =>
    [r > 0 && `${r} red ${r === 1 ? 'flag' : 'flags'}`, m > 0 && `${m} for you to check`, t > 0 && `${t} to tidy`]
      .filter(Boolean)
      .join(', ') || 'Everything passed',
  severity: { red_flag: 'Red flag', manual_check: 'Needs you', warning: 'Worth tidying', pass: 'Passed' },
  foundIn: 'Found in',
  doThis: 'Do this:',
  balanceLabel: 'Closing balance from your statement',
  balancePlaceholder: 'For example 380400',
  currencyLabel: 'Currency',
  rerun: 'Run the check again',
  traceTitle: 'How the agent worked',
  traceStates: { done: 'done', fallback: 'fallback', skipped: 'skipped', flagged: 'flagged', failed: 'failed' },
  earlierTitle: 'Earlier audits in this browser',
  earlierPrivacy: 'Only the name, status and score are kept. Never the documents, passport numbers or balances.',
  clear: 'Clear',
  noHistory: 'No audits yet.',
  statusLabels: {
    READY_TO_SUBMIT: 'ready',
    NEEDS_MANUAL_CHECK: 'needs a check',
    RED_FLAGS_FOUND: 'red flags',
  },
  gateTitle: 'Nothing leaves this page until you approve.',
  gateBody: 'Read the drafts below. Once you approve, copying and the report download unlock.',
  approve: 'I read the drafts, unlock',
  approved: 'Approved by you',
  downloadReport: 'Download report',
  locked: 'locked',
  draftsTitle: 'Drafts to send',
  draftsHint: 'Edit the wording before you send anything. A draft is only a starting point.',
  fixesFinding: (n) => `Fixes finding ${n}`,
  draftNote: 'Send it, wait for the reply, then add the new document to your packet before you apply.',
  copyDraft: 'Copy this draft',
  copied: 'Copied',
  toLine: 'To:',
  subjectLine: 'Subject:',
  footerPrivacy: 'VisaGate does not store your documents. The AI reading step sends them to an AI provider that processes them to read the text.',
  footerDisclaimer: 'Funds figures are guidelines, not legal advice.',
  languageLabel: 'Language',
  gateBodyNoDrafts: 'Once you approve, the report download unlocks.',
  copyFailed: 'Copy failed. Select the text and copy it yourself.',
  timelineMissing: 'No dates were found in the packet, so there is no timeline.',
  sampleHeading: (name) => `Sample A: ${name}`,
  sampleError: 'The sample timeline could not be built.',
}

const id: Copy = {
  navSamples: 'Paket contoh',
  navDocuments: 'Dokumenmu',
  newAudit: 'Mulai audit baru',
  newAuditShort: 'Audit baru',
  heroTitle: 'Temukan celahnya sebelum konsulat menemukannya.',
  heroLead:
    'Unggah tiket pesawat, hotel, surat cuti, cover letter, dan rekening koran. VisaGate menyusunnya di satu garis waktu, memeriksa nama, kota, dan uang, lalu menulis email untuk memperbaiki temuannya. Tidak ada yang disalin atau diekspor sebelum kamu setuju.',
  runSampleA: 'Jalankan Contoh A',
  uploadDocs: 'Unggah dokumenku',
  sheetMeta: (n, c) => `${n} malam${c ? `, ${c}` : ''}`,
  samplesTitle: 'Paket contoh',
  samplesIntro:
    'Setiap contoh memuat dokumen sungguhan dan menjalankan agen penuh. Grafik kecil di sampingnya adalah garis waktu paket itu sendiri.',
  runSample: 'Jalankan contoh',
  sampleTitles: {
    A: 'Perjalanan Schengen yang bermasalah',
    B: 'Paket yang bersih',
    C: 'Jakarta ke Paris dengan dana pas',
  },
  outcomeReady: 'Tidak ada yang perlu diperbaiki.',
  outcomeIssues: (r, m) => `${r} red flag${m > 0 ? `, ${m} perlu kamu cek` : ''}.`,
  loadingSamples: 'Membaca contoh...',
  requestTitle: 'Permintaanmu',
  requestPlaceholder:
    'Contoh: cek paket visa Schengen saya dengan aturan 100 EUR per hari dan buatkan email yang perlu saya kirim.',
  regionLabel: 'Tujuan',
  regionAuto: 'Deteksi dari dokumenku',
  simulateFx: 'Pura-pura layanan kurs sedang mati',
  simulateLlm: 'Pura-pura langkah baca AI gagal',
  runAgent: 'Jalankan VisaGate',
  running: 'Berjalan...',
  documentsTitle: 'Dokumenmu',
  addBlank: 'Tambah dokumen kosong',
  uploadFile: 'Unggah PDF, JPG, PNG atau TXT',
  remove: 'Hapus',
  documentsEmpty: 'Belum ada dokumen. Jalankan paket contoh di atas, atau tambahkan dokumenmu.',
  fileTooBig: 'lebih besar dari 4 MB',
  binaryNote: 'Dikirim ke pembaca AI agar teksnya terbaca. VisaGate tidak menyimpannya.',
  needDocuments: 'Tambahkan setidaknya satu dokumen dulu.',
  errorTitle: 'Audit berhenti',
  loadingTitle: 'Membaca dokumenmu',
  stampLabel: 'RED FLAG',
  stampLow: (_r, m, s) => (m > 0 ? `dan ${m} perlu dicek` : s === 'READY_TO_SUBMIT' ? 'siap diajukan' : ''),
  verdict: (r, m, t, s) =>
    s === 'RED_FLAGS_FOUND'
      ? `Perbaiki ${r} hal sebelum mengajukan.`
      : s === 'NEEDS_MANUAL_CHECK'
        ? `${m} hal butuh kamu sebelum mengajukan.`
        : t > 0
          ? 'Siap diajukan, ada hal kecil untuk dirapikan.'
          : 'Siap diajukan. Tidak ada yang perlu diperbaiki.',
  summary: (name, n, c, fb, p) =>
    `${name}, ${n} malam${c ? `, ${c}` : ''}. ${fb ? 'Langkah baca AI tidak tersedia, jadi parser bawaan yang membaca dokumenmu.' : `Dibaca dengan ${p}.`}`,
  readiness: 'kesiapan dari 100',
  timelineTitle: 'Paketmu di satu garis waktu',
  timelineHint: 'Setiap nomor di bawah cocok dengan satu temuan.',
  findingsTitle: 'Yang perlu diperbaiki',
  findingsCounts: (r, m, t) =>
    [r > 0 && `${r} red flag`, m > 0 && `${m} perlu kamu cek`, t > 0 && `${t} untuk dirapikan`]
      .filter(Boolean)
      .join(', ') || 'Semuanya lolos',
  severity: { red_flag: 'Red flag', manual_check: 'Butuh kamu', warning: 'Sebaiknya dirapikan', pass: 'Lolos' },
  foundIn: 'Ditemukan di',
  doThis: 'Lakukan ini:',
  balanceLabel: 'Saldo akhir dari rekening koranmu',
  balancePlaceholder: 'Contoh 380400',
  currencyLabel: 'Mata uang',
  rerun: 'Jalankan pengecekan lagi',
  traceTitle: 'Cara kerja agen',
  traceStates: { done: 'selesai', fallback: 'cadangan', skipped: 'dilewati', flagged: 'ada catatan', failed: 'gagal' },
  earlierTitle: 'Audit sebelumnya di browser ini',
  earlierPrivacy: 'Hanya nama, status, dan skor yang disimpan. Tidak pernah dokumen, nomor paspor, atau saldo.',
  clear: 'Hapus',
  noHistory: 'Belum ada audit.',
  statusLabels: {
    READY_TO_SUBMIT: 'siap',
    NEEDS_MANUAL_CHECK: 'perlu dicek',
    RED_FLAGS_FOUND: 'red flag',
  },
  gateTitle: 'Tidak ada yang keluar dari halaman ini sebelum kamu setuju.',
  gateBody: 'Baca draf di bawah. Setelah kamu setuju, tombol salin dan unduh laporan terbuka.',
  approve: 'Sudah saya baca, buka kunci',
  approved: 'Disetujui olehmu',
  downloadReport: 'Unduh laporan',
  locked: 'terkunci',
  draftsTitle: 'Draf untuk dikirim',
  draftsHint: 'Ubah kalimatnya sebelum kamu mengirim apa pun. Draf hanyalah titik awal.',
  fixesFinding: (n) => `Memperbaiki temuan ${n}`,
  draftNote: 'Kirim, tunggu balasannya, lalu tambahkan dokumen baru ke paketmu sebelum mengajukan.',
  copyDraft: 'Salin draf ini',
  copied: 'Tersalin',
  toLine: 'Kepada:',
  subjectLine: 'Subjek:',
  footerPrivacy: 'VisaGate tidak menyimpan dokumenmu. Langkah baca AI mengirimnya ke penyedia AI yang memprosesnya untuk membaca teks.',
  footerDisclaimer: 'Angka dana adalah panduan, bukan nasihat hukum.',
  languageLabel: 'Bahasa',
  gateBodyNoDrafts: 'Setelah kamu setuju, unduh laporan terbuka.',
  copyFailed: 'Gagal menyalin. Pilih teksnya dan salin sendiri.',
  timelineMissing: 'Tanggal tidak ditemukan di paketmu, jadi garis waktu tidak bisa dibuat.',
  sampleHeading: (name) => `Contoh A: ${name}`,
  sampleError: 'Garis waktu contoh tidak bisa dibuat.',
}

const hi: Copy = {
  navSamples: 'नमूना पैकेट',
  navDocuments: 'आपके दस्तावेज़',
  newAudit: 'नया ऑडिट शुरू करें',
  newAuditShort: 'नया ऑडिट',
  heroTitle: 'दूतावास से पहले, कमी आप खुद पकड़ लें।',
  heroLead:
    'अपनी फ्लाइट, होटल, छुट्टी का पत्र, कवर लेटर और बैंक स्टेटमेंट अपलोड करें। VisaGate इन्हें एक टाइमलाइन पर रखता है, नाम, शहर और पैसे जांचता है, फिर कमियाँ ठीक करने वाले ईमेल लिखता है। आपकी अनुमति के बिना कुछ भी कॉपी या एक्सपोर्ट नहीं होता।',
  runSampleA: 'नमूना A चलाएं',
  uploadDocs: 'मेरे दस्तावेज़ अपलोड करें',
  sheetMeta: (n, c) => `${n} रातें${c ? `, ${c}` : ''}`,
  samplesTitle: 'नमूना पैकेट',
  samplesIntro:
    'हर नमूना असली दस्तावेज़ लोड करता है और पूरा एजेंट चलाता है। उसके बगल का छोटा चार्ट उसी पैकेट की अपनी टाइमलाइन है।',
  runSample: 'नमूना चलाएं',
  sampleTitles: {
    A: 'समस्याओं वाली शेंगेन यात्रा',
    B: 'साफ़ पैकेट',
    C: 'तंग बजट में जकार्ता से पेरिस',
  },
  outcomeReady: 'कुछ भी ठीक करने को नहीं है।',
  outcomeIssues: (r, m) => `${r} रेड फ्लैग${m > 0 ? `, ${m} आपको जांचने हैं` : ''}।`,
  loadingSamples: 'नमूने पढ़ रहे हैं...',
  requestTitle: 'आपका अनुरोध',
  requestPlaceholder:
    'उदाहरण: मेरे शेंगेन वीज़ा पैकेट को 100 EUR प्रति दिन के नियम से जांचें और जो ईमेल भेजने हैं उनके ड्राफ्ट बनाएं।',
  regionLabel: 'गंतव्य',
  regionAuto: 'मेरे दस्तावेज़ों से पहचानें',
  simulateFx: 'मान लें कि विनिमय दर सेवा बंद है',
  simulateLlm: 'मान लें कि AI पढ़ने का चरण विफल हुआ',
  runAgent: 'VisaGate चलाएं',
  running: 'चल रहा है...',
  documentsTitle: 'आपके दस्तावेज़',
  addBlank: 'खाली दस्तावेज़ जोड़ें',
  uploadFile: 'PDF, JPG, PNG या TXT अपलोड करें',
  remove: 'हटाएं',
  documentsEmpty: 'अभी कोई दस्तावेज़ नहीं है। ऊपर कोई नमूना चलाएं, या अपने दस्तावेज़ जोड़ें।',
  fileTooBig: '4 MB से बड़ी है',
  binaryNote: 'पढ़ने के लिए AI पाठक को भेजी जाती है। VisaGate इसे सहेजता नहीं।',
  needDocuments: 'पहले कम से कम एक दस्तावेज़ जोड़ें।',
  errorTitle: 'ऑडिट रुक गया',
  loadingTitle: 'आपके दस्तावेज़ पढ़ रहे हैं',
  stampLabel: 'रेड फ्लैग',
  stampLow: (_r, m, s) => (m > 0 ? `और ${m} जांचने हैं` : s === 'READY_TO_SUBMIT' ? 'जमा करने को तैयार' : ''),
  verdict: (r, m, t, s) =>
    s === 'RED_FLAGS_FOUND'
      ? `जमा करने से पहले ${r} बातें ठीक करें।`
      : s === 'NEEDS_MANUAL_CHECK'
        ? `जमा करने से पहले ${m} बात पर आपकी जांच चाहिए।`
        : t > 0
          ? 'जमा करने को तैयार, कुछ छोटी बातें सुधारनी हैं।'
          : 'जमा करने को तैयार। कुछ भी ठीक करने को नहीं है।',
  summary: (name, n, c, fb, p) =>
    `${name}, ${n} रातें${c ? `, ${c}` : ''}। ${fb ? 'AI पढ़ने का चरण उपलब्ध नहीं था, इसलिए बिल्ट इन पार्सर ने आपके दस्तावेज़ पढ़े।' : `${p} से पढ़ा गया।`}`,
  readiness: '100 में से तैयारी',
  timelineTitle: 'आपका पैकेट एक टाइमलाइन पर',
  timelineHint: 'नीचे का हर नंबर एक निष्कर्ष से जुड़ा है।',
  findingsTitle: 'क्या ठीक करना है',
  findingsCounts: (r, m, t) =>
    [r > 0 && `${r} रेड फ्लैग`, m > 0 && `${m} आपको जांचने हैं`, t > 0 && `${t} सुधारने हैं`]
      .filter(Boolean)
      .join(', ') || 'सब कुछ ठीक है',
  severity: { red_flag: 'रेड फ्लैग', manual_check: 'आपकी जांच चाहिए', warning: 'सुधारना बेहतर', pass: 'ठीक' },
  foundIn: 'यहाँ मिला',
  doThis: 'यह करें:',
  balanceLabel: 'आपके स्टेटमेंट का क्लोजिंग बैलेंस',
  balancePlaceholder: 'उदाहरण 380400',
  currencyLabel: 'मुद्रा',
  rerun: 'जांच फिर चलाएं',
  traceTitle: 'एजेंट ने कैसे काम किया',
  traceStates: { done: 'पूरा', fallback: 'विकल्प', skipped: 'छोड़ा', flagged: 'टिप्पणी', failed: 'विफल' },
  earlierTitle: 'इस ब्राउज़र में पिछले ऑडिट',
  earlierPrivacy: 'सिर्फ नाम, स्थिति और स्कोर सहेजे जाते हैं। दस्तावेज़, पासपोर्ट नंबर या बैलेंस कभी नहीं।',
  clear: 'साफ़ करें',
  noHistory: 'अभी कोई ऑडिट नहीं।',
  statusLabels: {
    READY_TO_SUBMIT: 'तैयार',
    NEEDS_MANUAL_CHECK: 'जांच चाहिए',
    RED_FLAGS_FOUND: 'रेड फ्लैग',
  },
  gateTitle: 'आपकी मंज़ूरी के बिना इस पेज से कुछ बाहर नहीं जाता।',
  gateBody: 'नीचे के ड्राफ्ट पढ़ें। मंज़ूरी देते ही कॉपी और रिपोर्ट डाउनलोड खुल जाते हैं।',
  approve: 'मैंने ड्राफ्ट पढ़े, खोलें',
  approved: 'आपने मंज़ूर किया',
  downloadReport: 'रिपोर्ट डाउनलोड करें',
  locked: 'बंद',
  draftsTitle: 'भेजने के ड्राफ्ट',
  draftsHint: 'कुछ भी भेजने से पहले शब्द बदल लें। ड्राफ्ट सिर्फ शुरुआत है।',
  fixesFinding: (n) => `निष्कर्ष ${n} ठीक करता है`,
  draftNote: 'इसे भेजें, जवाब का इंतज़ार करें, फिर आवेदन से पहले नया दस्तावेज़ अपने पैकेट में जोड़ें।',
  copyDraft: 'यह ड्राफ्ट कॉपी करें',
  copied: 'कॉपी हुआ',
  toLine: 'प्रति:',
  subjectLine: 'विषय:',
  footerPrivacy: 'VisaGate आपके दस्तावेज़ सहेजता नहीं। AI पढ़ने का चरण उन्हें टेक्स्ट पढ़ने के लिए एक AI प्रदाता को भेजता है।',
  footerDisclaimer: 'राशि के आंकड़े सिर्फ मार्गदर्शन हैं, कानूनी सलाह नहीं।',
  languageLabel: 'भाषा',
  gateBodyNoDrafts: 'अनुमति देते ही रिपोर्ट डाउनलोड खुल जाता है।',
  copyFailed: 'कॉपी नहीं हुआ। टेक्स्ट चुनकर खुद कॉपी करें।',
  timelineMissing: 'पैकेट में तारीखें नहीं मिलीं, इसलिए टाइमलाइन नहीं बन सकी।',
  sampleHeading: (name) => `नमूना A: ${name}`,
  sampleError: 'नमूना टाइमलाइन नहीं बन सकी।',
}

export const COPY: Record<LanguageCode, Copy> = { en, id, hi }
