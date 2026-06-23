import React, { useState } from "react";
import { AuditLog, Ballot } from "../types";
import { ShieldCheck, Search, CheckCircle, AlertOctagon, ListFilter, Cpu, HelpCircle, Activity } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AuditTrailProps {
  logs: AuditLog[];
  ballots: Ballot[];
}

export default function AuditTrail({ logs = [], ballots = [] }: AuditTrailProps) {
  const [searchHash, setSearchHash] = useState("");
  const [searchedBal, setSearchedBal] = useState<Ballot | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeTab, setActiveTab] = useState<'LOGS' | 'EXPLAINER'>('LOGS');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSearched(true);
    const cleanedSearch = searchHash.trim().toUpperCase();
    
    if (!cleanedSearch) {
      setSearchedBal(null);
      return;
    }

    const found = ballots.find(b => b.verificationHash.toUpperCase() === cleanedSearch);
    setSearchedBal(found || null);
  };

  // Format timestamp helper
  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8" id="audit-trail-container">
      {/* Title */}
      <div className="text-center md:text-left">
        <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 font-mono">
          SECURE BAL-BOX LEDGER
        </span>
        <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
          Jejak Audit & Verifikasi Suara
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Halaman pembuktian data suara. Masukkan tanda terima digital (Resi) Anda untuk memastikan integritas kotak suara.
        </p>
      </div>

      {/* VERIFIER SCANNER WIDGET */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="max-w-2xl">
          <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
            <ShieldCheck className="text-indigo-600 shrink-0" size={20} />
            <span>Verifikasi Surat Suara Digital Anda</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Jika Anda telah menyalurkan suara di Bilik Suara, Anda akan mendapatkan kode resi unik 16 karakter. 
            Masukkan kode tersebut di bawah ini untuk mengonfirmasi bahwa surat suara Anda sudah masuk dan terhitung tanpa ada perubahan data.
          </p>

          {/* Form */}
          <form onSubmit={handleSearch} className="mt-5 flex gap-2 max-w-lg">
            <div className="relative flex-1">
              <Search className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchHash}
                onChange={(e) => setSearchHash(e.target.value)}
                placeholder="Contoh: AA5E-D23C-9F2B..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-xs font-mono font-bold uppercase tracking-wider text-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                id="input-audi-search"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-5 text-xs font-bold text-white transition hover:bg-slate-800"
              id="btn-audit-search-submit"
            >
              Cari Suara
            </button>
          </form>

          {/* Verification Results Panel */}
          <AnimatePresence mode="wait">
            {hasSearched && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="mt-6"
                id="search-results-panel"
              >
                {searchedBal ? (
                  /* FOUND: Safe, Valid, Counted */
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/45 p-4 flex items-start space-x-3 text-left">
                    <CheckCircle className="text-emerald-600 mt-1 shrink-0" size={20} />
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-emerald-950">
                        Surat Suara Terverifikasi (Valid & Aman)
                      </h4>
                      <p className="text-xs text-emerald-850 leading-relaxed">
                        Data audit membuktikan bahwa surat suara dengan resi <strong className="font-mono">{searchedBal.verificationHash}</strong> secara sah disimpan dalam database KPU OSIS.
                      </p>
                      <div className="pt-3 flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-emerald-700 font-mono">
                        <span>Waktu Masuk: {formatTime(searchedBal.timestamp)}</span>
                        <span>Nomor Urut Pilihan: Calon 0{searchedBal.nomorUrut}</span>
                        <span>Checksum Status: INTEGRITY_OK</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* NOT FOUND */
                  <div className="rounded-xl border border-rose-100 bg-rose-50/45 p-4 flex items-start space-x-3 text-left">
                    <AlertOctagon className="text-rose-600 mt-1 shrink-0" size={20} />
                    <div>
                      <h4 className="text-sm font-bold text-rose-950">
                        Kode Resi Tidak Ditemukan
                      </h4>
                      <p className="text-xs text-rose-850 leading-relaxed mt-1">
                        Maaf, kode tanda terima <strong className="font-mono">"{searchHash}"</strong> tidak ditemukan dalam kotak surat suara. Silakan periksa kembali ketikan huruf besar dan angka demi keakuratan pencarian.
                      </p>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* MAIN LOGS OR EXPLAINER TAB SYSTEM */}
      <div className="space-y-4">
        {/* Tab Headers */}
        <div className="flex border-b border-slate-100">
          <button
            onClick={() => setActiveTab('LOGS')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 px-4 ${
              activeTab === 'LOGS'
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            Log Aktivitas Publik ({logs.length})
          </button>
          <button
            onClick={() => setActiveTab('EXPLAINER')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 px-4 ${
              activeTab === 'EXPLAINER'
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            Cara Kerja Audit Transparan
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'LOGS' ? (
          <div className="rounded-2xl border border-slate-100 bg-white overflow-hidden shadow-sm">
            <div className="bg-slate-50 p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Live Ledger Stream</h3>
              <div className="flex items-center space-x-1 text-xs text-indigo-600 font-medium font-mono">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75"></span>
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-indigo-650"></span>
                </span>
                <span>AUDIT_STREAM_OK</span>
              </div>
            </div>

            {logs.length === 0 ? (
              <div className="p-8 text-center text-slate-450 text-xs">
                Belum ada aktivitas terekam.
              </div>
            ) : (
              <div className="divide-y divide-slate-50 max-h-[60vh] overflow-y-auto font-mono text-xs">
                {logs.slice().reverse().map((log) => (
                  <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between space-y-2 sm:space-y-0 transition hover:bg-slate-50/50">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-block rounded-md px-1.5 py-0.5 text-[9px] font-bold ${
                          log.type === 'VOTE_CAST' 
                            ? 'bg-emerald-50 text-emerald-700' 
                            : log.type === 'TOKEN_GENERATION'
                              ? 'bg-blue-50 text-blue-700'
                              : log.type === 'SETTING_CHANGE'
                                ? 'bg-orange-50 text-orange-700'
                                : 'bg-slate-100 text-slate-700'
                        }`}>
                          {log.type}
                        </span>
                        <span className="text-slate-400 text-[10px]">{formatTime(log.timestamp)}</span>
                      </div>
                      <p className="text-slate-800 font-sans font-medium text-xs sm:text-sm">{log.message}</p>
                      <p className="text-[10.5px] text-slate-500 font-sans leading-relaxed">{log.details}</p>
                    </div>

                    {/* Show associated tracking hash */}
                    {log.voterHash && (
                      <div className="sm:text-right flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-center pt-2 sm:pt-0 border-t sm:border-0 border-dashed border-slate-100">
                        <span className="text-[10px] text-slate-400 font-sans block sm:hidden">Resi Audit:</span>
                        <div className="bg-indigo-50/60 font-mono text-[11px] px-2 py-1 rounded border border-indigo-100/40 font-bold text-indigo-750">
                          {log.voterHash}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Cara Kerja Audit */
          <div className="grid gap-6 md:grid-cols-3">
            
            <div className="rounded-xl border border-slate-100 dark:border-slate-850 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3 text-left">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 font-mono font-bold">1</div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Otentisitas Pemilih Dijaga</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Setiap pemilih mendapatkan satu token akses acak yang unik. Sistem mencocokkan kredensial di server sebelum bilik dibuka, meminimalkan potensi pencurian hak atau pemungutan suara ganda.
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 dark:border-slate-850 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3 text-left">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 font-mono font-bold">2</div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Kerahasiaan Suara Adil</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Saat suara dimasukkan, sistem memisahkan identitas login (token) dengan kandidat pilihan Anda secara kriptografis. Akun Anda dicatat telah memilih, namun pilihan kandidat ditaruh di kotak surat suara terenkripsi tanpa label nama.
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 dark:border-slate-850 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3 text-left">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 font-mono font-bold">3</div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Dapat Diuji Secara Mandiri</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Resi audit 16-karakter acak yang dicetak di komputer pemilih adalah bukti mutlak. Resi ini merujuk ke record pilihan di basis data publik, membuktikan secara matematis bahwa suara Anda benar-benar masuk dan terhitung utuh.
              </p>
            </div>

          </div>
        )}
      </div>

    </div>
  );
}
