import React, { useState, useEffect } from "react";
import { Candidate, ElectionSettings } from "../types";
import { Award, BarChart3, Users, Clock, Vote, EyeOff, ShieldCheck, CheckCircle2, Presentation, TrendingUp, Lock, KeyRound, AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, LabelList } from "recharts";

interface DashboardProps {
  candidates: Candidate[];
  settings: ElectionSettings;
  totalVotesCast: number;
  totalRegisteredVoters: number;
  votedCount: number;
  isAdmin?: boolean;
  adminRole?: "admin" | "supervisor" | null;
  adminUser?: any;
  onAdminLogin?: (pass: string, username?: string) => Promise<boolean>;
  onSwitchView?: (view: "voter" | "dashboard" | "audit" | "admin") => void;
  onLogoutAdmin?: () => void;
}

// Custom Tooltip component for Recharts
const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="rounded-xl border border-slate-150 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-lg text-left text-xs transition-colors duration-200">
        <p className="font-extrabold text-slate-800 dark:text-white text-sm">{data.fullName}</p>
        <p className="text-slate-400 dark:text-slate-500 font-mono mt-0.5">Kandidat No. 0{data.nomorUrut} ({data.kelas})</p>
        <div className="mt-2.5 flex items-center justify-between gap-6 border-t border-slate-100 dark:border-slate-800 pt-2 font-medium">
          <span className="text-slate-500 dark:text-slate-400">Persentase:</span>
          <span className="font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">{data.persentase}%</span>
        </div>
        <div className="flex items-center justify-between gap-6 font-medium">
          <span className="text-slate-500 dark:text-slate-400">Suara Terkumpul:</span>
          <span className="font-mono font-bold text-slate-705 dark:text-slate-300">{data.votes} Suara</span>
        </div>
      </div>
    );
  }
  return null;
};


