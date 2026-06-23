import React, { useState, useEffect } from "react";
import { Vote, Activity, Users, Sun, Moon } from "lucide-react";
import { ElectionSettings } from "../types";

interface HeaderProps {
  settings: ElectionSettings;
  currentView: string;
  setCurrentView: (view: string) => void;
  isAdminLoggedIn: boolean;
  onLogoutAdmin: () => void;
  votedCount: number;
  totalVoters: number;
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
}

export default function Header({
  settings,
  currentView,
  setCurrentView,
  isAdminLoggedIn,
  onLogoutAdmin,
  votedCount,
  totalVoters,
  theme,
  setTheme
}: HeaderProps) {
  const [time, setTime] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const turnout = totalVoters > 0 ? (votedCount / totalVoters) * 100 : 0;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-100 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md transition-colors duration-250">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Brand/Logo Section */}
        <div 
          onClick={() => setCurrentView("voter")}
          className="flex cursor-pointer items-center space-x-3 transition active:scale-95"
          id="nav-logo"
        >
          {settings.logoUrl ? (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden p-0.5">
              <img src={settings.logoUrl} alt="Logo" className="h-[95%] w-[95%] object-contain" referrerPolicy="no-referrer" />
            </div>
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 font-bold text-white shadow-md shadow-indigo-200/50">
              <Vote size={22} className="animate-pulse" />
            </div>
          )}
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg">
              KPU OSIS
            </h1>
            <p className="hidden text-[10px] font-medium tracking-wide text-indigo-600 dark:text-indigo-400 sm:block">
              {settings.schoolName || "SMA Negeri 1 Indonesia"}
            </p>
          </div>
        </div>

        {/* Real-time stats or badges */}
        <div className="hidden items-center space-x-6 md:flex">
          <div className="flex items-center space-x-2 rounded-lg bg-slate-50 dark:bg-slate-800 px-3 py-1.5 border border-slate-100 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-350 font-mono">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
            </span>
            <span>PEMILU {settings.academicYear || "2026/2027"}</span>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            <div className="flex items-center space-x-1.5 text-slate-500 dark:text-slate-400">
              <Users size={14} />
              <span>Kehadiran:</span>
            </div>
            <div className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
              {votedCount}/{totalVoters} <span className="text-indigo-600 dark:text-indigo-400">({turnout.toFixed(1)}%)</span>
            </div>
          </div>
        </div>

        {/* Navigation Menus */}
        <div className="flex items-center space-x-1.5 sm:space-x-3">
          
          {/* Theme Switcher Button */}
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            title={theme === "light" ? "Aktifkan Mode Gelap" : "Aktifkan Mode Terang"}
            id="theme-toggler"
          >
            {theme === "light" ? (
              <Moon size={16} className="text-slate-600" />
            ) : (
              <Sun size={16} className="text-amber-400" />
            )}
          </button>

          <button
            onClick={() => setCurrentView("voter")}
            className={`flex items-center space-x-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all duration-200 ${
              currentView === "voter"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
            }`}
            id="nav-voting"
          >
            <Vote size={15} />
            <span>Bilik Suara</span>
          </button>

          {(isAdminLoggedIn || settings.isResultsPublic) && (
            <button
              onClick={() => setCurrentView("dashboard")}
              className={`flex items-center space-x-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all duration-200 ${
                currentView === "dashboard"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              }`}
              id="nav-quickcount"
            >
              <Activity size={15} />
              <span>Quick Count Live</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
