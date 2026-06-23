import React, { useState, useEffect } from "react";
import { Candidate, ElectionSettings } from "../types";
import { KeyRound, UserCheck, Lock, CheckCircle, ShieldCheck, Copy, Check, Ticket, AlertCircle, RefreshCw, Vote } from "lucide-react";
import CandidateCard from "./CandidateCard";
import { motion, AnimatePresence } from "motion/react";

interface VotingRoomProps {
  candidates: Candidate[];
  settings: ElectionSettings;
  onVoteCast: (token: string, nisn: string, candidateId: string) => Promise<{ success: boolean; verificationHash: string; error?: string }>;
  onRefreshState: () => void;
  totalVotesCast?: number;
  totalRegisteredVoters?: number;
  votedCount?: number;
}

export default function VotingRoom({
  candidates,
  settings,
  onVoteCast,
  onRefreshState,
  totalVotesCast = 0,
  totalRegisteredVoters = 0,
  votedCount = 0
}: VotingRoomProps) {
  // Authentication states
  const [voterToken, setVoterToken] = useState("");
  const [voterNisn, setVoterNisn] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [eligibilityError, setEligibilityError] = useState<string | null>(null);
  const [verifiedVoter, setVerifiedVoter] = useState<{ nama: string; nisn: string } | null>(null);

  // Voting states
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [isCasting, setIsCasting] = useState(false);
  const [votingSuccess, setVotingSuccess] = useState<{ hash: string; timestamp: string } | null>(null);

  // General States
  const [copiedHash, setCopiedHash] = useState(false);
  const [successCountdown, setSuccessCountdown] = useState<number>(30);

  // Auto-reset success screen after 30 seconds
  useEffect(() => {
    if (!votingSuccess) return;
    setSuccessCountdown(30);
    const timer = setInterval(() => {
      setSuccessCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          resetRoom();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [votingSuccess]);

  // Reset input state to verify next voter
  const resetRoom = () => {
    setVoterToken("");
    setVoterNisn("");
    setVerifiedVoter(null);
    setSelectedCandidate(null);
    setVotingSuccess(null);
    setEligibilityError(null);
    onRefreshState(); // reload results and logs
  };

  // Verify voter token and details
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voterToken.trim()) return;

    setIsVerifying(true);
    setEligibilityError(null);

    try {
      const response = await fetch("/api/vote/verify-voter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: voterToken.trim(),
          nisn: voterNisn.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setEligibilityError(data.error || "Gagal verifikasi data.");
      } else if (data.eligible) {
        setVerifiedVoter(data.voter);
      }
    } catch (err) {
      setEligibilityError("Terjadi kesalahan jaringan saat verifikasi.");
    } finally {
      setIsVerifying(false);
    }
  };

  // Handle final submission
  const handleFinalVote = async () => {
    if (!selectedCandidate || !voterToken) return;

    setIsCasting(true);
    try {
      const result = await onVoteCast(voterToken, voterNisn, selectedCandidate.id);
      if (result.success && result.verificationHash) {
        setVotingSuccess({
          hash: result.verificationHash,
          timestamp: new Date().toISOString()
        });
        setSelectedCandidate(null);
      } else {
        alert(result.error || "Gagal menyimpan suara.");
      }
    } catch (err) {
      alert("Terjadi masalah teknis dalam pengiriman surat suara.");
    } finally {
      setIsCasting(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* 1. CLOSED OR PAUSED ELECTION NOTE */}
      {!settings.isVotingActive && !votingSuccess && (
        <div className="space-y-6">
          <div className="mx-auto max-w-lg overflow-hidden rounded-2xl border border-rose-100 dark:border-rose-950/30 bg-rose-50/50 dark:bg-rose-950/10 p-6 text-center" id="voting-closed-alert">
            <AlertCircle className="mx-auto h-12 w-12 text-rose-500 animate-bounce" />
            <h2 className="mt-4 text-xl font-bold text-rose-950 dark:text-rose-200">Pemungutan Suara Ditutup</h2>
            <p className="mt-2 text-sm text-rose-700 dark:text-rose-400 leading-relaxed">
              Masa pemungutan suara saat ini sedang dinonaktifkan oleh Komisi Pemilihan Umum Sekolah (KPUS). 
              Pantau halaman <strong>Quick Count</strong> untuk melihat akumulasi hasil perhitungan jika sudah dirilis publik.
            </p>
            <button
              onClick={onRefreshState}
              className="mt-6 inline-flex items-center space-x-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 cursor-pointer"
            >
              <RefreshCw size={14} />
              <span>Periksa Status Terkini</span>
            </button>
          </div>
          {settings.isResultsPublic && (
            <UserQuickCount
              candidates={candidates}
              votedCount={votedCount}
              totalRegisteredVoters={totalRegisteredVoters}
            />
          )}
        </div>
      )}

      {settings.isVotingActive && (
        <div className="space-y-8">
          {/* STAGE CONTROLLER */}
          <AnimatePresence mode="wait">
            
            {/* STAGE A: SUCCESS CAST SCREEN */}
            {votingSuccess ? (
              <motion.div
                key="success-stage"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="mx-auto max-w-xl overflow-hidden rounded-3xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-xl transition-colors duration-250"
                id="stage-success"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle size={36} className="animate-scale" />
                </div>
                
                <h2 className="mt-5 text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Suara Berhasil Terkirim!
                </h2>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  Terima kasih, <strong>{verifiedVoter?.nama}</strong>. Aspirasi Anda berkontribusi langsung pada masa depan kepengurusan OSIS periode ini.
                </p>

                {/* Audit Receipt */}
                <div className="mt-8 rounded-2xl bg-indigo-50/30 dark:bg-indigo-950/10 border border-indigo-100/60 dark:border-indigo-900/30 p-5 text-left">
                  <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                    <ShieldCheck size={16} />
                    <span>Tanda Terima Audit Digital (Resi)</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Setiap suara dicatat secara kriptografis tanpa mengekspos pilihan pribadi Anda demi menjamin asas <strong>Langsung, Umum, Bebas, Rahasia, Jujur dan Adil (Luber Jurdil)</strong>. Gunakan kode unik ini untuk melacak dan memverifikasi keberadaan suara Anda di daftar log audit publik:
                  </p>

                  <div className="mt-4 flex items-center justify-between rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-3 shadow-inner">
                    <code className="select-all font-mono text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 tracking-wider">
                      {votingSuccess.hash}
                    </code>
                    <button
                      onClick={() => copyToClipboard(votingSuccess.hash)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-100 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-750 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                      title="Salin Resi"
                      id="btn-copy-receipt"
                    >
                      {copiedHash ? <Check size={16} className="text-emerald-600 dark:text-emerald-400" /> : <Copy size={16} />}
                    </button>
                  </div>
                  <div className="mt-2 flex justify-between text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                    <span>Waktu: {new Date(votingSuccess.timestamp).toLocaleString("id-ID")}</span>
                    <span>Status: SAH & AMAN</span>
                  </div>
                </div>

                {/* Show Quick Count here also if public results enabled */}
                {settings.isResultsPublic && (
                  <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-5 text-left">
                    <UserQuickCount 
                      candidates={candidates}
                      votedCount={votedCount}
                      totalRegisteredVoters={totalRegisteredVoters}
                    />
                  </div>
                )}

                <div className="mt-8 space-y-3">
                  <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-150/50 dark:border-indigo-900/40 shadow-sm">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75"></span>
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500"></span>
                    </span>
                    Bilik suara akan direset otomatis dalam {successCountdown} detik
                  </div>

                  <button
                    onClick={resetRoom}
                    className="w-full rounded-2xl bg-slate-900 dark:bg-white px-6 py-3 text-sm font-bold text-white dark:text-slate-900 shadow-md hover:bg-slate-800 dark:hover:bg-slate-100 transition active:scale-[0.98] flex items-center justify-center space-x-3 cursor-pointer"
                    id="btn-return-voter"
                  >
                    <span>Selesai & Keluar Bilik Suara ({successCountdown}s)</span>
                  </button>
                  <p className="mt-2.5 text-[10.5px] text-slate-500 dark:text-slate-400 leading-normal">
                    Silakan klik tombol di atas untuk keluar secara aman guna memberikan kesempatan bagi pemilih selanjutnya.
                  </p>
                </div>
              </motion.div>
            ) : !verifiedVoter ? (
              
              /* STAGE B: VOTER LOGIN / TOKEN VERIFICATION */
              <motion.div
                key="login-stage"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="mx-auto max-w-md overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl transition-colors duration-250 text-left"
                id="stage-login"
              >
                {/* Visual Header */}
                <div className="bg-indigo-600 p-6 text-center text-white">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md overflow-hidden p-0.5">
                    {settings.logoUrl ? (
                      <img src={settings.logoUrl} alt="Logo" className="h-full w-full object-contain" referrerPolicy="no-referrer" />
                    ) : (
                      <KeyRound size={22} className="text-white" />
                    )}
                  </div>
                  <h3 className="mt-3 text-lg font-bold tracking-tight">Akses Bilik Suara Digital</h3>
                  <p className="text-xs text-white/80 mt-1">
                    Masukkan token pemilu resmi dan NISN Anda yang diberikan oleh panitia.
                  </p>
                </div>

                {/* Form Body */}
                <form onSubmit={handleVerify} className="p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Token Akses Pemilih
                    </label>
                    <div className="relative mt-1">
                      <Ticket className="absolute top-3 left-3 h-5 w-5 text-slate-400 dark:text-slate-500" />
                      <input
                        type="text"
                        value={voterToken}
                        onChange={(e) => setVoterToken(e.target.value)}
                        placeholder="Contoh: OSIS01 atau Token Unik"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 py-2.5 pl-10 pr-4 text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        required
                        disabled={isVerifying}
                        id="input-voter-token"
                      />
                    </div>
                  </div>

                  {settings.requireNisn && (
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Nomor Induk Siswa Nasional (NISN)
                      </label>
                      <div className="relative mt-1">
                        <UserCheck className="absolute top-3 left-3 h-5 w-5 text-slate-400 dark:text-slate-500" />
                        <input
                          type="text"
                          value={voterNisn}
                          onChange={(e) => setVoterNisn(e.target.value)}
                          placeholder="Masukkan 10 digit NISN Anda"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 py-2.5 pl-10 pr-4 text-sm text-slate-800 dark:text-slate-100 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          required
                          disabled={isVerifying}
                          id="input-voter-nisn"
                        />
                      </div>
                    </div>
                  )}

                  {eligibilityError && (
                    <div className="rounded-xl bg-rose-50 dark:bg-rose-950/10 border border-rose-100 dark:border-rose-950/30 p-3.5 text-xs text-rose-750 dark:text-rose-400 flex items-start space-x-2">
                      <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
                      <div>
                        <span className="font-bold">Gagal Masuk: </span>
                        {eligibilityError}
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isVerifying}
                    className="w-full flex items-center justify-center space-x-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-md hover:bg-indigo-700 transition active:scale-[0.98] disabled:bg-indigo-400 dark:disabled:bg-indigo-800 disabled:cursor-not-allowed cursor-pointer"
                    id="btn-verify-token"
                  >
                    {isVerifying ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Sedang Memverifikasi...</span>
                      </>
                    ) : (
                      <>
                        <Lock size={16} />
                        <span>Verifikasi & Masuk Bilik</span>
                      </>
                    )}
                  </button>

                  <div className="pt-2 text-center text-[10px] text-slate-400 dark:text-slate-500 leading-relaxed">
                    Sistem E-Voting menjamin hak kerahasiaan pilihan murid. <br />
                    Panitia tidak dapat melacak pilihan kandidat dari data nama token Anda.
                  </div>
                </form>
              </motion.div>
            ) : (
              
              /* STAGE C: CAST BALLOT / DETAILED CANDIDATES CARDS GRID */
              <motion.div
                key="voting-grid-stage"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6 text-left"
                id="stage-voting"
              >
                {/* Welcoming Voter Info Header */}
                <div className="flex flex-col items-start justify-between rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 shadow-sm sm:flex-row sm:items-center">
                  <div>
                    <span className="inline-block rounded-full bg-indigo-50 dark:bg-indigo-950/30 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-400 font-mono">
                      PEMILIH TERVERIFIKASI
                    </span>
                    <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                      Selamat Datang, {verifiedVoter.nama}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {settings.requireNisn ? `NISN: ${verifiedVoter.nisn}` : "Gunakan hak pilih Anda dengan bijaksana."}
                    </p>
                  </div>
                  <button
                    onClick={resetRoom}
                    className="mt-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-450 transition hover:bg-rose-50 dark:hover:bg-rose-950/20 sm:mt-0 cursor-pointer"
                    id="btn-cancel-voter"
                  >
                    Batal / Keluar Sesi
                  </button>
                </div>

                {/* Subtitle / instruction */}
                <div className="text-center py-4">
                  <h3 className="text-xl font-bold text-slate-800 dark:text-white">Daftar Surat Suara Calon Ketua OSIS</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-450 mt-1">
                    Silakan telaah visi misi masing-masing kandidat sebelum menekan tombol "Pilih"
                  </p>
                </div>

                {/* Candidates Grid */}
                {candidates.length === 0 ? (
                  <div className="text-center py-10 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                    <p className="text-slate-400 dark:text-slate-500 text-sm">Tidak ada daftar kandidat calon ketua.</p>
                  </div>
                ) : (
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {candidates.map((cand) => (
                      <div key={cand.id}>
                        <CandidateCard
                          candidate={cand}
                          isVotingMode={true}
                          onVoteClick={(c) => setSelectedCandidate(c)}
                          hasVotedThisSession={isCasting}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* 2. BALLOT CONFIRMATION DIALOG MODAL */}
      <AnimatePresence>
        {selectedCandidate && verifiedVoter && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedCandidate(null)}
              className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm"
            />

            {/* Dialog Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-slate-100 dark:border-slate-800"
              id="modal-voting-confirm"
            >
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/25 text-indigo-600 dark:text-indigo-400">
                  <Vote size={28} className="animate-bounce" />
                </div>
                
                <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                  Konfirmasi Surat Suara Anda
                </h3>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-450">
                  Apakah Anda yakin ingin menaruh hak pilihan suara Anda kepada:
                </p>

                {/* Selected candidate box design */}
                <div className="mt-4 rounded-xl border border-indigo-100 dark:border-indigo-900/30 bg-indigo-50/40 dark:bg-indigo-950/20 p-4">
                  <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">NOMOR URUT</div>
                  <div className="mt-1 font-mono text-3xl font-black text-indigo-700 dark:text-indigo-300 font-display">0{selectedCandidate.nomorUrut}</div>
                  <div className="mt-2 text-base font-bold text-slate-850 dark:text-slate-100">{selectedCandidate.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Kelas: {selectedCandidate.kelas}</div>
                </div>

                <div className="mt-4 rounded-lg bg-orange-50 dark:bg-orange-950/10 border border-orange-100 dark:border-orange-900/30 p-3 text-left text-[11px] text-orange-850 dark:text-orange-400 leading-relaxed">
                  <strong>Pemberitahuan:</strong> Langkah pilihan ini tidak dapat diubah kembali, dibatalkan, atau direkayasa ulang setelah tombol konfirmasi ditekan.
                </div>

                {/* Actions */}
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setSelectedCandidate(null)}
                    disabled={isCasting}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-350 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 transition cursor-pointer"
                  >
                    Kembali / Batal
                  </button>
                  <button
                    onClick={handleFinalVote}
                    disabled={isCasting}
                    className="flex items-center justify-center rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-md hover:bg-indigo-700 transition disabled:bg-indigo-400 dark:disabled:bg-indigo-850 cursor-pointer"
                    id="btn-confirm-cast-vote"
                  >
                    {isCasting ? "Mengirim..." : "Ya, Sahkan Suara"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Show live results at the bottom of the login container for students if release setting is on */}
      {settings.isResultsPublic && !verifiedVoter && !votingSuccess && (
        <UserQuickCount 
          candidates={candidates}
          votedCount={votedCount}
          totalRegisteredVoters={totalRegisteredVoters}
        />
      )}
    </div>
  );
}

interface UserQuickCountProps {
  candidates: Candidate[];
  votedCount?: number;
  totalRegisteredVoters?: number;
}

function UserQuickCount({ candidates, votedCount = 0, totalRegisteredVoters = 0 }: UserQuickCountProps) {
  const totalSahSuara = candidates.reduce((sum, c) => sum + (c.votesCount > 0 ? c.votesCount : 0), 0);
  const participationRate = totalRegisteredVoters > 0 ? (votedCount / totalRegisteredVoters) * 100 : 0;

  return (
    <div className="mt-8 mx-auto max-w-md overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-md transition-colors duration-250 text-left" id="user-quick-count-card">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center space-x-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Hasil Perolehan Suara Sementara</span>
        </h3>
        <span className="rounded bg-indigo-50 dark:bg-indigo-950/30 px-2 py-0.5 text-[9px] font-bold text-indigo-700 dark:text-indigo-400 font-mono">
          QUICK COUNT
        </span>
      </div>

      <div className="mt-4 space-y-4">
        {candidates.map((cand) => {
          const votes = cand.votesCount > 0 ? cand.votesCount : 0;
          const share = totalSahSuara > 0 ? (votes / totalSahSuara) * 100 : 0;
          return (
            <div key={cand.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2 font-medium text-slate-750 dark:text-slate-300">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold font-mono text-slate-600 dark:text-slate-400">
                    0{cand.nomorUrut}
                  </span>
                  <span>{cand.name}</span>
                </div>
                <div className="font-mono font-bold text-slate-900 dark:text-white">
                  {votes} Suara ({share.toFixed(1)}%)
                </div>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-1000 bg-gradient-to-r ${
                    cand.nomorUrut === 1 
                      ? "from-indigo-500 to-indigo-600" 
                      : cand.nomorUrut === 2 
                        ? "from-emerald-500 to-emerald-600" 
                        : "from-orange-500 to-orange-600"
                  }`}
                  style={{ width: `${share}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 border-t border-slate-100 dark:border-slate-800 pt-3 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 font-mono">
        <span>Partisipasi Pemilih: {votedCount}/{totalRegisteredVoters} ({participationRate.toFixed(1)}%)</span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
          Diperbarui otomatis
        </span>
      </div>
    </div>
  );
}