export default function Dashboard({
  candidates,
  settings,
  totalVotesCast,
  totalRegisteredVoters,
  votedCount,
  isAdmin = false,
  adminRole,
  adminUser,
  onAdminLogin,
  onSwitchView,
  onLogoutAdmin
}: DashboardProps) {
  const turnout = totalRegisteredVoters > 0 ? (votedCount / totalRegisteredVoters) * 100 : 0;
  
  // Real-time results are always visible for authorized Admins, even if general public results settings are off
  const showResults = isAdmin || settings.isResultsPublic;
  
  const [activeTab, setActiveTab ] = useState<"recharts" | "classic">("recharts");

  // Admin Login States inside Dashboard
  const [loginUser, setLoginUser] = useState("admin");
  const [loginPass, setLoginPass] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Recharts styling state with MutationObserver
  const [isDarkLocal, setIsDarkLocal] = useState(false);
  useEffect(() => {
    setIsDarkLocal(document.documentElement.classList.contains("dark"));
    const observer = new MutationObserver(() => {
      setIsDarkLocal(document.documentElement.classList.contains("dark"));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const gridColor = isDarkLocal ? "#334155" : "#e2e8f0";
  const tickLabelColor = isDarkLocal ? "#cbd5e1" : "#64748b";
  const labelOutsideColor = isDarkLocal ? "#cbd5e1" : "#475569";

  const handleSubmitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginPass.trim()) {
      setLoginError("Kata sandi tidak boleh kosong.");
      return;
    }
    setIsLoggingIn(true);
    setLoginError("");

    if (onAdminLogin) {
      const success = await onAdminLogin(loginPass, loginUser);
      if (success) {
        setLoginPass("");
        setLoginError("");
      } else {
        setLoginError("Username atau sandi akses salah! Silakan coba lagi.");
      }
    } else {
      setLoginError("Fitur autentikasi tidak tersedia.");
    }
    setIsLoggingIn(false);
  };

  // Prevent access to standard users if the rule dictates only admin can see Quick Count
  if (!isAdmin && !settings.isResultsPublic) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12" id="dashboard-locked-container">
        {/* Badges / Header indicators */}
        <div className="text-center mb-8 space-y-2">
          <span className="inline-block rounded-full bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 px-3 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-400 font-mono tracking-tight animate-pulse">
            ⚠️ SYSTEM RESTRICTION: PANITIA & PENGAWAS ONLY
          </span>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">KPU OSIS Quick Count Live</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
            {settings.title || "Pemilihan Ketua OSIS"} • {settings.schoolName || "SMA Negeri 1 Indonesia"}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-12 items-stretch text-left">
          {/* Left panel: Info about locked status */}
          <div className="md:col-span-7 rounded-3xl border border-slate-150 dark:border-slate-800 bg-slate-50/55 dark:bg-slate-900/40 p-6 md:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/35 text-indigo-600 dark:text-indigo-400 shadow-sm">
                <Lock size={22} />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-extrabold text-slate-800 dark:text-slate-205 tracking-tight">Perolehan Suara Ditangguhkan untuk Publik</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-normal">
                  Sistem perolehan suara real-time (Quick Count) dinonaktifkan untuk publik demi menjaga kerahasiaan suara sementara, serta menghindari efek penggiringan opini atau herding behavior selama proses pemungutan suara digital berlangsung di sekolah.
                </p>
              </div>
            </div>

            {/* Quick school state summary */}
            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800 pt-5">
              <div className="space-y-0.5">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold">Partisipasi Saat Ini</span>
                <p className="text-lg font-mono font-bold text-slate-700 dark:text-slate-300">{turnout.toFixed(1)}%</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold">Status Pemilihan</span>
                <p className={`text-xs font-bold ${settings.isVotingActive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-450"}`}>
                  {settings.isVotingActive ? "📌 ACTIVE / BERLANGSUNG" : "🛑 CLOSED / SELESAI"}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 text-[11px] text-slate-450 dark:text-slate-400 leading-relaxed flex items-start space-x-2.5">
              <ShieldCheck size={18} className="shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
              <span>
                Seluruh kertas suara tersimpan secara aman dalam enkripsi bank data lokal. Hasil final resmi akan disajikan secara serentak sesudah penutupan resmi oleh panitia KPU OSIS.
              </span>
            </div>
          </div>

          {/* Right panel: Admin Quick Login Portal inside Dashboard */}
          <div className="md:col-span-5 rounded-3xl border border-slate-150 dark:border-slate-840 bg-white dark:bg-slate-900 p-6 md:p-8 shadow-md flex flex-col justify-between">
            <form onSubmit={handleSubmitLogin} className="space-y-6">
              <div className="space-y-1.5 text-left">
                <h4 className="text-base font-black text-slate-800 dark:text-slate-100 tracking-tight flex items-center space-x-1.5">
                  <KeyRound size={18} className="text-indigo-600 dark:text-indigo-400" />
                  <span>Portal Masuk KPU OSIS</span>
                </h4>
                <p className="text-xs text-slate-400 dark:text-slate-550 leading-relaxed">
                  Autentikasi sesi Anda untuk langsung melihat grafik dan log hitung cepat real-time secara dinamis.
                </p>
              </div>

              {loginError && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/10 border border-rose-100 dark:border-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-400 font-medium flex items-start space-x-2 animate-shake" id="dashboard-login-error">
                  <AlertCircle size={16} className="shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="space-y-2 text-left">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">Nama Pengguna (Username)</label>
                <input
                  type="text"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="Contoh: admin, pengawas..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs font-mono text-slate-800 dark:text-white shadow-inner focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition animate-none"
                  disabled={isLoggingIn}
                  required
                  id="dashboard-admin-username-input"
                />
              </div>

              <div className="space-y-2 text-left">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">Sandi Akses (Admin / Pengawas)</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    placeholder="Bawaan admin: adminosis | Pengawas: pengawas"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs font-mono tracking-wide text-slate-850 dark:text-white shadow-inner focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition animate-none"
                    disabled={isLoggingIn}
                    id="dashboard-admin-pass-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-2.5 text-[10px] text-indigo-650 dark:text-indigo-400 hover:text-indigo-850 dark:hover:text-indigo-300 font-bold cursor-pointer"
                  >
                    {showPassword ? "Sembunyikan" : "Tampilkan"}
                  </button>
                </div>
                <p className="text-[10px] text-slate-405 dark:text-slate-500 font-normal">
                  Akun bawaan default: <strong className="font-mono text-slate-500">username: admin / sandi: adminosis</strong> atau <strong className="font-mono text-slate-505">username: pengawas / sandi: pengawas</strong>
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full text-center rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-3 text-xs font-bold shadow-md hover:bg-slate-800 dark:hover:bg-slate-100 active:scale-[0.98] transition cursor-pointer disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center space-x-2"
                id="btn-dashboard-admin-login"
              >
                <span>{isLoggingIn ? "Memverifikasi..." : "Akses Dashboard & Masuk"}</span>
              </button>
            </form>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-5 mt-6 text-center">
              <button
                type="button"
                onClick={() => onSwitchView?.("voter")}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-bold transition flex items-center justify-center space-x-1.5 mx-auto cursor-pointer font-sans"
              >
                <span>← Kembali ke Bilik Suara Mandiri</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Format data for Recharts Bar Chart
  const chartData = candidates.map((cand) => {
    const voteShare = totalVotesCast > 0 ? (cand.votesCount / totalVotesCast) * 100 : 0;
    return {
      name: `No. 0${cand.nomorUrut}`,
      fullName: cand.name,
      nomorUrut: cand.nomorUrut,
      kelas: cand.kelas,
      votes: cand.votesCount,
      persentase: parseFloat(voteShare.toFixed(1)),
      color: cand.nomorUrut === 1 
        ? "#6366f1" // indigo-500
        : cand.nomorUrut === 2 
          ? "#10b981" // emerald-500
          : "#f97316" // orange-500
    };
  }).sort((a, b) => a.nomorUrut - b.nomorUrut);


  // Find the winning candidate leader
  let leader: Candidate | null = null;
  if (showResults && candidates.length > 0) {
    leader = candidates.reduce((max, c) => (c.votesCount > max.votesCount ? c : max), candidates[0]);
    // Only set leader if they actually have some votes, otherwise keep it default
    if (leader.votesCount === 0) leader = null;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8" id="dashboard-view-container">
      {/* Admin Quick Action Banner */}
      {isAdmin && (
        <div className="rounded-2xl border-2 border-indigo-550 dark:border-indigo-650 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-xl animate-fade-in text-left text-white" id="dashboard-admin-banner">
          <div className="flex items-center space-x-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white animate-pulse shrink-0 shadow-lg shadow-indigo-500/20">
              <ShieldCheck size={22} />
            </span>
            <div>
              <div className="flex items-center space-x-2">
                <span className="inline-block rounded bg-indigo-500 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                  {adminRole === "supervisor" ? "Pengawas KPU" : "KPU Admin"}
                </span>
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest font-mono">
                  Sesi Pemantau Aktif
                </span>
              </div>
              <h4 className="text-sm font-extrabold tracking-tight text-white mt-1">Sistem Kontrol & Monitoring Quick Count</h4>
              <p className="text-xs text-slate-300">Hak istimewa pemantauan diberikan secara aman untuk memantau grafik suara masuk real-time.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onSwitchView?.("admin")}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-650/30 hover:scale-[1.02] active:scale-95 transition cursor-pointer"
              id="dashboard-admin-go-panel"
            >
              {adminRole === "supervisor" ? "Kelola TPS (Panel Pengawas)" : "Kelola TPS (Panel Admin)"}
            </button>
            <button
              onClick={() => onSwitchView?.("voter")}
              className="rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-4 py-2.5 text-xs font-bold text-slate-200 transition cursor-pointer"
              id="dashboard-admin-go-voter"
            >
              Ke Bilik Suara
            </button>
            <button
              onClick={onLogoutAdmin}
              className="rounded-xl bg-rose-600 hover:bg-rose-500 border border-rose-500/30 px-4 py-2.5 text-xs font-bold text-white transition cursor-pointer shadow-md"
              id="dashboard-admin-logout"
            >
              Keluar Sesi
            </button>
          </div>
        </div>
      )}

      {/* Title block */}
      <div className="text-center md:text-left">
        {isAdmin ? (
          <div className="mb-2 flex flex-wrap items-center gap-2 justify-center md:justify-start">
            <span className="inline-block rounded-full bg-indigo-100 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/30 px-3 py-1 text-xs font-extrabold text-indigo-800 dark:text-indigo-300 font-mono tracking-tight shadow-sm">
              {adminRole === "supervisor" ? "👁️ KONTROL PENGAWAS ELEKSI" : "🛡️ KONTROL ADMINISTRATOR UTAMA"}
            </span>
            <span className="inline-block rounded-full bg-emerald-100 dark:bg-emerald-950/40 border border-emerald-250 dark:border-emerald-900/30 px-3 py-1 text-xs font-extrabold text-emerald-805 dark:text-emerald-450 font-mono tracking-tight shadow-sm">
              ● REAL-TIME GRAPH LIVE
            </span>
          </div>
        ) : (
          <span className="inline-block rounded-full bg-indigo-50 dark:bg-indigo-950/30 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-400 font-mono">
            REAL-TIME MONITORING
          </span>
        )}
        <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          Quick Count Hasil Pemilu {isAdmin && (
            <span className="text-indigo-650 dark:text-indigo-400 text-2xl lg:text-3xl font-normal">
              ({adminUser?.nama || (adminRole === "supervisor" ? "Saksi/Pengawas Lapangan" : "Administrator Utama")} - {adminRole === "supervisor" ? "Pengawas" : "Panitia"})
            </span>
          )}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {settings.title || "Pemilihan Ketua OSIS"} • {settings.schoolName || "SMA Negeri 1 Indonesia"}
        </p>
      </div>

      {/* SISTEM INFORMASI AKUN & OTORISASI AKSES */}
      <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm text-left transition-all duration-300">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className={`p-2.5 rounded-xl shrink-0 ${
              isAdmin 
                ? adminRole === "admin"
                  ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400"
                  : "bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400"
                : "bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
            }`}>
              <Users size={22} />
            </div>
            <div>
              <h3 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">Sistem Informasi Akun & Sesi</h3>
              <p className="text-sm font-extrabold text-slate-800 dark:text-slate-100 mt-0.5">
                {isAdmin 
                  ? adminRole === "admin"
                    ? "Sesi Aktif: Administrator Utama (KPU Penanggung Jawab)"
                    : "Sesi Aktif: Supervisor / Pengawas Independen"
                  : "Sesi Aktif: Siswa / Audience Umum (Publik)"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center space-x-2 rounded-xl bg-slate-50 dark:bg-slate-850 px-3 py-2 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 dark:text-slate-500">Otorisasi Sesi:</span>
              <span className={`font-bold font-mono tracking-wide ${
                isAdmin ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500 dark:text-slate-400"
              }`}>
                {isAdmin ? `SECURE_${adminRole?.toUpperCase()}_JWT` : "GUEST_SESSION"}
              </span>
            </div>
            
            <div className="flex items-center space-x-2 rounded-xl bg-slate-50 dark:bg-slate-850 px-3 py-2 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 dark:text-slate-500">Izin Akses:</span>
              <span className={`font-extrabold uppercase font-mono ${
                isAdmin 
                  ? adminRole === "admin"
                    ? "text-emerald-600 dark:text-emerald-400" 
                    : "text-amber-600 dark:text-amber-300"
                  : "text-slate-500 dark:text-slate-400"
              }`}>
                {isAdmin 
                  ? adminRole === "admin"
                    ? "FULL_ACCESS (R/W)" 
                    : "READ_ONLY (AUDIT)"
                  : "RESTRICTED (R)"}
              </span>
            </div>

            <div className="flex items-center space-x-2 rounded-xl bg-slate-50 dark:bg-slate-850 px-3 py-2 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 dark:text-slate-500">Kanal Sinkronisasi:</span>
              <span className="flex items-center space-x-1 font-bold text-emerald-600 dark:text-emerald-400">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="font-mono">LIVE_SYNC_OK</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* METRICS ROW BENTO GRID */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-left">
        {/* Total Votes Cast Metric */}
        <div className="rounded-2xl border border-slate-100 dark:border-slate-805 bg-white dark:bg-slate-900 p-5 shadow-sm flex items-center space-x-4 transition-colors">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400">
            <Vote size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 dark:text-slate-500">Total Suara Masuk</p>
            <h3 className="text-2xl font-mono font-bold text-slate-800 dark:text-slate-100">{totalVotesCast}</h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">Surat suara terekam sah</p>
          </div>
        </div>

        {/* Registered Voters */}
        <div className="rounded-2xl border border-slate-105 dark:border-slate-805 bg-white dark:bg-slate-900 p-5 shadow-sm flex items-center space-x-4 transition-colors">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400">
            <Users size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 dark:text-slate-500">DPT (Daftar Pemilih)</p>
            <h3 className="text-2xl font-mono font-bold text-slate-800 dark:text-slate-100">{totalRegisteredVoters}</h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">Total siswa terverifikasi</p>
          </div>
        </div>

        {/* Voter Turnout Rate */}
        <div className="rounded-2xl border border-slate-105 dark:border-slate-805 bg-white dark:bg-slate-900 p-5 shadow-sm flex items-center space-x-4 transition-colors">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400">
            <BarChart3 size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 dark:text-slate-500">Tingkat Partisipasi</p>
            <h3 className="text-2xl font-mono font-bold text-slate-800 dark:text-slate-100">{turnout.toFixed(1)}%</h3>
            <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-150 dark:bg-slate-800">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(turnout, 100)}%` }} />
            </div>
          </div>
        </div>

        {/* Status Voting Active */}
        <div className="rounded-2xl border border-slate-105 dark:border-slate-805 bg-white dark:bg-slate-900 p-5 shadow-sm flex items-center space-x-4 transition-colors">
          <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${settings.isVotingActive ? "bg-cyan-55 text-cyan-600 dark:bg-cyan-950/30 dark:text-cyan-400" : "bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400"}`}>
            <Clock size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 dark:text-slate-500">Status TPS Digital</p>
            <h3 className={`text-base font-bold ${settings.isVotingActive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-450"}`}>
              {settings.isVotingActive ? "BERLANGSUNG" : "TELAH SELESAI"}
            </h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">Sistem E-Voting Terpadu</p>
          </div>
        </div>
      </div>

      {/* DETAILED RESULTS SECTION */}
      {!showResults ? (
        /* Results are kept secret to avoid herd behavior of students */
        <div className="rounded-3xl border border-slate-150 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-8 text-center max-w-2xl mx-auto transition-colors" id="results-private-card">
          <EyeOff className="mx-auto h-12 w-12 text-slate-450 dark:text-slate-500 animate-pulse" />
          <h3 className="mt-4 text-xl font-bold text-slate-850 dark:text-slate-100">Hasil Quick Count Ditangguhkan</h3>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
            Komisi Pemungutan Suara menonaktifkan tampilan grafik hasil perhitungan real-time demi menjaga independensi dan sportivitas pemilihan selama pemungutan suara berlangsung.
          </p>

          <div className="mt-6 inline-flex items-center space-x-2 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/40 dark:border-indigo-900/30 p-4 text-xs text-indigo-750 dark:text-indigo-400 text-left">
            <ShieldCheck size={20} className="shrink-0 text-indigo-650 dark:text-indigo-400" />
            <div>
              <strong>Suara Anda Tetap Dihitung:</strong> Data surat suara terekam secara aman di server digital kami dan akan diumumkan secara serempak saat TPS resmi ditutup oleh panitia.
            </div>
          </div>
        </div>
      ) : (
        /* Results are PUBLIC: display full metrics, winner, and beautiful custom responsive chart graph */
        <div className="grid gap-8 lg:grid-cols-3">
          
          {/* Main Chart Card (Left 2 columns) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-slate-100 dark:border-slate-805 bg-white dark:bg-slate-900 p-6 shadow-sm text-left">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
                    <BarChart3 className="text-indigo-600 dark:text-indigo-400" size={18} />
                    <span>Grafik Perolehan Suara</span>
                  </h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Persentase dihitung dari total akumulasi suara sah masuk</p>
                </div>
                
                {/* Visual Mode Selector */}
                <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => setActiveTab("recharts")}
                    className={`flex items-center space-x-1 px-3 py-1.5 text-xs font-bold rounded-md transition cursor-pointer ${
                      activeTab === "recharts" 
                        ? "bg-white dark:bg-slate-700 text-indigo-750 dark:text-white shadow-xs" 
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-850 dark:hover:text-white"
                    }`}
                    id="btn-tab-recharts"
                  >
                    <Presentation size={13} />
                    <span>Grafik Batang</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("classic")}
                    className={`flex items-center space-x-1 px-3 py-1.5 text-xs font-bold rounded-md transition cursor-pointer ${
                      activeTab === "classic" 
                        ? "bg-white dark:bg-slate-700 text-indigo-750 dark:text-white shadow-xs" 
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-850 dark:hover:text-white"
                    }`}
                    id="btn-tab-classic"
                  >
                    <TrendingUp size={13} />
                    <span>Progres List</span>
                  </button>
                </div>
              </div>

              {activeTab === "recharts" ? (
                <div className="h-[300px] w-full pt-6 font-sans" id="recharts-chart-wrapper text-slate-800">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      margin={{ top: 20, right: 10, left: -25, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                      <XAxis 
                        dataKey="name" 
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: tickLabelColor, fontSize: 11, fontWeight: 600 }}
                      />
                      <YAxis 
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: tickLabelColor, fontSize: 10, fontFamily: 'monospace' }}
                        unit="%"
                      />
                      <Tooltip content={<CustomTooltip />} cursor={{ fill: isDarkLocal ? "#1e293b" : "#f1f5f9", opacity: 0.3 }} />
                      <Bar 
                        dataKey="persentase" 
                        radius={[6, 6, 0, 0]} 
                        barSize={45}
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                        <LabelList 
                          dataKey="persentase" 
                          position="top" 
                          formatter={(v: number) => `${v}%`}
                          style={{ fill: labelOutsideColor, fontSize: 11, fontWeight: 700, fontFamily: 'monospace' }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                /* Graphical Bars */
                <div className="mt-6 space-y-5">
                  {candidates.map((cand) => {
                    const voteShare = totalVotesCast > 0 ? (cand.votesCount / totalVotesCast) * 100 : 0;
                    
                    return (
                      <div key={cand.id} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center space-x-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded bg-slate-900 dark:bg-slate-850 font-mono text-xs font-bold text-white">
                              0{cand.nomorUrut}
                            </span>
                            <span className="font-bold text-slate-700 dark:text-slate-200">{cand.name}</span>
                            <span className="text-xs text-slate-400 dark:text-slate-500">({cand.kelas})</span>
                          </div>
                          <div className="text-right flex items-baseline space-x-1.5 font-mono">
                            <span className="text-sm font-extrabold text-slate-800 dark:text-white">{voteShare.toFixed(1)}%</span>
                            <span className="text-xs text-slate-450 dark:text-slate-500">({cand.votesCount} suara)</span>
                          </div>
                        </div>

                        {/* Bar indicator */}
                        <div className="relative h-4 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 shadow-inner">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${voteShare}%` }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            className={`h-full rounded-full bg-gradient-to-r ${
                              cand.nomorUrut === 1 
                                ? "from-indigo-500 to-indigo-600" 
                                : cand.nomorUrut === 2 
                                  ? "from-emerald-500 to-emerald-600" 
                                  : "from-orange-500 to-orange-600"
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Candidate Quick Stats breakdown row */}
            <div className="grid gap-4 sm:grid-cols-3 text-left">
              {candidates.map((cand) => (
                <div key={cand.id} className="rounded-xl border border-slate-100 dark:border-slate-805 bg-white dark:bg-slate-900 p-4 shadow-sm text-center transition-colors">
                  <div className="mx-auto h-10 w-10 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-100 dark:border-slate-750 shadow-sm">
                    <img 
                      src={cand.photoUrl} 
                      alt={cand.name} 
                      className="h-full w-full object-cover object-top"
                      onError={(e) => {
                        e.currentTarget.src = `https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400`;
                      }}
                    />
                  </div>
                  <h4 className="mt-2 text-xs font-bold text-slate-850 dark:text-white line-clamp-1">{cand.name}</h4>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">No. Urut 0{cand.nomorUrut}</p>
                  <div className="mt-2 font-mono text-base font-black text-indigo-600 dark:text-indigo-400">{cand.votesCount} Suara</div>
                </div>
              ))}
            </div>
          </div>

          {/* Side Info Panel: Winner/Leader highlights (Right 1 column) */}
          <div className="lg:col-span-1 space-y-6 text-left">
            <div className="rounded-2xl border border-slate-105 dark:border-slate-805 bg-white dark:bg-slate-900 p-6 shadow-sm transition-colors">
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-200 flex items-center space-x-1.5">
                <Award size={18} className="text-yellow-500" />
                <span>Akumulasi Terbanyak</span>
              </h3>
              
              {leader ? (
                <div className="mt-5 text-center">
                  <div className="relative mx-auto h-28 w-28 overflow-hidden rounded-full border-4 border-yellow-400/50 p-1 shadow-md">
                    <img
                      src={leader.photoUrl}
                      alt={leader.name}
                      className="h-full w-full object-cover rounded-full object-top"
                      onError={(e) => { e.currentTarget.src = `https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400`; }}
                    />
                    {/* Ring Crown marker */}
                    <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-yellow-400 text-white shadow">
                      🏆
                    </div>
                  </div>

                  <h4 className="mt-4 text-sm font-black text-slate-900 dark:text-white tracking-tight leading-snug">{leader.name}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-none mt-1">Kelas: {leader.kelas}</p>
                  <div className="mt-3 inline-block rounded-full bg-yellow-50 dark:bg-yellow-950/20 py-1 px-4 text-xs font-extrabold text-yellow-800 dark:text-yellow-400 font-mono border border-yellow-100 dark:border-yellow-905/30">
                    No. Urut 0{leader.nomorUrut}
                  </div>

                  <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-5 text-left space-y-3">
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>Perolehan Suara:</span>
                      <strong className="text-slate-800 dark:text-white font-mono">{leader.votesCount} Suara</strong>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>Representasi Massa:</span>
                      <strong className="text-slate-800 dark:text-white font-mono">
                        {totalVotesCast > 0 ? ((leader.votesCount / totalVotesCast) * 100).toFixed(1) : "0"}%
                      </strong>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-10 text-center py-6">
                  <div className="text-slate-300 text-4xl">🗳️</div>
                  <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">Belum ada suara masuk untuk menentukan akumulasi tertinggi.</p>
                </div>
              )}
            </div>

            {/* Audit compliance check block */}
            <div className="rounded-2xl border border-slate-100 dark:border-slate-850 bg-gradient-to-br from-indigo-900 to-slate-950 p-6 text-white transition-colors">
              <ShieldCheck className="text-indigo-400 h-9 w-9" />
              <h4 className="mt-3 text-sm font-bold">Jejak Audit Terbuka (Public Audit Box)</h4>
              <p className="mt-2 text-[11.5px] text-indigo-200/80 leading-relaxed">
                Platform e-voting ini dirancang dengan transparansi audit tinggi. Siapapun pemilih yang sudah tervalidasi dapat menyisir log audit kami (pada bilah menu di atas) untuk memastikan keaslian suara mereka terekam utuh.
              </p>
              <div className="mt-4 flex items-center space-x-1 text-xs text-emerald-400 font-semibold">
                <CheckCircle2 size={14} />
                <span>Zero-Tampered Guarantee</span>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
