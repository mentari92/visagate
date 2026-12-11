import type { LanguageCode } from './schemas'

export const COPY: Record<
  LanguageCode,
  {
    tagline: string
    subtitle: string
    promptLabel: string
    promptPlaceholder: string
    presetsTitle: string
    uploadTitle: string
    uploadHint: string
    runAgent: string
    running: string
    simulateFxFailure: string
    planTitle: string
    findingsTitle: string
    manualCheckTitle: string
    manualBalancePlaceholder: string
    rerunCheck: string
    draftsTitle: string
    confirmationTitle: string
    confirmationBody: string
    approveAction: string
    approvedBadge: string
    copyDraft: string
    downloadReport: string
    historyTitle: string
    clearHistory: string
    readyStatus: string
    manualStatus: string
    redFlagStatus: string
    regionLabel: string
    regionAuto: string
    simulateLlmFailure: string
    addDocument: string
    removeDocument: string
    providerLabel: string
    readinessLabel: string
    noHistory: string
    evidenceLabel: string
    actionLabel: string
    currencyLabel: string
  }
> = {
  en: {
    tagline: 'Pre-Submission Visa Document Audit Agent',
    subtitle:
      'Plans every check, extracts evidence with AI, verifies live FX via frankfurter.dev, catches embassy red flags deterministically, and requires approval before drafting or exporting.',
    promptLabel: 'Plain-language request for the agent',
    promptPlaceholder:
      'Example: Audit my Schengen visa packet, verify if my bank balance meets €100/day, and draft fix emails for any mismatches.',
    presetsTitle: '1-Click Test Packets (No Login Required)',
    uploadTitle: 'Packet Documents (Upload PDF/Image/Text or Edit Inline)',
    uploadHint: 'Add PDF, JPG, PNG, or TXT files — never stored on our server.',
    runAgent: 'Run VisaGate Agent',
    running: 'Agent running...',
    simulateFxFailure: 'Simulate FX API failure (test safe recovery)',
    planTitle: 'Agent Execution Plan & Tool Trace',
    findingsTitle: 'Cross-Document Audit Findings',
    manualCheckTitle: 'Guardrail: Manual Verification Required',
    manualBalancePlaceholder: 'Enter verified balance (e.g. 380400)',
    rerunCheck: 'Re-run Cross-Check (Instant)',
    draftsTitle: 'Ready-to-Use Action Drafts',
    confirmationTitle: 'Human Confirmation Gate',
    confirmationBody:
      'VisaGate never sends, emails, or exports final visa communications without your explicit approval. Review the generated drafts before unlocking copy/download actions.',
    approveAction: 'I Reviewed & Approve Export / Copy',
    approvedBadge: 'Approved by Applicant',
    copyDraft: 'Copy Draft',
    downloadReport: 'Download Audit Report (.md)',
    historyTitle: 'Recent Audits (Saved in Browser)',
    clearHistory: 'Clear',
    readyStatus: 'READY TO SUBMIT',
    manualStatus: 'NEEDS MANUAL CHECK',
    redFlagStatus: 'RED FLAGS FOUND',
    regionLabel: 'Destination region',
    regionAuto: 'Auto-detect',
    simulateLlmFailure: 'Simulate AI extraction failure',
    addDocument: 'Add document',
    removeDocument: 'Remove',
    providerLabel: 'Extraction',
    readinessLabel: 'Readiness score',
    noHistory: 'No audits yet',
    evidenceLabel: 'Evidence',
    actionLabel: 'Suggested action',
    currencyLabel: 'Currency',
  },
  id: {
    tagline: 'Agen Audit Dokumen Visa Pra-Pengajuan',
    subtitle:
      'Menyusun rencana cek, mengekstrak bukti dengan AI, verifikasi kurs live via frankfurter.dev, menangkap red flag kedutaan secara deterministik, dan meminta konfirmasi sebelum ekspor.',
    promptLabel: 'Instruksi bahasa alami untuk agen',
    promptPlaceholder:
      'Contoh: Audit paket visa Schengen saya, cek apakah saldo rekening cukup untuk €100/hari, dan buatkan draf email perbaikan.',
    presetsTitle: 'Paket Sampel 1-Klik (Tanpa Login)',
    uploadTitle: 'Dokumen Paket Visa (Upload PDF/Gambar/Teks atau Edit Langsung)',
    uploadHint: 'Tambah file PDF, JPG, PNG, atau TXT — tidak disimpan di server.',
    runAgent: 'Jalankan Agen VisaGate',
    running: 'Agen sedang berjalan...',
    simulateFxFailure: 'Simulasikan gagal API kurs (uji pemulihan aman)',
    planTitle: 'Rencana Eksekusi Agen & Jejak Tool',
    findingsTitle: 'Temuan Audit Lintas Dokumen',
    manualCheckTitle: 'Guardrail: Perlu Verifikasi Manual',
    manualBalancePlaceholder: 'Masukkan saldo terverifikasi (misal 380400)',
    rerunCheck: 'Jalankan Ulang Cross-Check (Instan)',
    draftsTitle: 'Draf Aksi Siap Pakai',
    confirmationTitle: 'Gerbang Konfirmasi Manusia',
    confirmationBody:
      'VisaGate tidak pernah mengirim atau mengekspor komunikasi visa final tanpa persetujuan eksplisit Anda. Tinjau draf terlebih dahulu sebelum membuka tombol salin/unduh.',
    approveAction: 'Saya Sudah Tinjau & Setujui Ekspor',
    approvedBadge: 'Disetujui Pemohon',
    copyDraft: 'Salin Draf',
    downloadReport: 'Unduh Laporan Audit (.md)',
    historyTitle: 'Riwayat Audit (Tersimpan di Browser)',
    clearHistory: 'Hapus',
    readyStatus: 'SIAP DIAJUKAN',
    manualStatus: 'PERLU CEK MANUAL',
    redFlagStatus: 'RED FLAG DITEMUKAN',
    regionLabel: 'Wilayah tujuan',
    regionAuto: 'Deteksi otomatis',
    simulateLlmFailure: 'Simulasikan gagal ekstraksi AI',
    addDocument: 'Tambah dokumen',
    removeDocument: 'Hapus',
    providerLabel: 'Ekstraksi',
    readinessLabel: 'Skor kesiapan',
    noHistory: 'Belum ada audit',
    evidenceLabel: 'Bukti',
    actionLabel: 'Tindakan yang disarankan',
    currencyLabel: 'Mata uang',
  },
  hi: {
    tagline: 'वीज़ा दस्तावेज़ प्री-सबमिशन ऑडिट एजेंट',
    subtitle:
      'हर जांच की योजना बनाता है, AI से प्रमाण निकालता है, frankfurter.dev से लाइव FX जांचता है, रेड फ्लैग पकड़ता है और एक्सपोर्ट से पहले आपकी पुष्टि लेता है।',
    promptLabel: 'एजेंट के लिए सामान्य भाषा में निर्देश',
    promptPlaceholder:
      'उदाहरण: मेरे शेंगेन वीज़ा पैकेट का ऑडिट करें, €100/दिन के लिए बैंक बैलेंस जांचें और सुधार ईमेल ड्राफ्ट करें।',
    presetsTitle: '1-क्लिक टेस्ट पैकेट (लॉगिन की आवश्यकता नहीं)',
    uploadTitle: 'दस्तावेज़ पैकेट (PDF/इमेज/टेक्स्ट अपलोड या एडिट करें)',
    uploadHint: 'PDF, JPG, PNG या TXT जोड़ें — सर्वर पर सेव नहीं होता।',
    runAgent: 'VisaGate एजेंट चलाएं',
    running: 'एजेंट चल रहा है...',
    simulateFxFailure: 'FX API विफलता सिमुलेट करें (सुरक्षित रिकवरी जांच)',
    planTitle: 'एजेंट योजना और टूल ट्रेस',
    findingsTitle: 'दस्तावेज़ क्रॉस-चेक निष्कर्ष',
    manualCheckTitle: 'गार्डरेल: मैनुअल सत्यापन आवश्यक',
    manualBalancePlaceholder: 'सत्यापित बैलेंस दर्ज करें (जैसे 380400)',
    rerunCheck: 'तुरंत क्रॉस-चेक फिर चलाएं',
    draftsTitle: 'उपयोग के लिए तैयार एक्शन ड्राफ्ट',
    confirmationTitle: 'मानव पुष्टि गेट',
    confirmationBody:
      'VisaGate आपकी स्पष्ट अनुमति के बिना कोई भी अंतिम ईमेल या रिपोर्ट एक्सपोर्ट नहीं करता। कॉपी/डाउनलोड अनलॉक करने से पहले ड्राफ्ट की समीक्षा करें।',
    approveAction: 'मैंने समीक्षा की और एक्सपोर्ट की अनुमति दी',
    approvedBadge: 'आवेदक द्वारा स्वीकृत',
    copyDraft: 'ड्राफ्ट कॉपी करें',
    downloadReport: 'ऑडिट रिपोर्ट डाउनलोड करें (.md)',
    historyTitle: 'हालिया ऑडिट (ब्राउज़र में सहेजे गए)',
    clearHistory: 'साफ़ करें',
    readyStatus: 'जमा करने के लिए तैयार',
    manualStatus: 'मैनुअल जांच आवश्यक',
    redFlagStatus: 'रेड फ्लैग मिले',
    regionLabel: 'गंतव्य क्षेत्र',
    regionAuto: 'स्वतः पहचान',
    simulateLlmFailure: 'AI एक्सट्रैक्शन विफलता सिमुलेट करें',
    addDocument: 'दस्तावेज़ जोड़ें',
    removeDocument: 'हटाएं',
    providerLabel: 'एक्सट्रैक्शन',
    readinessLabel: 'तैयारी स्कोर',
    noHistory: 'अभी कोई ऑडिट नहीं',
    evidenceLabel: 'प्रमाण',
    actionLabel: 'सुझाई गई कार्रवाई',
    currencyLabel: 'मुद्रा',
  },
}
