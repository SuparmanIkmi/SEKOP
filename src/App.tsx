import React, { useState, useEffect } from "react";
import { 
  Candidate, VoterToken, Ballot, AuditLog, ElectionSettings 
} from "./types";
import Header from "./components/Header";
import VotingRoom from "./components/VotingRoom";
import Dashboard from "./components/Dashboard";
import AuditTrail from "./components/AuditTrail";
import AdminPanel from "./components/AdminPanel";
import { RefreshCw, ShieldAlert, Vote, Info, ChevronRight, Check } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  // Current view matching: "voter" | "dashboard" | "audit" | "admin"
  const [currentView, setCurrentViewRaw] = useState<string>(() => {
    return sessionStorage.getItem("current_view") || "voter";
  });

  const setCurrentView = (view: string) => {
    setCurrentViewRaw(view);
    sessionStorage.setItem("current_view", view);
  };

  // Public State representation from database
  const [settings, setSettings] = useState<ElectionSettings>({
    title: "Pemilihan Ketua OSIS",
    schoolName: "SMA Negeri 1 Indonesia",
    academicYear: "2026/2027",
    isVotingActive: true,
    isResultsPublic: false,
    requireNisn: true,
    logoUrl: ""
  });
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [totalVotesCast, setTotalVotesCast] = useState<number>(0);
  const [totalRegisteredVoters, setTotalRegisteredVoters] = useState<number>(0);
  const [votedCount, setVotedCount] = useState<number>(0);

  // Loading States
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Admin specific States
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    const val = sessionStorage.getItem("admin_session_token");
    return (val === "null" || val === "undefined") ? null : val;
  });
  const [adminRole, setAdminRole] = useState<'admin' | 'supervisor' | null>(() => {
    const val = sessionStorage.getItem("admin_session_role");
    return (val === "null" || val === "undefined") ? null : (val as ('admin' | 'supervisor' | null));
  });
  const [adminUser, setAdminUser] = useState<any>(() => {
    const val = sessionStorage.getItem("admin_session_user");
    return (val === "null" || val === "undefined" || !val) ? null : JSON.parse(val);
  });
  const [adminTokensList, setAdminTokensList] = useState<VoterToken[]>([]);
  const [adminFullBallots, setAdminFullBallots] = useState<Ballot[]>([]);
  const [showWelcomePopup, setShowWelcomePopup] = useState<boolean>(false);
  const [popupCountdown, setPopupCountdown] = useState<number>(60);

  useEffect(() => {
    if (!showWelcomePopup) return;
    setPopupCountdown(60);
    const interval = setInterval(() => {
      setPopupCountdown((prev) => {
        if (prev <= 1) {
          setShowWelcomePopup(false);
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [showWelcomePopup]);

  // Theme state
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("app_theme");
    return (saved === "dark" || saved === "light") ? saved : "light";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("app_theme", theme);
  }, [theme]);

  // Fetch Public State
  const fetchPublicState = async () => {
    try {
      const res = await fetch("/api/public-state");
      if (!res.ok) throw new Error(`Gagal mengambil data pemilu (Status: ${res.status}).`);
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (jsonErr: any) {
        throw new Error(`Format respons publik tidak valid: ${jsonErr.message}. Awalan: ${text.slice(0, 200)}`);
      }
      setSettings(data.settings);
      setCandidates(data.candidates);
      setLogs(data.logs);
      setTotalVotesCast(data.totalVotesCast);
      setTotalRegisteredVoters(data.totalRegisteredVoters);
      setVotedCount(data.votedCount);
    } catch (err) {
      console.error("Error loading public state:", err);
    }
  };

  // Fetch Admin Comprehensive State
  const fetchAdminState = async (token = adminToken) => {
    if (!token) return;
    try {
      const res = await fetch("/api/admin/state", {
        headers: { "x-admin-token": token }
      });
      if (!res.ok) {
        // Token stale, remove session
        sessionStorage.removeItem("admin_session_token");
        sessionStorage.removeItem("admin_session_role");
        sessionStorage.removeItem("admin_session_user");
        setAdminToken(null);
        setAdminRole(null);
        setAdminUser(null);
        setAdminTokensList([]);
        setAdminFullBallots([]);
        setCurrentView("voter");
        fetchPublicState();
        return;
      }
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (jsonErr: any) {
        throw new Error(`Format respons admin tidak valid: ${jsonErr.message}. Awalan: ${text.slice(0, 200)}`);
      }
      setSettings(data.settings);
      setCandidates(data.candidates);
      setAdminTokensList(data.tokens);
      setAdminFullBallots(data.ballots);
      setLogs(data.logs);
      setTotalVotesCast(data.totalVotesCast);
      setTotalRegisteredVoters(data.tokens.length);
      setVotedCount(data.tokens.filter((t: any) => t.used).length);
      
      if (data.currentUser) {
        setAdminUser(data.currentUser);
        sessionStorage.setItem("admin_session_user", JSON.stringify(data.currentUser));
      }
    } catch (err) {
      console.error("Error loading admin state:", err);
    }
  };

  // Initial load
  useEffect(() => {
    const initialize = async () => {
      setIsLoading(true);
      await fetchPublicState();
      if (adminToken) {
        await fetchAdminState(adminToken);
      }
      setIsLoading(false);
    };
    initialize();
  }, []);

  // Poll state every 10 seconds to keep charts and turnouts updated smoothly
  useEffect(() => {
    const interval = setInterval(() => {
      if (adminToken) {
        fetchAdminState(adminToken);
      } else {
        fetchPublicState();
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [adminToken]);

  // Handle Admin Auth
  const handleAdminLogin = async (password: string, username?: string): Promise<boolean> => {
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (data.success && data.token) {
        sessionStorage.setItem("admin_session_token", data.token);
        sessionStorage.setItem("admin_session_role", data.role || "admin");
        const userObj = { username: data.username, nama: data.nama, role: data.role, allowedTabs: data.allowedTabs };
        sessionStorage.setItem("admin_session_user", JSON.stringify(userObj));
        setAdminToken(data.token);
        setAdminRole(data.role || "admin");
        setAdminUser(userObj);
        setShowWelcomePopup(true);
        await fetchAdminState(data.token);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  // Handle Admin Log out
  const handleAdminLogout = () => {
    sessionStorage.removeItem("admin_session_token");
    sessionStorage.removeItem("admin_session_role");
    sessionStorage.removeItem("admin_session_user");
    setAdminToken(null);
    setAdminRole(null);
    setAdminUser(null);
    setAdminTokensList([]);
    setAdminFullBallots([]);
    fetchPublicState();
    setCurrentView("voter"); // Mengembalikan semua tampilan ke halaman awal (voter view)
  };

  // Handle Sync Admin User Profile changes
  const handleUpdateAdminUser = (updatedUser: any) => {
    setAdminUser(updatedUser);
    if (updatedUser) {
      sessionStorage.setItem("admin_session_user", JSON.stringify(updatedUser));
    } else {
      sessionStorage.removeItem("admin_session_user");
    }
  };

  // API Call: Save Admin General Settings & Password
  const handleUpdateSettings = async (payload: any) => {
    if (!adminToken) return null;
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": adminToken
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        if (data.passwordChanged && payload.adminPassword) {
          // If the admin changed password, log out for safety so they authenticate with their new credentials
          alert("Sandi admin berhasil diubah! Silakan masuk kembali dengan kata sandi baru.");
          handleAdminLogout();
          return data.settings;
        }
        await fetchAdminState();
        return data.settings;
      }
    } catch (err) {
      console.error(err);
    }
    return null;
  };

  // API Call: Save/Edit Candidate
  const handleSaveCandidate = async (payload: any) => {
    if (!adminToken) return null;
    try {
      const res = await fetch("/api/admin/candidates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": adminToken
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        await fetchAdminState();
        return data.candidates;
      }
    } catch (err) {
      console.error(err);
    }
    return null;
  };

  // API Call: Delete Candidate
  const handleDeleteCandidate = async (id: string) => {
    if (!adminToken) return null;
    try {
      const res = await fetch(`/api/admin/candidates/${id}`, {
        method: "DELETE",
        headers: { "x-admin-token": adminToken }
      });
      const data = await res.json();
      if (data.success) {
        await fetchAdminState();
        return data.candidates;
      }
    } catch (err) {
      console.error(err);
    }
    return null;
  };

  // API Call: Generate bulk tokens
  const handleGenerateTokens = async (voters: any[]) => {
    if (!adminToken) return null;
    try {
      const res = await fetch("/api/admin/tokens/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": adminToken
        },
        body: JSON.stringify({ voters })
      });
      const data = await res.json();
      if (data.success) {
        await fetchAdminState();
        return data;
      }
    } catch (err) {
      console.error(err);
    }
    return null;
  };

  // API Call: Purge DB Reset
  const handleResetDatabase = async (resetType: 'votes_only' | 'reset_all' | 'delete_dpt' | 'delete_candidates') => {
    if (!adminToken) return null;
    try {
      const res = await fetch("/api/admin/reset", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": adminToken
        },
        body: JSON.stringify({ resetType })
      });
      const data = await res.json();
      if (data.success) {
        if (resetType === "reset_all") {
          // Jika reset pabrik, bersihkan sesi admin dan kembalikan ke awal
          handleAdminLogout();
          alert("Sistem berhasil disetel ulang ke pembawaan awal dan seluruh data dibersihkan!");
        } else {
          await fetchAdminState();
          if (resetType === "delete_dpt") {
            alert("Seluruh data DPT & Token siswa telah berhasil dibersihkan dari database!");
          } else if (resetType === "delete_candidates") {
            alert("Seluruh data Kandidat calon ketua OSIS telah berhasil dibersihkan dari database!");
          } else {
            alert("Kotak suara berhasil dikosongkan dan partisipasi dinikilkan kembali!");
          }
        }
        return data;
      }
    } catch (err) {
      console.error(err);
    }
    return null;
  };

  // API Call: Reset Voter Vote so they can vote again (Batal DPT)
  const handleResetVoterVote = async (tokenId: string) => {
    if (!adminToken) return null;
    try {
      const res = await fetch("/api/admin/tokens/reset-vote", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": adminToken
        },
        body: JSON.stringify({ tokenId })
      });
      const data = await res.json();
      if (data.success) {
        await fetchAdminState();
        return data;
      } else {
        alert(data.error || "Gagal membatalkan hak pilih.");
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi masalah jaringan.");
    }
    return null;
  };

  // API Call: Delete Voter Token completely (Hapus DPT)
  const handleDeleteVoter = async (tokenId: string) => {
    if (!adminToken) return null;
    try {
      const res = await fetch(`/api/admin/tokens/${tokenId}`, {
        method: "DELETE",
        headers: {
          "x-admin-token": adminToken
        }
      });
      const data = await res.json();
      if (data.success) {
        await fetchAdminState();
        return data;
      } else {
        alert(data.error || "Gagal menghapus pemilih dari DPT.");
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi masalah jaringan.");
    }
    return null;
  };

  // PUBLIC VOTER ACCESS POINT: Submit Ballot
  const handleVoteCastSubmit = async (token: string, nisn: string, candidateId: string) => {
    try {
      const res = await fetch("/api/vote/cast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, nisn, candidateId })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        // Reload state to reflect updated perolehan
        await fetchPublicState();
        return { success: true, verificationHash: data.verificationHash };
      } else {
        return { success: false, verificationHash: "", error: data.error || "Gagal mencatatkan surat suara." };
      }
    } catch (err) {
      return { success: false, verificationHash: "", error: "Gagal menyambung ke server pemilu." };
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-50 space-y-4">
        <RefreshCw size={36} className="animate-spin text-indigo-600" />
        <h2 className="text-sm font-bold text-slate-700 tracking-wide uppercase">Memuat Server KPU OSIS...</h2>
      </div>
    );
  }

  // Create a combined ballots list for public view or admin view
  // Public ballots list is reconstructed from the logs to keep it transparent, but let's send it safely
  const publicBallots: Ballot[] = adminFullBallots.length > 0 
    ? adminFullBallots 
    : logs.filter(l => l.type === "VOTE_CAST" && l.voterHash).map((l, idx) => ({
        id: l.id,
        nomorUrut: 0, // secret
        timestamp: l.timestamp,
        verificationHash: l.voterHash || ""
      }));

  return (
    <div className={`min-h-screen font-sans antialiased transition-colors duration-250 ${
      theme === "dark" ? "bg-slate-950 text-slate-100 dark" : "bg-slate-50 text-slate-800"
    }`} id="main-app-container">
      
      {/* 1. TOP MARQUEE STATUS BANNER */}
      <div className="bg-slate-900 px-4 py-1.5 text-center text-[10.5px] font-semibold text-white/90 shadow-sm flex items-center justify-center space-x-2">
        <span className="relative flex h-1.5 w-1.5">
          <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${settings.isVotingActive ? "bg-emerald-400" : "bg-rose-400"}`}></span>
          <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${settings.isVotingActive ? "bg-emerald-500" : "bg-rose-500"}`}></span>
        </span>
        <span className="tracking-wide">
          TPS DIGITAL {settings.schoolName} : {settings.isVotingActive ? "BILIK SUARA SEDANG DIBUKA" : "E-VOTING TELAH RESMI DITUTUP"}
        </span>
        <span className="text-indigo-400 font-mono hidden sm:inline ml-4">
          v1.4.2 [Node.JS Full-Stack Backend Engine]
        </span>
      </div>

      {/* 2. HEADER NAVIGATION NAVBAR */}
      <Header
        settings={settings}
        currentView={currentView}
        setCurrentView={setCurrentView}
        isAdminLoggedIn={!!adminToken}
        onLogoutAdmin={handleAdminLogout}
        votedCount={votedCount}
        totalVoters={totalRegisteredVoters}
        theme={theme}
        setTheme={setTheme}
      />

      {/* 3. CORE SUB-SCREEN ROUTER WITH FADE IN */}
      <main className="min-h-[calc(100vh-10rem)]">
        <AnimatePresence mode="wait">
          
          {/* VIEW A: BILIK SUARA / VOTING ROOM */}
          {currentView === "voter" && (
            <motion.div
              key="voter"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.15 }}
            >
              {/* Short banner if in voting screen */}
              <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
                <div className="rounded-2xl bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-950 p-6 text-white text-left shadow-lg relative overflow-hidden">
                  <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 scale-150 text-indigo-800 opacity-20 pointer-events-none">
                    <Vote size={200} />
                  </div>
                  
                  <div className="max-w-2xl relative z-10">
                    <h2 className="text-2xl font-black sm:text-3xl tracking-tight leading-tight">
                      {settings.title || "Pemilihan Ketua OSIS"}
                    </h2>
                    <p className="mt-1 text-xs text-indigo-200/90 leading-relaxed font-medium">
                      Gunakan hak konstitusional digital Anda secara bijak, mandiri, dan bebas intervensi. 
                      Satu suara Anda mengarahkan arah kemajuan ekstrakurikuler serta kesejahteraan siswa sekolah {settings.schoolName}.
                    </p>
                  </div>
                </div>
              </div>

              <VotingRoom
                candidates={candidates}
                settings={settings}
                onVoteCast={handleVoteCastSubmit}
                totalVotesCast={totalVotesCast}
                totalRegisteredVoters={totalRegisteredVoters}
                votedCount={votedCount}
                onRefreshState={() => {
                  fetchPublicState();
                  if (adminToken) fetchAdminState();
                }}
              />
            </motion.div>
          )}

          {/* VIEW B: QUICK COUNT DASHBOARD */}
          {currentView === "dashboard" && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.15 }}
            >
              <Dashboard
                candidates={candidates}
                settings={settings}
                totalVotesCast={totalVotesCast}
                totalRegisteredVoters={totalRegisteredVoters}
                votedCount={votedCount}
                isAdmin={!!adminToken}
                adminRole={adminRole}
                adminUser={adminUser}
                onAdminLogin={handleAdminLogin}
                onSwitchView={setCurrentView}
                onLogoutAdmin={handleAdminLogout}
              />
            </motion.div>
          )}

          {/* VIEW D: ADMIN PANEL */}
          {currentView === "admin" && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.15 }}
            >
              <AdminPanel
                adminToken={adminToken}
                adminRole={adminRole}
                adminUser={adminUser}
                onAdminLogin={handleAdminLogin}
                onAdminLogout={handleAdminLogout}
                onUpdateAdminUser={handleUpdateAdminUser}
                settings={settings}
                candidates={candidates}
                tokens={adminTokensList}
                ballots={adminFullBallots}
                logs={logs}
                onUpdateSettings={handleUpdateSettings}
                onSaveCandidate={handleSaveCandidate}
                onDeleteCandidate={handleDeleteCandidate}
                onGenerateTokens={handleGenerateTokens}
                onResetDatabase={handleResetDatabase}
                onResetVoterVote={handleResetVoterVote}
                onDeleteVoter={handleDeleteVoter}
              />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* 4. FOOTER */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-8 text-center text-[11px] text-slate-400 dark:text-slate-500 font-medium">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-2">
          <p>
            Sistem E-Voting Ketua OSIS © {new Date().getFullYear()} {settings.schoolName || "SMA Negeri 1 Indonesia"}. All Rights Reserved.
          </p>
          <p className="text-[10px] text-slate-400 dark:text-slate-550 leading-relaxed max-w-md mx-auto">
            Dikembangkan secara mandiri menggunakan arsitektur fullstack terenkripsi Node.js, Express, React, dan Tailwind CSS. 
            Mendukung integritas data terverifikasi dan jejak audit digital.
          </p>
          <div className="pt-2">
            <button
              onClick={() => setCurrentView(currentView === "admin" ? "voter" : "admin")}
              className="inline-flex items-center space-x-1 font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 transition cursor-pointer"
              id="switch-admin-view"
            >
              <span>{currentView === "admin" ? "← Kembali ke Halaman Utama" : "🔒 Masuk ke Portal Admin atau Supervisor/Pengawas"}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* 5. WELCOME POPUP FOR ADMIN & SUPERVISOR */}
      <AnimatePresence>
        {showWelcomePopup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop with elegant blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowWelcomePopup(false)}
              className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              transition={{ type: "spring", damping: 25, stiffness: 180 }}
              className="relative z-10 w-full max-w-xl overflow-hidden rounded-3xl bg-white dark:bg-slate-900 p-6 md:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 font-sans"
            >
              {/* Decorative top illumination / glow effect */}
              <div className={`absolute top-0 left-0 right-0 h-2 bg-gradient-to-r ${
                adminRole === "admin" ? "from-emerald-500 via-indigo-500 to-indigo-600" : "from-amber-400 via-teal-400 to-indigo-500"
              }`} />

              <div className="text-center space-y-6">
                
                {/* Visual Header Icon */}
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 shadow-inner">
                  {adminRole === "admin" ? (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-indigo-600 dark:text-indigo-400">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-indigo-600 dark:text-indigo-400">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                </div>

                {/* Badges / Meta */}
                <div className="flex flex-col items-center space-y-1">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold tracking-wide uppercase ${
                    adminRole === "admin" 
                      ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30"
                      : "bg-amber-50 dark:bg-amber-955/30 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30"
                  }`}>
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75"></span>
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500"></span>
                    </span>
                    {adminRole === "admin" ? "Sesi Administrator Utama" : "Sesi Pengawas Independen"}
                  </span>
                  <p className="text-xs text-slate-400 dark:text-slate-500 tracking-wide font-medium">
                    Kredensial Terverifikasi • Saluran Aman KPU
                  </p>
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-indigo-650 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/25 px-2.5 py-1 rounded-full animate-pulse border border-indigo-100/20">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75"></span>
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-indigo-500"></span>
                    </span>
                    Jendela ini menutup otomatis dalam {popupCountdown}s
                  </div>
                </div>

                {/* Heading */}
                <div className="space-y-4">
                  <h3 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                    Selamat Datang!
                  </h3>
                  
                  {/* Detailed Officers Board */}
                  <div className="bg-slate-50 dark:bg-slate-950/40 border border-slate-150 dark:border-slate-800 rounded-2xl p-4 max-w-md mx-auto space-y-2 text-center shadow-sm">
                    <div className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                      ID PENGENAL PETUGAS (PRESENCE STAMP)
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-xs text-slate-400 dark:text-slate-500 font-semibold">Nama Lengkap:</div>
                      <div className="text-lg font-black text-slate-800 dark:text-slate-100 uppercase tracking-tight">
                        {adminUser?.nama || (adminRole === "admin" ? "Administrator Utama" : "Pengawas Pemilu")}
                      </div>
                    </div>
                    <div className="h-px bg-slate-200/60 dark:bg-slate-800/60 mx-10" />
                    <div className="space-y-0.5">
                      <div className="text-xs text-slate-400 dark:text-slate-500 font-semibold">Peran & Wewenang:</div>
                      <div className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100/50 dark:border-indigo-900/30 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300 font-sans uppercase">
                        🛡️ {adminRole === "admin" ? "Administrator Utama (KPU OSIS)" : "Pengawas Independen (Supervisor)"}
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400/80 dark:text-slate-500/80 font-mono">
                      @{(adminUser?.username || (adminRole === "admin" ? "admin" : "pengawas")).toLowerCase()}
                    </div>
                  </div>

                  <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                    {adminRole === "admin" 
                      ? "Wewenang penuh untuk konfigurasi, generate token DPT, dan pengaturan database pemilu terbuka."
                      : "Sistem pengawasan pemantauan real-time aktif untuk menjamin transparansi data suara."
                    }
                  </p>
                </div>

                {/* Divider */}
                <div className="h-px bg-slate-100 dark:bg-slate-800" />

                {/* Menu Informasi & Petunjuk Kerja */}
                <div className="text-left space-y-3 bg-slate-50 dark:bg-slate-950/40 rounded-2xl p-4 border border-slate-100 dark:border-slate-800/60">
                  <span className="block text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                    📢 MENU INFORMASI & INSTRUKSI KERJA PETUGAS:
                  </span>
                  <div className="space-y-3 text-xs text-slate-650 dark:text-slate-300">
                    <div className="flex items-start space-x-2.5">
                      <span className="mt-0.5 text-indigo-500 font-bold text-base leading-none">⚡</span>
                      <div>
                        <strong className="text-slate-800 dark:text-slate-200">Kepatuhan LUBER JURDIL:</strong>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                          Harap pastikan seluruh pemilih mendapatkan hak suara yang Langsung, Umum, Bebas, Rahasia, Jujur, dan Adil secara tertib tanpa paksaan.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-2.5">
                      <span className="mt-0.5 text-indigo-500 font-bold text-base leading-none">🛡️</span>
                      <div>
                        <strong className="text-slate-800 dark:text-slate-200">Enkripsi & Rahasia Suara:</strong>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                          Tiap token DPT hanya sah dipakai 1 kali. Seluruh pilihan pemilih dianonimkan secara matematis di database utama demi menjaga kerahasiaan penuh.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-2.5">
                      <span className="mt-0.5 text-indigo-500 font-bold text-base leading-none">📝</span>
                      <div>
                        <strong className="text-slate-800 dark:text-slate-200">Pemantauan Jejak Audit (Audit Trail):</strong>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                          Seluruh aksi panitia pelaksana ataupun pengawas terekam secara otomatis. Pastikan kredensial login Anda digunakan secara bertanggung jawab.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    onClick={() => {
                      setShowWelcomePopup(false);
                      setCurrentView("admin");
                    }}
                    className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-6 text-xs sm:text-sm tracking-wide shadow-md hover:shadow-indigo-500/20 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                  >
                    Buka Dashboard Kendali
                  </button>
                  <button
                    onClick={() => setShowWelcomePopup(false)}
                    className="rounded-xl border border-slate-200 dark:border-slate-850 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 py-2.5 px-6 text-xs sm:text-sm font-bold transition cursor-pointer"
                  >
                    Nanti Saja
                  </button>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
