import React, { useState } from 'react';
import { Award, CheckCircle2, Download, Printer, Search, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { CertificateRecord } from '../types/campus';

export async function downloadCertificatePdf(cert: CertificateRecord) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Deep Navy background
  doc.setFillColor(5, 11, 24);
  doc.rect(0, 0, w, h, 'F');

  // Outer Cyber Borders
  doc.setDrawColor(22, 119, 255);
  doc.setLineWidth(4);
  doc.rect(24, 24, w - 48, h - 48);

  doc.setDrawColor(0, 229, 255);
  doc.setLineWidth(1.5);
  doc.rect(36, 36, w - 72, h - 72);

  // Header
  doc.setTextColor(0, 229, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('CAMPUS AYTI ACADEMY', w / 2, 86, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(34);
  doc.text('RASMIY SERTIFIKAT', w / 2, 140, { align: 'center' });

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.text('Ushbu sertifikat quyidagi tinglovchiga muvaffaqiyatli bitirganligi uchun berildi:', w / 2, 185, {
    align: 'center',
  });

  // Student Name
  doc.setTextColor(0, 229, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  doc.text(cert.studentName, w / 2, 242, { align: 'center' });

  // Course Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(15);
  doc.text(`Yo'nalish: ${cert.courseTitle}`, w / 2, 290, { align: 'center' });

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(12);
  doc.text(
    "IT Center Oltinko'l, Oltinko'l tumani, Andijon viloyati, O'zbekiston",
    w / 2,
    330,
    { align: 'center' },
  );

  // Footer Metadata
  doc.setDrawColor(22, 119, 255);
  doc.line(80, 420, w - 80, 420);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Sertifikat ID: ${cert.certificateCode}`, 85, 452);
  doc.text(`Berilgan sana: ${cert.issuedAt}`, w / 2, 452, { align: 'center' });
  doc.text(`Tasdiqladi: ${cert.approvedBy}`, w - 85, 452, { align: 'right' });

  doc.save(`${cert.certificateCode}.pdf`);
}

export const CertificateCard: React.FC<{ certificate: CertificateRecord }> = ({ certificate }) => {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#00E5FF]/40 bg-gradient-to-br from-[#050B18] via-[#071329] to-[#0B224B] p-6 text-white cyber-glow-border">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#00E5FF]">
            <Award className="h-4 w-4" />
            CAMPUS AYTI ACADEMY · Rasmiy Sertifikat
          </div>
          <h3 className="font-display text-xl font-bold">{certificate.studentName}</h3>
          <p className="text-sm text-slate-300">
            Kurs: <strong className="text-white">{certificate.courseTitle}</strong>
          </p>
        </div>

        <span
          className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${
            certificate.status === 'Faol'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'bg-red-500/20 text-red-300 border border-red-500/40'
          }`}
        >
          {certificate.status}
        </span>
      </div>

      <div className="mt-5 grid gap-3 border-t border-[#1677FF]/30 pt-4 text-xs sm:grid-cols-3">
        <div>
          <p className="text-slate-400">Sertifikat ID</p>
          <p className="mt-0.5 font-mono font-bold text-[#00E5FF]">{certificate.certificateCode}</p>
        </div>
        <div>
          <p className="text-slate-400">Berilgan sana</p>
          <p className="mt-0.5 font-mono text-white">{certificate.issuedAt}</p>
        </div>
        <div>
          <p className="text-slate-400">Tasdiqlagan masʼul</p>
          <p className="mt-0.5 text-white">{certificate.approvedBy}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            void downloadCertificatePdf(certificate);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1677FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          PDF yuklab olish
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg border border-[#1677FF]/40 px-4 py-2 text-xs font-semibold text-white hover:border-[#00E5FF]"
        >
          <Printer className="h-3.5 w-3.5" />
          Chop etish
        </button>
      </div>
    </div>
  );
};

export const CertificateVerifier: React.FC = () => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CertificateRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await apiRequest<{ certificate: CertificateRecord }>(
        `/api/certificates/verify/${encodeURIComponent(code.trim())}`,
      );
      setResult(res.certificate);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sertifikat topilmadi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-[#00E5FF]/35 bg-white dark:bg-[#071329]/95 p-6 cyber-glow-border">
      <div className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-white">
        <ShieldCheck className="h-5 w-5 text-[#1677FF] dark:text-[#00E5FF]" />
        Sertifikat haqiqiyligini tekshirish
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Sertifikat ID raqamini kiriting (masalan: CAMPUS-2026-XXXXXX)
      </p>

      <form onSubmit={handleVerify} className="mt-4 flex flex-wrap gap-2">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="CAMPUS-2026-..."
          className="min-w-0 w-full sm:w-auto sm:flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-slate-50 dark:bg-[#050B18] px-3.5 py-2 font-mono text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1677FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors disabled:opacity-50"
        >
          <Search className="h-4 w-4" />
          {loading ? 'Tekshirilmoqda...' : 'Tekshirish'}
        </button>
      </form>

      {error && (
        <p className="mt-3 rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Sertifikat CAMPUS AYTI ACADEMY maʼlumotlar bazasida tasdiqlandi!
          </div>
          <CertificateCard certificate={result} />
        </div>
      )}
    </div>
  );
};
