import React, { useState } from "react";
import { Candidate } from "../types";
import { Eye, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface CandidateCardProps {
  candidate: Candidate;
  isVotingMode?: boolean;
  onVoteClick?: (candidate: Candidate) => void;
  hasVotedThisSession?: boolean;
}

export default function CandidateCard({
  candidate,
  isVotingMode = false,
  onVoteClick,
  hasVotedThisSession = false
}: CandidateCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <>
      <div 
        className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all duration-300 hover:scale-[1.01] hover:border-indigo-100 dark:hover:border-indigo-900 hover:shadow-lg text-left"
        id={`candidate-card-${candidate.nomorUrut}`}
      >
        {/* Nomor Urut Badge */}
        <div className="absolute top-4 left-4 z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 dark:bg-slate-850 font-mono text-2xl font-bold text-white shadow-xl group-hover:bg-indigo-600 transition-colors">
          0{candidate.nomorUrut}
        </div>

        {/* Candidate Image Cover */}
        <div className="relative h-64 w-full overflow-hidden bg-slate-50 dark:bg-slate-950">
          <img
            src={candidate.photoUrl}
            alt={candidate.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
            onError={(e) => {
              // Fail-safe if image unaccessible
              e.currentTarget.src = `https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400`;
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
          
          {/* Identity text overlay */}
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <span className="inline-block rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-sm">
              {candidate.kelas}
            </span>
            <h3 className="mt-1 text-xl font-bold tracking-tight text-white line-clamp-1">
              {candidate.name}
            </h3>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex flex-1 flex-col p-5">
          <div className="flex-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Visi Utama</h4>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-350 leading-relaxed line-clamp-3">
              "{candidate.vision}"
            </p>
          </div>

          <div className="mt-5 space-y-2">
            <button
              onClick={() => setShowDetails(true)}
              className="flex w-full items-center justify-center space-x-1.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 transition hover:bg-slate-100/80 dark:hover:bg-slate-750 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              id={`btn-detail-cand-${candidate.id}`}
            >
              <Eye size={14} />
              <span>Lihat Visi & Misi Lengkap</span>
            </button>

            {isVotingMode && onVoteClick && (
              <button
                onClick={() => onVoteClick(candidate)}
                disabled={hasVotedThisSession}
                className={`flex w-full items-center justify-center space-x-1 px-4 py-3 rounded-xl text-sm font-bold shadow-md transition-all duration-200 cursor-pointer ${
                  hasVotedThisSession
                    ? "bg-slate-100 dark:bg-slate-850 text-slate-400 dark:text-slate-600 shadow-none cursor-not-allowed"
                    : "bg-indigo-600 text-white shadow-indigo-100 dark:shadow-none hover:bg-indigo-700 hover:shadow-indigo-200 active:scale-95"
                }`}
                id={`btn-vote-cand-${candidate.nomorUrut}`}
              >
                <CheckCircle2 size={16} />
                <span>Pilih Kandidat 0{candidate.nomorUrut}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Details Vision & Mission Dialog */}
      <AnimatePresence>
        {showDetails && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDetails(false)}
              className="fixed inset-0 bg-slate-900/60 dark:bg-black/70 backdrop-blur-sm"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-xl border border-slate-100 dark:border-slate-800 text-left"
              id={`modal-detail-${candidate.id}`}
            >
              {/* Header profile */}
              <div className="relative bg-slate-900 dark:bg-slate-950 p-6 text-white">
                {/* Close Button */}
                <button
                  onClick={() => setShowDetails(false)}
                  className="absolute top-4 right-4 rounded-full bg-white/10 p-1.5 text-white/80 transition hover:bg-white/20 hover:text-white cursor-pointer"
                  title="Tutup"
                >
                  <span className="block h-5 w-5 font-bold leading-4 text-center">✕</span>
                </button>

                <div className="flex items-center space-x-4">
                  <div className="h-16 w-16 overflow-hidden rounded-xl bg-slate-800 border-2 border-white/20">
                    <img 
                      src={candidate.photoUrl} 
                      alt={candidate.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                      onError={(e) => {
                        e.currentTarget.src = `https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400`;
                      }}
                    />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded bg-indigo-600 font-mono text-sm font-bold">
                        {candidate.nomorUrut}
                      </span>
                      <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Kandidat Ketua OSIS - {candidate.kelas}
                      </span>
                    </div>
                    <h2 className="mt-1 text-xl font-bold tracking-tight">{candidate.name}</h2>
                  </div>
                </div>
              </div>

              {/* Scrollable Vision details */}
              <div className="max-h-[60vh] overflow-y-auto p-6 space-y-6">
                {/* Vision */}
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Visi
                  </h3>
                  <div className="mt-2 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-50 dark:border-indigo-900/30 p-4 text-sm text-slate-700 dark:text-slate-300 italic leading-relaxed">
                    "{candidate.vision}"
                  </div>
                </div>

                {/* Mission */}
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    Misi Kerja Utama
                  </h3>
                  <ul className="mt-3 space-y-3">
                    {candidate.mission.map((m, idx) => (
                      <li key={idx} className="flex items-start space-x-3 text-sm text-slate-600 dark:text-slate-300">
                        <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 font-mono">
                          {idx + 1}
                        </div>
                        <span className="leading-relaxed">{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Modal Action footer */}
              <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 p-4 flex justify-end">
                <button
                  onClick={() => setShowDetails(false)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-sm transition hover:bg-slate-50 dark:hover:bg-slate-750 cursor-pointer"
                >
                  Dimengerti, Kembali
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
