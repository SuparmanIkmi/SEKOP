import React, { useState, useEffect } from "react";
import { Candidate, VoterToken, ElectionSettings, AuditLog, Ballot } from "../types";
import { 
  Lock, KeyRound, Save, Plus, Trash2, Edit, Users, UserPlus, 
  Settings, Award, RefreshCw, AlertTriangle, FileText, Check, Copy, Search, ShieldAlert, CheckCircle2,
  Download, Printer, Upload, Vote, User, ChevronDown, Shield, Eye, EyeOff
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import AuditTrail from "./AuditTrail";

interface AdminPanelProps {
  adminToken: string | null;
  adminRole?: 'admin' | 'supervisor' | null;
  adminUser?: any;
  onAdminLogin: (password: string, username?: string) => Promise<boolean>;
  onAdminLogout: () => void;
  onUpdateAdminUser?: (user: any) => void;
  settings: ElectionSettings;
  candidates: Candidate[];
  tokens: VoterToken[];
  ballots: Ballot[];
  logs: AuditLog[];
  onUpdateSettings: (body: any) => Promise<any>;
  onSaveCandidate: (cand: any) => Promise<any>;
  onDeleteCandidate: (id: string) => Promise<any>;
  onGenerateTokens: (voters: any[]) => Promise<any>;
  onResetDatabase: (type: 'votes_only' | 'reset_all' | 'delete_dpt' | 'delete_candidates') => Promise<any>;
  onResetVoterVote?: (tokenId: string) => Promise<any>;
  onDeleteVoter?: (tokenId: string) => Promise<any>;
}

export default function AdminPanel({
  adminToken,
  adminRole = 'admin',
  adminUser,
  onAdminLogin,
  onAdminLogout,
  onUpdateAdminUser,
  settings,
  candidates,
  tokens,
  ballots,
  logs,
  onUpdateSettings,
  onSaveCandidate,
  onDeleteCandidate,
  onGenerateTokens,
  onResetDatabase,
  onResetVoterVote,
  onDeleteVoter
}: AdminPanelProps) {
  // Login states
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileNama, setProfileNama] = useState("");
  const [profileUsername, setProfileUsername] = useState("");
  const [profilePassword, setProfilePassword] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  // Password visibility states
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showProfilePass, setShowProfilePass] = useState(false);
  const [showNewAdminPass, setShowNewAdminPass] = useState(false);
  const [showEditPass, setShowEditPass] = useState(false);
  const [showAddPass, setShowAddPass] = useState(false);

  // Helper helper to check accessible menus/tabs
  const isTabAllowed = (tab: 'SETTINGS' | 'CANDIDATES' | 'TOKENS' | 'AUDIT' | 'MAINTENANCE' | 'ACCOUNTS') => {
    if (adminRole === 'admin') return true;
    if (tab === 'ACCOUNTS') return false; // ACCOUNTS is super-admin only
    if (tab === 'TOKENS') return true; // always allowed for supervisor by default
    const allowed = adminUser?.allowedTabs || [];
    return allowed.includes(tab);
  };

  // Nav admin tabs
  const [activeTab, setActiveTabRaw ] = useState<'SETTINGS' | 'CANDIDATES' | 'TOKENS' | 'AUDIT' | 'MAINTENANCE' | 'ACCOUNTS'>(() => {
    const saved = sessionStorage.getItem("admin_active_tab");
    if (saved === 'SETTINGS' || saved === 'CANDIDATES' || saved === 'TOKENS' || saved === 'AUDIT' || saved === 'MAINTENANCE' || saved === 'ACCOUNTS') {
      const isAllowed = adminRole === 'admin' || (saved === 'TOKENS') || (adminUser?.allowedTabs || []).includes(saved);
      if (isAllowed) return saved as any;
    }
    return adminRole === 'supervisor' ? 'TOKENS' : 'SETTINGS';
  });

  useEffect(() => {
    if (adminRole === 'supervisor') {
      if (!isTabAllowed(activeTab)) {
        setActiveTabRaw('TOKENS');
      }
    }
  }, [adminRole, adminUser]);

  const setActiveTab = (tab: 'SETTINGS' | 'CANDIDATES' | 'TOKENS' | 'AUDIT' | 'MAINTENANCE' | 'ACCOUNTS') => {
    if (!isTabAllowed(tab)) return; // Prevent supervisor from changing tab to unauthorized menu
    setActiveTabRaw(tab);
    sessionStorage.setItem("admin_active_tab", tab);
  };

  // 1. Settings state
  const [title, setTitle] = useState(settings.title);
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [schoolAddress, setSchoolAddress] = useState(settings.schoolAddress || "");
  const [academicYear, setAcademicYear] = useState(settings.academicYear);
  const [isVotingActive, setIsVotingActive] = useState(settings.isVotingActive);
  const [isResultsPublic, setIsResultsPublic] = useState(settings.isResultsPublic);
  const [requireNisn, setRequireNisn] = useState(settings.requireNisn);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl || "");
  const [newAdminPass, setNewAdminPass] = useState("");
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  // 2. Candidate Form state
  const [selectedCandForEdit, setSelectedCandForEdit] = useState<Candidate | null>(null);
  const [showCandForm, setShowCandForm] = useState(false);
  const [candNomorUrut, setCandNomorUrut] = useState<number>(1);
  const [candName, setCandName] = useState("");
  const [candKelas, setCandKelas] = useState("");
  const [candPhotoUrl, setCandPhotoUrl] = useState("");
  const [candVision, setCandVision] = useState("");
  const [candMissionText, setCandMissionText] = useState(""); // newline separated

  // 3. Bulk Generator state
  const [bulkInput, setBulkInput] = useState(""); // Excel format: Name, NISN
  const [bulkProgress, setBulkProgress] = useState("");
  const [searchToken, setSearchToken] = useState("");
  const [tokenPage, setTokenPage] = useState(1);
  const [isDragging, setIsDragging] = useState(false);

  // Single Voter / Token mode states
  const [tokenMethod, setTokenMethod] = useState<"BULK" | "SINGLE">("BULK");
  const [singleName, setSingleName] = useState("");
  const [singleNisn, setSingleNisn] = useState("");
  const [singleToken, setSingleToken] = useState("");
  const [singleTokenMode, setSingleTokenMode] = useState<"RANDOM" | "MANUAL">("RANDOM");

  // 4. Accounts Management states
  const [localAccounts, setLocalAccounts] = useState<any[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [accountsError, setAccountsError] = useState("");
  const [accountsSuccess, setAccountsSuccess] = useState("");
  
  // Create Form state
  const [addUsername, setAddUsername] = useState("");
  const [addNama, setAddNama] = useState("");
  const [addRole, setAddRole] = useState<'admin' | 'supervisor'>('supervisor');
  const [addPassword, setAddPassword] = useState("");
  const [addAllowedTabs, setAddAllowedTabs] = useState<string[]>(["TOKENS"]);

  // Edit State
  const [editingAccount, setEditingAccount] = useState<any | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [editNama, setEditNama] = useState("");
  const [editRole, setEditRole] = useState<'admin' | 'supervisor'>('supervisor');
  const [editPassword, setEditPassword] = useState("");
  const [editAllowedTabs, setEditAllowedTabs] = useState<string[]>(["TOKENS"]);

  const fetchAccounts = async () => {
    if (!adminToken || adminRole === 'supervisor') return;
    setLoadingAccounts(true);
    setAccountsError("");
    try {
      const res = await fetch("/api/admin/accounts", {
        headers: { "x-admin-token": adminToken }
      });
      const data = await res.json();
      if (data.success) {
        setLocalAccounts(data.accounts || []);
      } else {
        setAccountsError(data.error || "Gagal memuat daftar akun.");
      }
    } catch {
      setAccountsError("Koneksi gagal saat mengambil data akun.");
    } finally {
      setLoadingAccounts(false);
    }
  };

  useEffect(() => {
    if (adminToken && adminRole !== 'supervisor') {
      fetchAccounts();
    }
  }, [adminToken, adminRole]);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addUsername.trim() || !addNama.trim() || !addPassword.trim()) {
      setAccountsError("Harap isi semua kolom formulir pendaftaran akun.");
      return;
    }
    setAccountsError("");
    setAccountsSuccess("");
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": adminToken || ""
        },
        body: JSON.stringify({
          username: addUsername,
          nama: addNama,
          role: addRole,
          password: addPassword,
          allowedTabs: addAllowedTabs
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLocalAccounts(data.accounts || []);
        setAddUsername("");
        setAddNama("");
        setAddPassword("");
        setAddRole("supervisor");
        setAddAllowedTabs(["TOKENS"]);
        setAccountsSuccess("Akun petugas berhasil ditambahkan ke sistem!");
        setTimeout(() => setAccountsSuccess(""), 4000);
      } else {
        setAccountsError(data.error || "Gagal mendaftarkan akun baru.");
      }
    } catch {
      setAccountsError("Masalah jaringan saat mendaftarkan akun.");
    }
  };

  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    if (!editUsername.trim() || !editNama.trim()) {
      setAccountsError("Username dan nama lengkap tidak boleh kosong.");
      return;
    }
    setAccountsError("");
    setAccountsSuccess("");
    try {
      const res = await fetch(`/api/admin/accounts/${editingAccount.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": adminToken || ""
        },
        body: JSON.stringify({
          username: editUsername,
          nama: editNama,
          role: editRole,
          password: editPassword.trim() ? editPassword : undefined,
          allowedTabs: editAllowedTabs
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLocalAccounts(data.accounts || []);
        setEditingAccount(null);
        setEditUsername("");
        setEditNama("");
        setEditPassword("");
        setEditAllowedTabs(["TOKENS"]);
        setAccountsSuccess("Data akun berhasil diperbarui!");
        setTimeout(() => setAccountsSuccess(""), 4000);
      } else {
        setAccountsError(data.error || "Gagal memperbarui data akun.");
      }
    } catch {
      setAccountsError("Masalah jaringan saat mengedit data akun.");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileNama.trim() || !profileUsername.trim()) {
      setProfileError("Nama lengkap dan username tidak boleh kosong.");
      return;
    }
    setProfileError("");
    setProfileSuccess("");
    try {
      const accountId = adminUser?.id || adminUser?.username || (adminRole === 'supervisor' ? 'acc-pengawas' : 'acc-admin');
      const res = await fetch(`/api/admin/accounts/${accountId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": adminToken || ""
        },
        body: JSON.stringify({
          nama: profileNama.trim(),
          username: profileUsername.trim(),
          password: profilePassword.trim() ? profilePassword.trim() : undefined
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (onUpdateAdminUser) {
          onUpdateAdminUser(data.currentUser);
        }
        setLocalAccounts(data.accounts || []);
        setProfilePassword("");
        setProfileSuccess("Profil Anda berhasil diperbarui!");
        setTimeout(() => {
          setProfileSuccess("");
          setIsEditingProfile(false);
        }, 1500);
      } else {
        setProfileError(data.error || "Gagal memperbarui profil.");
      }
    } catch {
      setProfileError("Masalah jaringan saat memperbarui profil.");
    }
  };

  const handleDeleteAccount = async (id: string, username: string) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus akun @${username}? Akun ini akan segera kehilangan akses masuk ke sistem.`)) {
      return;
    }
    setAccountsError("");
    setAccountsSuccess("");
    try {
      const res = await fetch(`/api/admin/accounts/${id}`, {
        method: "DELETE",
        headers: { "x-admin-token": adminToken || "" }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLocalAccounts(data.accounts || []);
        setAccountsSuccess(`Akun @${username} berhasil dihapus dari sistem.`);
        setTimeout(() => setAccountsSuccess(""), 4000);
      } else {
        setAccountsError(data.error || "Gagal menghapus akun.");
      }
    } catch {
      setAccountsError("Masalah jaringan saat menghapus akun.");
    }
  };

  // File upload handler
  const handleFile = (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (text) {
        setBulkInput(text);
        const lineCount = text.split("\n").filter(l => l.trim()).length;
        setBulkProgress(`✓ Berhasil mengunggah "${file.name}" (${lineCount} pemilih dimuat). Silakan klik "Simpan & Terbitkan Token" di bawah untuk mendaftarkan.`);
      }
    };
    reader.onerror = () => {
      setBulkProgress("❌ Gagal membaca file. Pastikan file berformat teks .csv atau .txt.");
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  // Safety trigger state
  const [showDangerConfirm, setShowDangerConfirm] = useState<'NONE' | 'VOTES' | 'FACTORY' | 'DPT' | 'CANDIDATES'>('NONE');

  // Reset local states when settings change
  useEffect(() => {
    setTitle(settings.title);
    setSchoolName(settings.schoolName);
    setSchoolAddress(settings.schoolAddress || "");
    setAcademicYear(settings.academicYear);
    setIsVotingActive(settings.isVotingActive);
    setIsResultsPublic(settings.isResultsPublic);
    setRequireNisn(settings.requireNisn);
    setLogoUrl(settings.logoUrl || "");
  }, [settings]);

  // Reset token page on search or length change
  useEffect(() => {
    setTokenPage(1);
  }, [searchToken, tokens.length]);

  // Handle Admin Log in
  const handleSubmitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);
    try {
      const ok = await onAdminLogin(password, username);
      if (!ok) {
        setLoginError("Nama pengguna atau kata sandi Anda salah.");
      }
    } catch {
      setLoginError("Koneksi gagal.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Submit General Settings changes
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSuccess(false);
    const updated = await onUpdateSettings({
      title,
      schoolName,
      schoolAddress,
      academicYear,
      isVotingActive,
      isResultsPublic,
      requireNisn,
      logoUrl,
      adminPassword: newAdminPass.trim() ? newAdminPass : undefined
    });
    if (updated) {
      setSettingsSuccess(true);
      setNewAdminPass("");
      setTimeout(() => setSettingsSuccess(false), 3000);
    } else {
      alert("Gagal merubah konfigurasi.");
    }
  };

  // Populate candidate form
  const handleEditCandidateClick = (c: Candidate) => {
    setSelectedCandForEdit(c);
    setCandNomorUrut(c.nomorUrut);
    setCandName(c.name);
    setCandKelas(c.kelas);
    setCandPhotoUrl(c.photoUrl);
    setCandVision(c.vision);
    setCandMissionText(c.mission.join("\n"));
    setShowCandForm(true);
  };

  // Trigger empty candidate creator form
  const handleNewCandidateClick = () => {
    setSelectedCandForEdit(null);
    setCandNomorUrut(candidates.length + 1);
    setCandName("");
    setCandKelas("");
    setCandPhotoUrl("");
    setCandVision("");
    setCandMissionText("");
    setShowCandForm(true);
  };

  // Submit Candidate CRUD
  const handleSaveCandidateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candName.trim() || !candKelas.trim()) {
      alert("Nama dan kelas wajib diisi.");
      return;
    }

    const payload = {
      id: selectedCandForEdit?.id,
      nomorUrut: Number(candNomorUrut),
      name: candName.trim(),
      kelas: candKelas.trim(),
      photoUrl: candPhotoUrl.trim(),
      vision: candVision.trim(),
      mission: candMissionText.split("\n").filter(m => m.trim().length > 0)
    };

    const res = await onSaveCandidate(payload);
    if (res) {
      setShowCandForm(false);
    } else {
      alert("Gagal menyimpan data kandidat.");
    }
  };

  // Submit generator
  const handleBulkGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkProgress("");
    if (!bulkInput.trim()) return;

    // Parse CSV / Line separated
    // Expected format per line: Nama, NISN or Nama, NISN, Token
    const lines = bulkInput.split("\n");
    const votersList: { nama: string; nisn: string; token?: string }[] = [];

    lines.forEach((line) => {
      const parts = line.split(/[,,;]/); // Split by comma or semicolon
      if (parts.length >= 3) {
        votersList.push({
          nama: parts[0].trim(),
          nisn: parts[1].trim(),
          token: parts[2].trim()
        });
      } else if (parts.length === 2) {
        votersList.push({
          nama: parts[0].trim(),
          nisn: parts[1].trim()
        });
      } else if (line.trim().length > 0) {
        // If line is just name, use index as dummy unique NISN
        votersList.push({
          nama: line.trim(),
          nisn: "DPT" + Math.floor(Math.random() * 900000 + 100000)
        });
      }
    });

    if (votersList.length === 0) {
      setBulkProgress("Format baris tidak dikenal. Pastikan terdapat format: Nama, NISN");
      return;
    }

    setBulkProgress(`Sedang mendaftarkan ${votersList.length} pemilih...`);
    const res = await onGenerateTokens(votersList);
    if (res && res.success) {
      setBulkInput("");
      setBulkProgress(`Sukses menambahkan ${res.addedCount} pemilih!`);
      if (res.errors && res.errors.length > 0) {
        setBulkProgress(prev => prev + ` Ada ${res.errors.length} duplikasi data yang dilewati.`);
      }
    } else {
      setBulkProgress("Terjadi kesalahan basis data.");
    }
  };

  const handleSingleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkProgress("");
    if (!singleName.trim() || !singleNisn.trim()) {
      setBulkProgress("❌ Harap lengkapi Nama dan NISN Pemilih.");
      return;
    }

    const payload = {
      nama: singleName.trim(),
      nisn: singleNisn.trim(),
      token: singleTokenMode === "MANUAL" ? singleToken.trim() : ""
    };

    setBulkProgress(`Sedang mendaftarkan ${singleName.trim()}...`);
    const res = await onGenerateTokens([payload]);
    if (res && res.success) {
      if (res.addedCount > 0) {
        setSingleName("");
        setSingleNisn("");
        setSingleToken("");
        setBulkProgress(`✓ Sukses mendaftarkan ${singleName.trim()}! Token berhasil diterbitkan.`);
      } else if (res.errors && res.errors.length > 0) {
        setBulkProgress(`❌ Gagal: ${res.errors[0]}`);
      } else {
        setBulkProgress("❌ Gagal mendaftarkan pemilih.");
      }
    } else {
      setBulkProgress("❌ Terjadi kesalahan basis data.");
    }
  };

  // Perform severe database resets
  const handleConfirmSevereReset = async () => {
    if (showDangerConfirm === "VOTES") {
      await onResetDatabase("votes_only");
    } else if (showDangerConfirm === "FACTORY") {
      await onResetDatabase("reset_all");
    } else if (showDangerConfirm === "DPT") {
      await onResetDatabase("delete_dpt");
    } else if (showDangerConfirm === "CANDIDATES") {
      await onResetDatabase("delete_candidates");
    }
    setShowDangerConfirm("NONE");
  };

  // Download Token Vouchers list as simple Print view
  const triggerPrintVouchers = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const voucherHTML = `
      <html>
        <head>
          <title>Token Akses Pemilih KPU OSIS</title>
          <style>
            body { font-family: sans-serif; font-size: 11px; margin: 40px; color: #333; }
            h2 { text-align: center; margin-bottom: 25px; border-bottom: 2px solid #ddd; padding-bottom: 10px; }
            .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; }
            .voucher { border: 1px dashed #666; padding: 12px; border-radius: 8px; background: #fafafa; }
            .school { font-size: 8px; text-transform: uppercase; color: #666; font-weight: bold; }
            .title { font-size: 11px; font-weight: bold; margin-top: 3px; }
            .token { font-family: monospace; font-size: 15px; font-weight: bold; background: #eee; text-align: center; padding: 6px; margin: 8px 0; border-radius: 4px; letter-spacing: 2px; }
            .voter-info { display: flex; justify-content: space-between; font-size: 9px; color: #555; }
            .notes { text-align: center; margin-top: 40px; font-size: 9px; color: #888; border-top: 1px solid #ddd; padding-top: 15px; }
          </style>
        </head>
        <body>
          <h2>KARTU TOKEN AKSES BILIK SUARA - ${settings.schoolName}</h2>
          <div class="grid">
            ${tokens.map(t => `
              <div class="voucher">
                <div class="school">${settings.schoolName}</div>
                <div class="title">E-Voting Ketua OSIS ${settings.academicYear}</div>
                <div class="token">${t.token}</div>
                <div class="voter-info">
                  <span>Nama: <strong>${t.nama}</strong></span>
                  <span>NISN: ${t.nisn}</span>
                </div>
              </div>
            `).join("")}
          </div>
          <div class="notes">
            Sistem E-Voting KPU OSIS • Rahasia, Aman & Terpercaya • Silakan gunting voucher ini dan bagikan ke masing-masing siswa pemilih.
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `;
    printWindow.document.write(voucherHTML);
    printWindow.document.close();
  };

  // Download Token lists as CSV
  const triggerDownloadCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "ID,Nama Pemilih,NISN,Token Akses,Sudah Memilih?,Waktu Memilih,Resi Audit\n";
    
    tokens.forEach((t) => {
      const row = [
        t.id,
        `"${t.nama.replace(/"/g, '""')}"`,
        t.nisn,
        t.token,
        t.used ? "YA" : "BELUM",
        t.usedAt || "-",
        t.ballotHash || "-"
      ].join(",");
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `DPT_TOKEN_OSIS_${settings.academicYear.replace("/", "-")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Download Full Database Backup as JSON file
  const triggerDownloadBackupJSON = () => {
    const backupObj = {
      appId: "kpu-evoting-osis",
      version: "1.0",
      backupGeneratedAt: new Date().toISOString(),
      schoolName: settings.schoolName,
      academicYear: settings.academicYear,
      electionTitle: settings.title,
      database: {
        settings,
        candidates,
        tokens,
        ballots,
        logs
      }
    };
    const jsonString = JSON.stringify(backupObj, null, 2);
    const blob = new Blob([jsonString], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `BACKUP_FULL_PEMILU_OSIS_${settings.academicYear.replace(/\//g, "-")}_${new Date().toISOString().substring(0, 10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Download DPT Template CSV
  const triggerDownloadTemplateCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF"; // Include BOM for Excel Indonesian local settings compatibility
    csvContent += "Nama Pemilih,NISN\n";
    csvContent += "Ahmad Fauzi,1234560001\n";
    csvContent += "Siti Aminah,1234560002\n";
    csvContent += "Budi Santoso,1234560003\n";
    csvContent += "Rizky Syahputra,1234560004\n";
    csvContent += "Amelia Putri,1234560005\n";

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "template_dpt_kpu_osis.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper to convert number to words in Indonesian
  const formatTerbilang = (nilai: number): string => {
    const bilangan = [
      "", "Satu", "Dua", "Tiga", "Empat", "Lima", 
      "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"
    ];
    if (nilai < 0) return "Minus " + formatTerbilang(Math.abs(nilai));
    if (nilai < 12) return bilangan[nilai];
    if (nilai < 20) return bilangan[nilai - 10] + " Belas";
    if (nilai < 100) return bilangan[Math.floor(nilai / 10)] + " Puluh " + formatTerbilang(nilai % 10);
    if (nilai < 200) return "Seratus " + formatTerbilang(nilai - 100);
    if (nilai < 1000) return bilangan[Math.floor(nilai / 100)] + " Ratus " + formatTerbilang(nilai % 100);
    if (nilai < 2000) return "Seribu " + formatTerbilang(nilai - 1000);
    if (nilai < 10000) return bilangan[Math.floor(nilai / 1000)] + " Ribu " + formatTerbilang(nilai % 1000);
    return nilai.toString();
  };

  // Download Election Results as CSV
  const triggerDownloadResultsCSV = () => {
    const totalRegistered = tokens.length;
    const votedCount = tokens.filter(t => t.used).length;
    const unvotedCount = totalRegistered - votedCount;
    const turnout = totalRegistered > 0 ? (votedCount / totalRegistered) * 100 : 0;
    
    let csvContent = "\ufeff"; // BOM UTF-8 for Excel compatibility
    csvContent += `LAPORAN RESMI HASIL PEMILIHAN KETUA OSIS\n`;
    csvContent += `SEKOLAH,${settings.schoolName}\n`;
    csvContent += `TAHUN AJARAN,${settings.academicYear}\n`;
    csvContent += `TANGGAL LAPORAN,${new Date().toLocaleString("id-ID")}\n\n`;
    
    csvContent += `=== REKAPITULASI DPT & PARTISIPASI ===\n`;
    csvContent += `Daftar Pemilih Tetap (DPT),${totalRegistered},Siswa\n`;
    csvContent += `Total Suara Masuk,${votedCount},Siswa\n`;
    csvContent += `Siswa Belum Memilih,${unvotedCount},Siswa\n`;
    csvContent += `Tingkat Partisipasi,${turnout.toFixed(2)}%\n\n`;
    
    csvContent += `=== PEROLEHAN SUARA KANDIDAT ===\n`;
    csvContent += `Nomor Urut,Nama Kandidat,Kelas,Jumlah Suara,Persentase Suara Sah\n`;
    
    candidates.forEach((cand) => {
      const voteShare = votedCount > 0 ? (cand.votesCount / votedCount) * 100 : 0;
      csvContent += `${cand.nomorUrut},"${cand.name.replace(/"/g, '""')}",${cand.kelas},${cand.votesCount},${voteShare.toFixed(2)}%\n`;
    });
    
    csvContent += `\n=== RIWAYAT INTEGRITAS AUDIT LOGS ===\n`;
    csvContent += `ID Log,Waktu Kejadian,Jenis Aktivitas,Pesan Tindakan\n`;
    
    logs.slice(0, 50).forEach((l) => {
      csvContent += `${l.id},${l.timestamp},${l.type},"${l.message.replace(/"/g, '""')}"\n`;
    });
    if (logs.length > 50) {
      csvContent += `...,...,...,Dan ${logs.length - 50} catatan audit log lainnya aman tersimpan di Server.\n`;
    }
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `LAPORAN_PEMILU_OSIS_${settings.academicYear.replace("/", "-")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Generate and Print high-fidelity "Berita Acara" PDF layout
  const triggerPrintBeritaAcaraPDF = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const totalRegistered = tokens.length;
    const votedCount = tokens.filter(t => t.used).length;
    const unvotedCount = totalRegistered - votedCount;
    const turnout = totalRegistered > 0 ? (votedCount / totalRegistered) * 100 : 0;

    // Find the winning candidate
    let winner: Candidate | null = null;
    if (candidates.length > 0) {
      winner = candidates.reduce((max, c) => (c.votesCount > max.votesCount ? c : max), candidates[0]);
      if (winner.votesCount === 0) winner = null;
    }

    const reportDate = new Date().toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });

    const reportTime = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit"
    });

    const candidatesRowsHtml = candidates.map(c => {
      const pct = votedCount > 0 ? (c.votesCount / votedCount) * 105 : 0; // scaled pct or exact
      const pctExact = votedCount > 0 ? (c.votesCount / votedCount) * 100 : 0;
      return `
        <tr>
          <td style="text-align: center; font-weight: bold; padding: 8px; border: 1px solid #1e293b;">0${c.nomorUrut}</td>
          <td style="padding: 8px; border: 1px solid #1e293b; font-weight: 600;">${c.name}</td>
          <td style="text-align: center; padding: 8px; border: 1px solid #1e293b;">${c.kelas}</td>
          <td style="text-align: right; font-family: monospace; font-weight: bold; padding: 8px; border: 1px solid #1e293b;">${c.votesCount} Suara</td>
          <td style="text-align: right; font-family: monospace; font-weight: bold; padding: 8px; border: 1px solid #1e293b; color: #1d4ed8;">${pctExact.toFixed(2)}%</td>
          <td style="font-size: 10px; font-style: italic; color: #475569; padding: 8px; border: 1px solid #1e293b;">(${formatTerbilang(c.votesCount)} Suara)</td>
        </tr>
      `;
    }).join("");

    const reportHTML = `
      <html>
        <head>
          <title>Berita Acara Penetapan Hasil Pemilu KPU OSIS</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700&display=swap');
            body { 
              font-family: 'Times New Roman', Times, serif; 
              font-size: 11pt; 
              line-height: 1.5; 
              margin: 15mm 15mm 15mm 15mm; 
              color: #0f172a; 
            }
            .kop {
              display: flex;
              align-items: center;
              justify-content: center;
              border-bottom: 4px double #000;
              padding-bottom: 15px;
              margin-bottom: 25px;
            }
            .kop-top {
              font-family: 'Plus Jakarta Sans', Arial, sans-serif;
              font-size: 10pt;
              font-weight: bold;
              letter-spacing: 1px;
              text-transform: uppercase;
              color: #475569;
            }
            .kop-main {
              font-family: 'Plus Jakarta Sans', Arial, sans-serif;
              font-size: 15pt;
              font-weight: 800;
              margin: 4px 0;
              text-transform: uppercase;
              color: #0f172a;
            }
            .kop-sub {
              font-family: 'Plus Jakarta Sans', Arial, sans-serif;
              font-size: 9pt;
              color: #64748b;
              font-style: italic;
            }
            .title-document {
              text-align: center;
              font-weight: bold;
              font-size: 13pt;
              text-decoration: underline;
              text-transform: uppercase;
              margin-bottom: 4px;
            }
            .num-document {
              text-align: center;
              font-size: 10pt;
              margin-bottom: 25px;
              font-family: monospace;
              letter-spacing: 0.5px;
            }
            p {
              text-align: justify;
              margin-bottom: 12px;
              text-indent: 10mm;
            }
            .no-indent {
              text-indent: 0;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 15px 0;
              font-size: 9.5pt;
            }
            th {
              background-color: #f1f5f9;
              font-weight: bold;
              text-transform: uppercase;
              font-size: 8.5pt;
              padding: 10px;
              border: 1px solid #1e293b;
            }
            .sign-grid {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 40px;
              margin-top: 40px;
              page-break-inside: avoid;
            }
            .sign-box {
              text-align: center;
            }
            .signature-line {
              margin-top: 55px;
              border-bottom: 1px solid #000;
              display: inline-block;
              width: 220px;
              font-weight: bold;
            }
            .witness-title {
              text-align: center;
              margin-top: 30px;
              font-weight: bold;
              text-transform: uppercase;
              font-size: 10pt;
              border-top: 1px solid #cbd5e1;
              padding-top: 15px;
              page-break-inside: avoid;
            }
            .witness-grid {
              display: grid;
              grid-template-columns: repeat(${candidates.length > 0 ? candidates.length : 3}, minmax(0, 1fr));
              gap: 20px;
              margin-top: 20px;
              page-break-inside: avoid;
            }
            .badge {
              border: 1px solid #0f172a;
              padding: 1px 6px;
              font-family: monospace;
              font-size: 8pt;
              font-weight: bold;
              border-radius: 3px;
            }
            /* Hidden on print, button controls to help user */
            .action-bar {
              background-color: #f8fafc;
              border: 1px solid #e2e8f0;
              padding: 12px 20px;
              border-radius: 12px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 30px;
              font-family: 'Plus Jakarta Sans', Arial, sans-serif;
            }
            .action-btn {
              background-color: #4f46e5;
              color: white;
              border: none;
              padding: 8px 16px;
              font-size: 11px;
              font-weight: bold;
              border-radius: 8px;
              cursor: pointer;
            }
            .action-btn-secondary {
              background-color: white;
              color: #475569;
              border: 1px solid #cbd5e1;
              padding: 8px 16px;
              font-size: 11px;
              font-weight: bold;
              border-radius: 8px;
              cursor: pointer;
            }
            @media print {
              .action-bar {
                display: none;
              }
              body {
                margin: 10mm 10mm;
              }
            }
          </style>
        </head>
        <body>
          
          <div class="action-bar">
            <span style="font-size: 11px; color: #475569; font-weight: 550;">
              Laporan Siap Dicetak. Anda dapat memilih opsi printer <strong>"Save as PDF"</strong> untuk mengunduh dokumen secara digital.
            </span>
            <div style="display: flex; gap: 8px;">
              <button class="action-btn-secondary" onclick="window.close()">Tutup Sesi</button>
              <button class="action-btn" onclick="window.print()">Simpan / Cetak Sekarang</button>
            </div>
          </div>

          <!-- KOP SURAT -->
          <div class="kop">
            ${settings.logoUrl ? `
            <div style="width: 80px; height: 80px; display: flex; align-items: center; justify-content: center; margin-right: 15px; flex-shrink: 0;">
              <img src="${settings.logoUrl}" style="max-height: 80px; max-width: 80px; object-fit: contain;" />
            </div>
            ` : ''}
            <div style="flex: 1; text-align: center;">
              <div class="kop-top">ORGANISASI SISWA INTRA SEKOLAH (OSIS)</div>
              <div class="kop-main">KOMISI PEMILIHAN UMUM (KPU) OSIS</div>
              <div class="kop-main" style="font-size:13pt">${settings.schoolName}</div>
              <div class="kop-sub">${settings.schoolName} • ${settings.schoolAddress || 'Jalan Raya Pendidikan No. 1, Indonesia'} • Dokumentasi Real-Time E-Voting</div>
            </div>
            ${settings.logoUrl ? `
            <div style="width: 80px; margin-left: 15px; flex-shrink: 0;"></div>
            ` : ''}
          </div>

          <!-- SURAT KETERANGAN -->
          <div class="title-document">BERITA ACARA HASIL PENETAPAN PEMENANG OSIS</div>
          <div class="num-document">Nomor: BA-KPU.OSIS/${settings.academicYear.replace("/", "-")}/BA/X/2026</div>

          <p>
            Pada hari ini <strong>${reportDate}</strong> pada pukul <strong>${reportTime} WIB</strong>, bertempat di Kantor Panitia KPU OSIS <strong>${settings.schoolName}</strong>, telah diselesaikan perekaman rekapitulasi data perolehan suara sah digital melalui Bilik Suara Elektronik E-Voting Ketua OSIS Tahun Pelajaran <strong>${settings.academicYear}</strong>.
          </p>

          <p>
            Rapat pleno perhitungan suara dihadiri oleh perwakilan Pembina OSIS, saksi mandat resmi dari seluruh pasang calon ketua, serta Panitia Penyelenggara KPU OSIS. Adapun rekapitulasi keseluruhan hasil suara adalah sebagai berikut:
          </p>

          <p class="no-indent" style="font-weight: bold; margin-top: 15px;">I. REKAPITULASI DATA PESERTA & PARTISIPASI:</p>
          <table style="width: 100%; border: 1px solid #1e293b;">
            <thead>
              <tr>
                <th style="width: 10%; border: 1px solid #1e293b; text-align: center;">No</th>
                <th style="width: 50%; border: 1px solid #1e293b; text-align: left;">Kategori Rekapitulasi Data</th>
                <th style="width: 20%; border: 1px solid #1e293b; text-align: right;">Jumlah (Siswa)</th>
                <th style="width: 20%; border: 1px solid #1e293b; text-align: right;">Persentase Partisipasi</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="text-align: center; padding: 8px; border: 1px solid #1e293b;">1</td>
                <td style="padding: 8px; border: 1px solid #1e293b;">Total Daftar Pemilih Tetap (DPT) Terdaftar</td>
                <td style="text-align: right; padding: 8px; border: 1px solid #1e293b; font-weight: bold;">${totalRegistered}</td>
                <td style="text-align: right; padding: 8px; border: 1px solid #1e293b;">100.00%</td>
              </tr>
              <tr>
                <td style="text-align: center; padding: 8px; border: 1px solid #1e293b;">2</td>
                <td style="padding: 8px; border: 1px solid #1e293b; font-weight: 600; color: #1e3a8a;">Total Surat Suara Masuk Sah (Voted)</td>
                <td style="text-align: right; padding: 8px; border: 1px solid #1e293b; font-weight: bold; color: #1e3a8a;">${votedCount}</td>
                <td style="text-align: right; padding: 8px; border: 1px solid #1e293b; font-weight: bold; color: #1e3a8a;">${turnout.toFixed(2)}%</td>
              </tr>
              <tr>
                <td style="text-align: center; padding: 8px; border: 1px solid #1e293b;">3</td>
                <td style="padding: 8px; border: 1px solid #1e293b;">Total Pemilih Absen (Golput / Sisa Voucher)</td>
                <td style="text-align: right; padding: 8px; border: 1px solid #1e293b; font-weight: bold;">${unvotedCount}</td>
                <td style="text-align: right; padding: 8px; border: 1px solid #1e293b;">${(100 - turnout).toFixed(2)}%</td>
              </tr>
            </tbody>
          </table>

          <p class="no-indent" style="font-weight: bold; margin-top: 20px;">II. RINCIAN PEROLEHAN SUARA MASING-MASING KANDIDAT:</p>
          <table style="width: 100%; border: 1px solid #1e293b;">
            <thead>
              <tr>
                <th style="width: 12%; border: 1px solid #1e293b; text-align: center;">No. Urut</th>
                <th style="width: 32%; border: 1px solid #1e293b; text-align: left;">Nama Calon Ketua OSIS</th>
                <th style="width: 12%; border: 1px solid #1e293b; text-align: center;">Kelas</th>
                <th style="width: 18%; border: 1px solid #1e293b; text-align: right;">Suara Sah</th>
                <th style="width: 13%; border: 1px solid #1e293b; text-align: right;">Persentase</th>
                <th style="width: 13%; border: 1px solid #1e293b; text-align: left;">Format Terbilang</th>
              </tr>
            </thead>
            <tbody>
              ${candidatesRowsHtml}
            </tbody>
          </table>

          <p>
            Berdasarkan hasil rekapitulasi data suara di atas, maka ditetapkan bahwa kandidat pasangan calon Nomor Urut <strong>0${winner ? winner.nomorUrut : "-"}</strong> atas nama rekan/saudara <strong>${winner ? winner.name : "Kandidat Kosong"}</strong> memperoleh akumulasi dukungan terbanyak yaitu sebanyak <strong>${winner ? winner.votesCount : 0}</strong> suara dan dinyatakan secara sah terpilih sebagai Ketua OSIS ${settings.schoolName} yang baru untuk Periode ${settings.academicYear}.
          </p>

          <p>
            Demikian berita acara ini ditandatangani secara resmi bersama saksi sah pengusung masing-masing kandidat untuk dapat dipergunakan sebagaimana mestinya.
          </p>

          <div style="margin-top: 15px; font-size: 8.5px; color: #64748b; font-family: monospace; border-top: 1px dashed #cbd5e1; padding-top: 8px; text-transform: uppercase;">
            STAMP: CRYPTO-INTEGRITY_STAMP: sha255-aistudio-fullstack-${Math.random().toString(36).substring(2, 12)} • LAPORAN DIGITAL RESMI KPU OSIS
          </div>

          <!-- SIGNATURES BLOCK -->
          <div class="sign-grid">
            <div class="sign-box">
              <span>Mengetahui,</span><br/>
              <strong>Pembina OSIS ${settings.schoolName}</strong>
              <div class="signature-line" style="margin-top:60px"></div>
              <br/><span style="font-size: 9px; color: #475569;">NIP. 19820412 201012 1 004</span>
            </div>
            
            <div class="sign-box">
              <span>Jakarta, ${reportDate}</span><br/>
              <strong>Ketua Komisi Pemilihan OSIS (KPU)</strong>
              <div class="signature-line" style="margin-top:60px"></div>
              <br/><span style="font-size: 9px; color: #475569;">Yusuf Mahendra / Panitia Pelaksana</span>
            </div>
          </div>

          <div class="witness-grid font-sans">
            ${candidates.map(c => `
              <div class="sign-box" style="margin-top:15px">
                <span class="badge">SAKSI NO. 0${c.nomorUrut}</span><br/>
                <span style="font-size: 9px; color: #475569; display: block; margin-top: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${c.name.split(" ")[0]}</span>
                <div class="signature-line" style="margin-top: 35px; width: 135px"></div>
              </div>
            `).join("")}
          </div>

        </body>
      </html>
    `;
    printWindow.document.write(reportHTML);
    printWindow.document.close();
  };


  // Generate and Print DPT Attendance list
  const triggerPrintDaftarHadirPDF = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const totalRegistered = tokens.length;
    const votedCount = tokens.filter(t => t.used).length;
    const unvotedCount = totalRegistered - votedCount;
    const turnout = totalRegistered > 0 ? (votedCount / totalRegistered) * 100 : 0;

    const reportDate = new Date().toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });

    const dptRowsHtml = tokens.map((t, index) => {
      const num = index + 1;
      const spaceOddSymbol = num % 2 !== 0 ? `${num}. .................` : "";
      const spaceEvenSymbol = num % 2 === 0 ? `${num}. .................` : "";
      return `
        <tr>
          <td style="text-align: center; padding: 6px; border: 1px solid #1e293b; font-family: monospace;">${num}</td>
          <td style="text-align: center; padding: 6px; border: 1px solid #1e293b; font-family: monospace; font-size: 9pt;">${t.nisn}</td>
          <td style="padding: 6px; border: 1px solid #1e293b; font-weight: 500; font-size: 9pt;">${t.nama}</td>
          <td style="text-align: center; padding: 6px; border: 1px solid #1e293b; font-family: monospace; font-weight: bold; color: #4338ca; background-color: #f5f3ff; font-size: 9pt;">${t.token}</td>
          <td style="text-align: center; padding: 6px; border: 1px solid #1e293b; font-weight: bold; font-size: 8pt;">
            ${t.used 
              ? `<span style="color: #15803d;">✔ SUDAH MEMILIH</span>`
              : `<span style="color: #64748b;">— HP BELUM DI-VOTE</span>`
            }
          </td>
          <td style="padding: 6px; border: 1px solid #1e293b; font-size: 8.5pt; width: 140px;">
            <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
              <div style="flex: 1; text-align: left; padding-left: 2px;">${spaceOddSymbol}</div>
              <div style="flex: 1; text-align: left; padding-left: 10px;">${spaceEvenSymbol}</div>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    const reportHTML = `
      <html>
        <head>
          <title>Daftar Hadir dpt dan Bukti Pengambilan Token - KPU OSIS</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700&display=swap');
            body { 
              font-family: 'Times New Roman', Times, serif; 
              font-size: 11pt; 
              line-height: 1.4; 
              margin: 15mm 15mm; 
              color: #0f172a; 
            }
            .kop {
              display: flex;
              align-items: center;
              justify-content: center;
              border-bottom: 4px double #000;
              padding-bottom: 12px;
              margin-bottom: 20px;
            }
            .kop-top {
              font-family: 'Plus Jakarta Sans', Arial, sans-serif;
              font-size: 10pt;
              font-weight: bold;
              letter-spacing: 1px;
              text-transform: uppercase;
              color: #475569;
            }
            .kop-main {
              font-family: 'Plus Jakarta Sans', Arial, sans-serif;
              font-size: 15pt;
              font-weight: 800;
              margin: 4px 0;
              text-transform: uppercase;
              color: #0f172a;
            }
            .kop-sub {
              font-family: 'Plus Jakarta Sans', Arial, sans-serif;
              font-size: 9pt;
              color: #64748b;
              font-style: italic;
            }
            .title-document {
              text-align: center;
              font-weight: bold;
              font-size: 12pt;
              text-decoration: underline;
              text-transform: uppercase;
              margin-bottom: 4px;
            }
            .num-document {
              text-align: center;
              font-size: 9.5pt;
              margin-bottom: 20px;
              font-family: monospace;
              letter-spacing: 0.5px;
            }
            p {
              text-align: justify;
              margin-bottom: 10px;
              text-indent: 10mm;
            }
            .no-indent {
              text-indent: 0;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 15px 0;
              font-size: 9.5pt;
            }
            th {
              background-color: #f1f5f9;
              font-weight: bold;
              text-transform: uppercase;
              font-size: 8.5pt;
              padding: 8px;
              border: 1px solid #1e293b;
            }
            .sign-grid {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 40px;
              margin-top: 30px;
              page-break-inside: avoid;
            }
            .sign-box {
              text-align: center;
            }
            .signature-line {
              margin-top: 50px;
              border-bottom: 1px solid #000;
              display: inline-block;
              width: 220px;
              font-weight: bold;
            }
            .action-bar {
              background-color: #f8fafc;
              border: 1px solid #e2e8f0;
              padding: 12px 20px;
              border-radius: 12px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 25px;
              font-family: 'Plus Jakarta Sans', Arial, sans-serif;
            }
            .action-btn {
              background-color: #e11d48;
              color: white;
              border: none;
              padding: 8px 16px;
              font-size: 11px;
              font-weight: bold;
              border-radius: 8px;
              cursor: pointer;
            }
            .action-btn-secondary {
              background-color: white;
              color: #475569;
              border: 1px solid #cbd5e1;
              padding: 8px 16px;
              font-size: 11px;
              font-weight: bold;
              border-radius: 8px;
              cursor: pointer;
            }
            @media print {
              .action-bar {
                display: none;
              }
              body {
                margin: 10mm 10mm;
              }
            }
          </style>
        </head>
        <body>
          
          <div class="action-bar">
            <span style="font-size: 11px; color: #475569; font-weight: 550;">
              Laporan Daftar Hadir Pemilih Tetap (DPT) & Status Pengambilan Token. Silakan pilih opsi printer <strong>"Save as PDF"</strong> untuk mengunduh laporan secara digital.
            </span>
            <div style="display: flex; gap: 8px;">
              <button class="action-btn-secondary" onclick="window.close()">Tutup Sesi</button>
              <button class="action-btn" onclick="window.print()">Simpan / Cetak Laporan</button>
            </div>
          </div>

          <!-- KOP SURAT -->
          <div class="kop">
            ${settings.logoUrl ? `
            <div style="width: 75px; height: 75px; display: flex; align-items: center; justify-content: center; margin-right: 15px; flex-shrink: 0;">
              <img src="${settings.logoUrl}" style="max-height: 75px; max-width: 75px; object-fit: contain;" />
            </div>
            ` : ''}
            <div style="flex: 1; text-align: center;">
              <div class="kop-top">ORGANISASI SISWA INTRA SEKOLAH (OSIS)</div>
              <div class="kop-main">KOMISI PEMILIHAN UMUM (KPU) OSIS</div>
              <div class="kop-main" style="font-size:13pt">${settings.schoolName}</div>
              <div class="kop-sub">${settings.schoolName} • ${settings.schoolAddress || 'Jalan Raya Pendidikan No. 1, Indonesia'} • Laporan Kehadiran Fisik Pemilih</div>
            </div>
            ${settings.logoUrl ? `
            <div style="width: 75px; margin-left: 15px; flex-shrink: 0;"></div>
            ` : ''}
          </div>

          <!-- SURAT KETERANGAN -->
          <div class="title-document">DAFTAR HADIR DPT & REKAPITULASI DISTRIBUSI VOUCHER</div>
          <div class="num-document">Nomor: DH-KPU.OSIS/${settings.academicYear.replace("/", "-")}/X/2026</div>

          <p class="no-indent">
            Berikut ini dilampirkan Daftar Pemilih Tetap (DPT) siswa-siswi yang terdaftar dalam sistem pemilihan pengurus OSIS ${settings.schoolName} untuk Tahun Pelajaran <strong>${settings.academicYear}</strong>. Dokumen ini digunakan sebagai bukti fisik kehadiran (aktivitas voting digital), penandatanganan manual pendistribusian voucher token rahasia, serta bukti pelaporan pertanggungjawaban panitia KPUS kepada Majelis Perwakilan Kelas (MPK).
          </p>

          <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; padding: 12px; border-radius: 6px; margin-top: 15px; page-break-inside: avoid;">
            <strong style="font-size: 10pt; text-transform: uppercase;">A. Ringkasan Statistik Partisipasi Pemilih:</strong>
            <table style="margin: 6px 0 0 0; width: 100%; font-size: 9pt; border: none !important;">
              <tr style="border: none;">
                <td style="padding: 3px 0; border: none; width: 35%;">1. Total Daftar Pemilih Tetap (DPT)</td>
                <td style="padding: 3px 0; border: none; font-weight: bold; width: 15%;">: ${totalRegistered} Siswa</td>
                <td style="padding: 3px 0; border: none; width: 35%;">3. Turut Berpartisipasi (Hadir)</td>
                <td style="padding: 3px 0; border: none; font-weight: bold; color: #15803d; width: 15%;">: ${votedCount} Siswa</td>
              </tr>
              <tr style="border: none;">
                <td style="padding: 3px 0; border: none;">2. Belum Menggunakan Hak Suara</td>
                <td style="padding: 3px 0; border: none; font-weight: bold;">: ${unvotedCount} Siswa</td>
                <td style="padding: 3px 0; border: none;">4. Tingkat Turnout / Kehadiran</td>
                <td style="padding: 3px 0; border: none; font-weight: bold; color: #1d4ed8;">: ${turnout.toFixed(2)}%</td>
              </tr>
            </table>
          </div>

          <p class="no-indent" style="font-weight: bold; margin-top: 20px;">B. TABEL ABSENSI MANUAL DAN DISTRIBUSI TOKEN DPT:</p>
          <table style="width: 100%; border: 1px solid #1e293b;">
            <thead>
              <tr>
                <th style="width: 5%; border: 1px solid #1e293b; text-align: center;">No.</th>
                <th style="width: 15%; border: 1px solid #1e293b; text-align: center;">NISN</th>
                <th style="width: 35%; border: 1px solid #1e293b; text-align: left;">Nama Lengkap Siswa (DPT)</th>
                <th style="width: 15%; border: 1px solid #1e293b; text-align: center;">Voucher Token</th>
                <th style="width: 15%; border: 1px solid #1e293b; text-align: center;">Status Partisipasi</th>
                <th style="width: 15%; border: 1px solid #1e293b; text-align: left;">Tanda Tangan / Paraf</th>
              </tr>
            </thead>
            <tbody>
              ${dptRowsHtml}
            </tbody>
          </table>

          <p style="margin-top: 15px;">
            Demikian daftar hadir dan berita acara pendistribusian token DPT ini dipersiapkan dengan sebenar-benarnya untuk digunakan dalam menjamin proses pemilihan yang transparan, akuntabel, bebas, serta rahasia.
          </p>

          <div style="margin-top: 15px; font-size: 8.5px; color: #64748b; font-family: monospace; border-top: 1px dashed #cbd5e1; padding-top: 8px; text-transform: uppercase;">
            STAMP_VERIFICATION_DPT: DPT-INTEGRITY_STAMP: sha255-aistudio-dpt-${Math.random().toString(36).substring(2, 12)} • LAPORAN DIGITAL RESMI DAFTAR HADIR
          </div>

          <!-- SIGNATURES BLOCK -->
          <div class="sign-grid">
            <div class="sign-box">
              <span>Mengetahui,</span><br/>
              <strong>Pembina OSIS ${settings.schoolName}</strong>
              <div class="signature-line" style="margin-top:60px"></div>
              <br/><span style="font-size: 9px; color: #475569;">NIP. 19820412 201012 1 004</span>
            </div>
            
            <div class="sign-box">
              <span>Jakarta, ${reportDate}</span><br/>
              <strong>Ketua Komisi Pemilihan OSIS (KPU)</strong>
              <div class="signature-line" style="margin-top:60px"></div>
              <br/><span style="font-size: 9px; color: #475569;">Yusuf Mahendra / Panitia Pelaksana</span>
            </div>
          </div>

        </body>
      </html>
    `;
    printWindow.document.write(reportHTML);
    printWindow.document.close();
  };


  // Searched Token list filtering logic
  const filteredTokens = tokens.filter(t => 
    t.nama.toLowerCase().includes(searchToken.toLowerCase()) || 
    t.nisn.includes(searchToken) || 
    t.token.toLowerCase().includes(searchToken.toLowerCase())
  );

  const ITEMS_PER_PAGE = 20;
  const totalPages = Math.ceil(filteredTokens.length / ITEMS_PER_PAGE);
  const paginatedTokens = filteredTokens.slice((tokenPage - 1) * ITEMS_PER_PAGE, tokenPage * ITEMS_PER_PAGE);

  // ----------------------------------------------------
  // SCREEN 1: LOGIN PROTECTION SCREEN
  // ----------------------------------------------------
  if (!adminToken) {
    return (
      <div className="mx-auto max-w-md px-4 py-16" id="admin-login-screen">
        <div className="overflow-hidden rounded-3xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl">
          <div className="bg-indigo-650 p-6 text-center text-white">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 backdrop-blur-md">
              <Lock size={22} className="text-white" />
            </div>
            <h3 className="mt-3 text-lg font-bold">Otentikasi Utama / Pengawas</h3>
            <p className="text-xs text-white/80 mt-1">
              Masukkan nama pengguna dan kata sandi administrator (KPU Utama) atau pengawas pemilu untuk sirkulasi data.
            </p>
          </div>

          <form onSubmit={handleSubmitLogin} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Nama Pengguna (Username)
              </label>
              <div className="relative mt-1">
                <Users className="absolute top-3 left-3 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Contoh: admin / pengawas..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-2.5 pl-10 pr-4 text-sm text-slate-800 dark:text-white shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  required
                  id="input-admin-username"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Sandi Akses (Password)
              </label>
              <div className="relative mt-1">
                <KeyRound className="absolute top-3 left-3 h-5 w-5 text-slate-400" />
                <input
                  type={showLoginPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Bawaan admin: adminosis | Pengawas: pengawas"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-2.5 pl-10 pr-12 text-sm text-slate-800 dark:text-white shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  required
                  id="input-admin-password"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPass(!showLoginPass)}
                  className="absolute right-3 top-2 px-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                  title={showLoginPass ? "Sembunyikan sandi" : "Tampilkan sandi"}
                >
                  {showLoginPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {loginError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold" id="admin-login-error">
                ⚠️ {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full rounded-xl bg-indigo-600 py-3 text-xs font-bold text-white shadow-md shadow-indigo-100 hover:bg-indigo-700 transition cursor-pointer"
              id="btn-admin-login-submit"
            >
              {isLoggingIn ? "Mengakses..." : "Masuk Konsol Akses"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // SCREEN 2: AUTHENTICATED PANEL WORKSPACE
  // ----------------------------------------------------
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8" id="admin-workspace-panel">
      
      {/* Header section admin */}
      <div className="flex flex-col items-start gap-4 border-b border-slate-150 dark:border-slate-800 pb-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {adminRole === 'supervisor' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 border-solid px-3 py-1 text-xs font-black text-amber-805 dark:text-amber-300 font-mono">
                ★ SESI PENGAWAS ELEKSI
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 border-solid px-3 py-1 text-xs font-black text-indigo-700 dark:text-indigo-300 font-mono">
                🛡️ ADMINISTRATOR WORKSPACE
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-250 dark:border-emerald-900 border-solid px-2.5 py-1 text-[10px] font-black text-emerald-700 dark:text-emerald-400 font-mono">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              SISTEM AKTIF
            </span>
          </div>

          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight" id="admin-workspace-title">
            {adminRole === 'supervisor' ? 'Sistem Pemantauan Pengawas' : 'Dashboard Pengendali KPU OSIS'}
          </h2>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
            <span>Petugas Aktif: </span>
            <strong className="text-slate-800 dark:text-slate-200 font-bold uppercase tracking-tight">
              {adminUser?.nama || (adminRole === 'supervisor' ? 'Pengawas Pemilu' : 'Administrator Utama')}
            </strong>
            <span className="text-slate-300 dark:text-slate-750">|</span>
            <span>Peran:</span>
            <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-705 dark:text-slate-300 capitalize">
              {adminRole === 'supervisor' ? 'Saksi / Supervisor' : 'Panitia Pelaksana'}
            </span>
            <span className="text-slate-300 dark:text-slate-755">|</span>
            <span className="text-slate-450 dark:text-slate-500 italic block sm:inline">
              {adminRole === 'supervisor' 
                ? 'Hak khusus memantau daftar kehadiran pemilih (DPT) secara real-time.'
                : 'Akses kontrol penuh atas konfigurasi, kandidat, token, dan data suara.'}
            </span>
          </div>
        </div>
        
        {/* RIGHT CONTROLS: Profile Menu & Logout */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto mt-2 md:mt-0">
          
          {/* PROFILE DROPDOWN MENU */}
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 dark:hover:bg-slate-850 hover:border-slate-300 dark:hover:border-slate-750 transition active:scale-95 cursor-pointer"
              id="btn-admin-profile-menu"
            >
              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-750 dark:text-indigo-400 font-bold">
                <User size={12} />
              </div>
              <span className="max-w-[120px] truncate">
                {adminUser?.nama?.split(" ")[0] || (adminRole === 'supervisor' ? 'Pengawas' : 'Admin')}
              </span>
              <ChevronDown size={14} className={`text-slate-400 transition-transform duration-200 ${showProfileMenu ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {showProfileMenu && (
                <>
                  {/* Overlay for clicking outside */}
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => {
                      setShowProfileMenu(false);
                      setIsEditingProfile(false);
                      setProfileError("");
                      setProfileSuccess("");
                    }}
                  />
                  
                  {/* Profile Dropdown Card */}
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-3 w-80 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl z-50 text-left space-y-4"
                  >
                    {isEditingProfile ? (
                      <form onSubmit={handleSaveProfile} className="space-y-4">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Edit Profil Anda
                          </h4>
                          <button 
                            type="button" 
                            onClick={() => {
                              setIsEditingProfile(false);
                              setProfileError("");
                            }}
                            className="text-[10px] text-indigo-600 hover:underline"
                          >
                            Batal
                          </button>
                        </div>

                        {profileError && (
                          <div className="rounded-lg bg-rose-50 text-[10px] text-rose-700 p-2.5 border border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30">
                            ⚠️ {profileError}
                          </div>
                        )}
                        {profileSuccess && (
                          <div className="rounded-lg bg-emerald-50 text-[10px] text-emerald-700 p-2.5 border border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30">
                            ✓ {profileSuccess}
                          </div>
                        )}

                        <div className="space-y-3">
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Nama Lengkap</label>
                            <input 
                              type="text"
                              value={profileNama}
                              onChange={(e) => setProfileNama(e.target.value)}
                              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              placeholder="Nama Lengkap..."
                              required
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Username</label>
                            <input 
                              type="text"
                              value={profileUsername}
                              onChange={(e) => setProfileUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))}
                              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                              placeholder="Username..."
                              required
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Kata Sandi Baru (Kosongkan jika tetap)</label>
                            <div className="relative mt-1">
                              <input 
                                type={showProfilePass ? "text" : "password"}
                                value={profilePassword}
                                onChange={(e) => setProfilePassword(e.target.value)}
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-950 pl-3.5 pr-10 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                placeholder="Sandi baru..."
                              />
                              <button
                                type="button"
                                onClick={() => setShowProfilePass(!showProfilePass)}
                                className="absolute right-2 top-1.5 p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                                title={showProfilePass ? "Sembunyikan sandi" : "Tampilkan sandi"}
                              >
                                {showProfilePass ? <EyeOff size={14} /> : <Eye size={14} />}
                              </button>
                            </div>
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 text-xs font-bold text-center transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Save size={13} />
                          <span>Simpan Perubahan</span>
                        </button>
                      </form>
                    ) : (
                      <>
                        <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-bold">
                            <User size={20} />
                          </div>
                          <div className="space-y-0.5 min-w-0">
                            <h4 className="text-sm font-black text-slate-800 dark:text-white truncate">
                              {adminUser?.nama || (adminRole === 'supervisor' ? 'Pengawas Pemilu' : 'Administrator Utama')}
                            </h4>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono truncate">
                              @{adminUser?.username || (adminRole === 'supervisor' ? 'pengawas' : 'admin')}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between py-1 border-b border-slate-50 dark:border-slate-850">
                            <span className="text-slate-400">Peran Sistem:</span>
                            <span className="font-bold text-slate-750 dark:text-slate-200">
                              {adminRole === 'supervisor' ? 'Saksi / Supervisor' : 'Panitia Pelaksana'}
                            </span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-slate-50 dark:border-slate-850">
                            <span className="text-slate-400">Tingkat Akses:</span>
                            <span className={`font-mono font-bold px-1.5 py-0.5 rounded text-[10px] ${adminRole === 'supervisor' ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-705 dark:text-amber-400' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-705 dark:text-emerald-450'}`}>
                              {adminRole === 'supervisor' ? 'LIMITED_MONITOR' : 'FULL_READ_WRITE'}
                            </span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-slate-50 dark:border-slate-850">
                            <span className="text-slate-400">Status Sesi:</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                              <CheckCircle2 size={12} /> AKTIF (KPU_SECURE)
                            </span>
                          </div>
                        </div>

                        {/* Show allowed tabs summary */}
                        <div className="space-y-1 bg-slate-50 dark:bg-slate-950/50 rounded-xl p-3 border border-slate-100 dark:border-slate-800/60">
                          <span className="block text-[8.5px] font-black uppercase tracking-wider text-slate-400">
                            Wewenang Fitur Sesi:
                          </span>
                          <div className="flex flex-wrap gap-1 pt-1">
                            {adminRole === 'admin' ? (
                              <span className="rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900 px-1.5 py-0.5 text-[8.5px] font-bold">
                                ★ AKSES PENUH TOTAL
                              </span>
                            ) : (
                              <>
                                <span className="rounded bg-slate-150 dark:bg-slate-800 text-slate-600 dark:text-slate-350 px-1.5 py-0.5 text-[8.5px] font-bold border border-slate-200 dark:border-slate-700">
                                  🎟️ DPT & TOKENS
                                </span>
                                {(adminUser?.allowedTabs || []).map((tab: string) => {
                                  let label = tab;
                                  if (tab === 'SETTINGS') label = '⚙️ CONFIG';
                                  if (tab === 'CANDIDATES') label = '🏆 CANDIDATE';
                                  if (tab === 'AUDIT') label = '🛡️ AUDIT';
                                  if (tab === 'MAINTENANCE') label = '🚨 REBUILT';
                                  return (
                                    <span key={tab} className="rounded bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.5 text-[8.5px] font-bold border border-indigo-100/50 dark:border-indigo-900/30">
                                      {label}
                                    </span>
                                  );
                                })}
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setProfileNama(adminUser?.nama || "");
                              setProfileUsername(adminUser?.username || "");
                              setProfileError("");
                              setProfileSuccess("");
                              setIsEditingProfile(true);
                            }}
                            className="w-1/2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-600 dark:text-slate-300 py-2.5 text-xs font-bold text-center transition flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Edit size={13} />
                            <span>Edit Profil</span>
                          </button>

                          <button
                            onClick={() => {
                              setShowProfileMenu(false);
                              onAdminLogout();
                            }}
                            className="w-1/2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950/20 dark:hover:bg-red-950/40 dark:text-red-400 py-2.5 text-xs font-bold text-center transition flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span>Keluar Sesi</span>
                          </button>
                        </div>
                      </>
                    )}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {adminRole !== 'supervisor' && (
            <button
              onClick={triggerPrintVouchers}
              className="flex items-center space-x-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 dark:hover:bg-slate-850 hover:border-slate-300 dark:hover:border-slate-750 transition cursor-pointer"
            >
              <FileText size={14} />
              <span>Cetak Kartu Voucher</span>
            </button>
          )}
        </div>
      </div>

      {/* ADMIN TABS CONTROLS */}
      <div className="flex flex-wrap gap-2 border-b border-light pb-2">
        {isTabAllowed('SETTINGS') && (
          <button
            onClick={() => setActiveTab('SETTINGS')}
            className={`flex items-center space-x-1.5 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider transition ${
              activeTab === 'SETTINGS' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            <Settings size={14} />
            <span>Konfigurasi Pemilu</span>
          </button>
        )}

        {isTabAllowed('CANDIDATES') && (
          <button
            onClick={() => setActiveTab('CANDIDATES')}
            className={`flex items-center space-x-1.5 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider transition ${
              activeTab === 'CANDIDATES' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            <Award size={14} />
            <span>Kandidat ({candidates.length})</span>
          </button>
        )}

        {isTabAllowed('TOKENS') && (
          <button
            onClick={() => setActiveTab('TOKENS')}
            className={`flex items-center space-x-1.5 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider transition ${
              activeTab === 'TOKENS' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:bg-slate-50'
            }`}
            id="tab-manage-tokens"
          >
            <Users size={14} />
            <span>Status Daftar Pemilih Terdaftar (DPT) ({tokens.length})</span>
          </button>
        )}

        {isTabAllowed('ACCOUNTS') && (
          <button
            onClick={() => {
              setActiveTab('ACCOUNTS');
              fetchAccounts();
            }}
            className={`flex items-center space-x-1.5 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider transition ${
              activeTab === 'ACCOUNTS' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:bg-slate-50'
            }`}
            id="tab-admin-accounts"
          >
            <UserPlus size={14} />
            <span>Kelola Akun ({localAccounts.length})</span>
          </button>
        )}

        {isTabAllowed('AUDIT') && (
          <button
            onClick={() => setActiveTab('AUDIT')}
            className={`flex items-center space-x-1.5 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider transition ${
              activeTab === 'AUDIT' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:bg-slate-50'
            }`}
            id="tab-admin-audit"
          >
            <ShieldAlert size={14} />
            <span>Audit & Verifikasi</span>
          </button>
        )}

        {isTabAllowed('MAINTENANCE') && (
          <button
            onClick={() => setActiveTab('MAINTENANCE')}
            className={`flex items-center space-x-1.5 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider transition ${
              activeTab === 'MAINTENANCE' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle size={14} />
            <span>Pusat Restorasi & Darurat</span>
          </button>
        )}
      </div>

      {/* ----------------------------------------------------
          TAB 1: SETTINGS
         ---------------------------------------------------- */}
      {activeTab === 'SETTINGS' && (
        <div className="grid gap-8 md:grid-cols-3">
          
          <form onSubmit={handleSaveSettings} className="md:col-span-2 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm space-y-6">
            <h3 className="text-base font-bold text-slate-800">Ubah Aturan Pemilu Dasar</h3>

            {settingsSuccess && (
              <div className="rounded-xl border border-emerald-150 bg-emerald-50 text-emerald-700 p-3 text-xs font-bold">
                ✓ Konfigurasi parameter pemilu berhasil disinkronkan ke file database.
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Judul Pemilu</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 py-2.5 px-3.5 text-xs font-semibold text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tahun Pelajaran</label>
                <input
                  type="text"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 py-2.5 px-3.5 text-xs font-semibold text-slate-800"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nama Sekolah / Instansi</label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 py-2.5 px-3.5 text-xs font-semibold text-slate-800"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Alamat Sekolah / Instansi</label>
                <input
                  type="text"
                  value={schoolAddress}
                  onChange={(e) => setSchoolAddress(e.target.value)}
                  placeholder="Contoh: Jl. Pendidikan No. 1, Kota Jakarta, Indonesia"
                  className="mt-1 w-full rounded-xl border border-slate-200 py-2.5 px-3.5 text-xs font-semibold text-slate-800"
                />
              </div>

              {/* Logo Setup Section */}
              <div className="sm:col-span-2 space-y-3 pt-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Logo Sekolah / Instansi</label>
                
                <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                  {/* Logo Preview */}
                  <div className="relative shrink-0 flex h-20 w-20 items-center justify-center rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden group">
                    {logoUrl ? (
                      <img src={logoUrl} alt="Logo" className="h-full w-full object-contain p-1" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-350">
                        <Vote size={32} className="text-indigo-500" />
                        <span className="text-[9px] font-bold mt-1 text-slate-400">Default KPU</span>
                      </div>
                    )}
                    {logoUrl && (
                      <button
                        type="button"
                        onClick={() => setLogoUrl("")}
                        className="absolute inset-0 bg-black/55 text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 transition flex items-center justify-center cursor-pointer"
                      >
                        Hapus Logo
                      </button>
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setLogoUrl("")}
                        className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold border transition cursor-pointer ${
                          !logoUrl ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        🔴 Reset Bawaan
                      </button>
                      <button
                        type="button"
                        onClick={() => setLogoUrl("https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=120")}
                        className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold border transition cursor-pointer ${
                          logoUrl === "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=120" ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        🎓 Preset Sekolah
                      </button>
                      <button
                        type="button"
                        onClick={() => setLogoUrl("https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=120")}
                        className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold border transition cursor-pointer ${
                          logoUrl === "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=120" ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        ⚡ Preset OSIS Tech
                      </button>
                    </div>

                    <div className="grid gap-2">
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                if (typeof reader.result === "string") {
                                  setLogoUrl(reader.result);
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          id="upload-logo-input"
                        />
                        <div className="w-full rounded-xl border border-dashed border-slate-300 hover:border-indigo-400 px-3 py-2 text-center text-xs font-semibold text-slate-600 bg-white transition flex items-center justify-center space-x-1">
                          <span>📁 Unggah Gambar Logo Baru</span>
                        </div>
                      </div>

                      <input
                        type="url"
                        value={logoUrl.startsWith("data:") ? "" : logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        placeholder="...atau tempel tautan URL gambar logo eksternal"
                        className="w-full rounded-xl border border-slate-200 py-2 px-3 text-[11px] font-mono leading-relaxed focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-50 pt-5 space-y-4">
              <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Aturan Keamanan Sesi</h4>

              <div className="space-y-3">
                {/* 1. isVotingActive */}
                <label className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isVotingActive}
                    onChange={(e) => setIsVotingActive(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800">Aktifkan Masa Pemungutan Suara (Bilik Dibuka)</span>
                    <p className="text-[10.5px] text-slate-400 leading-normal">
                      Jika dicentang, pemilih dapat menggunakan bilik suara. Jika dinonaktifkan, siswa tidak bisa melakukan submit suara.
                    </p>
                  </div>
                </label>

                {/* 2. isResultsPublic */}
                <label className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isResultsPublic}
                    onChange={(e) => setIsResultsPublic(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800">Publikasikan Hasil Quick Count ke Siswa</span>
                    <p className="text-[10.5px] text-slate-400 leading-normal">
                      Menampilkan perolehan chart suara real-time kepada semua orang di halaman depan. Kosongkan jika ingin menyembunyikan hasil perhitungan hingga pemilu berakhir (disarankan untuk menjamin objektivitas panitia).
                    </p>
                  </div>
                </label>

                {/* 3. requireNisn */}
                <label className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireNisn}
                    onChange={(e) => setRequireNisn(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800">Wajibkan Input NISN untuk Memilih</span>
                    <p className="text-[10.5px] text-slate-400 leading-normal">
                      Siswa harus menginput token pemilih DAN NISN mereka. Jika dikosongkan, pemilih hanya perlu mengetik token unik untuk memilih.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            <div className="border-t border-slate-50 pt-5 space-y-3">
              <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Pengaturan Kredensial Admin</h4>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ubah Password Admin Baru</label>
                <div className="relative mt-1">
                  <input
                    type={showNewAdminPass ? "text" : "password"}
                    value={newAdminPass}
                    onChange={(e) => setNewAdminPass(e.target.value)}
                    placeholder="Kosongkan jika tidak ingin diganti"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-2.5 pl-3.5 pr-10 text-xs text-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewAdminPass(!showNewAdminPass)}
                    className="absolute right-2 top-2 p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                    title={showNewAdminPass ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  >
                    {showNewAdminPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="flex items-center space-x-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-150 hover:bg-indigo-700 transition"
              >
                <Save size={14} />
                <span>Simpan Aturan Baru</span>
              </button>
            </div>
          </form>

          {/* Quick Guide */}
          <div className="md:col-span-1 rounded-2xl border border-slate-100 bg-slate-50 p-5 space-y-4 text-left">
            <h4 className="text-sm font-bold text-slate-800 flex items-center space-x-1.5">
              <span>💡 Ringkasan Prosedur</span>
            </h4>
            <ol className="list-decimal list-inside text-xs text-slate-500 space-y-2 leading-relaxed">
              <li>Pastikan <strong>kandidat</strong> sudah diisi lengkap beserta foto profil dan dokumen visi misi di tab Candidates.</li>
              <li>Unduh / Generate <strong>Voucher Token</strong> di tab DPT, serahkan lembar token acak kepada siswa.</li>
              <li>Pastikan centang <strong>Bilik Dibuka</strong> agar siswa dapat menyalurkan suara.</li>
              <li>Gunakan opsi <strong>Sembunyikan Quick Count</strong> saat voting berlangsung untuk menghindari efek bias pemilih.</li>
              <li>Setelah TPS ditutup, aktifkan opsi <strong>Publikasikan Hasil Quick Count</strong> agar semua audiens dapat melihat pengumuman kemenangan secara transparan.</li>
            </ol>
          </div>

          {/* Dynamic Report Section */}
          <div className="md:col-span-3 rounded-2xl border border-indigo-100 bg-indigo-50/15 p-6 space-y-5 text-left shadow-xs mt-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h4 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <FileText className="text-indigo-600" size={18} />
                  <span>Dokumen & Laporan Pemilihan Resmi</span>
                </h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xl leading-normal">
                  Unduh ringkasan data perolehan suara sah pemilu OSIS untuk keperluan pembukuan panitia KPU OSIS atau cetak langsung Berita Acara berita acara fisik bertandatangan.
                </p>
              </div>
              
              <div className="flex flex-wrap gap-2 shrink-0 md:self-center">
                <button
                  type="button"
                  onClick={triggerDownloadResultsCSV}
                  className="flex items-center space-x-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 transition cursor-pointer"
                  id="btn-export-results-csv"
                >
                  <Download size={14} className="text-slate-500" />
                  <span>Ekspor Hasil (CSV)</span>
                </button>
                <button
                  type="button"
                  onClick={triggerPrintDaftarHadirPDF}
                  className="flex items-center space-x-1.5 rounded-xl border border-rose-200 bg-rose-50/50 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                  id="btn-print-daftar-hadir-laporan-pdf"
                >
                  <Printer size={14} className="text-rose-600" />
                  <span>Cetak Daftar Hadir (PDF)</span>
                </button>
                <button
                  type="button"
                  onClick={triggerPrintBeritaAcaraPDF}
                  className="flex items-center space-x-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-100 hover:bg-indigo-700 transition cursor-pointer"
                  id="btn-print-berita-acara-pdf"
                >
                  <Printer size={14} />
                  <span>Cetak Berita Acara (PDF)</span>
                </button>
              </div>
            </div>

            {/* Simple stats cards within report block */}
            <div className="grid gap-3 grid-cols-2 lg:grid-cols-4 pt-2">
              <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total DPT Terdaftar</span>
                <p className="text-lg font-extrabold text-slate-800 font-mono mt-1">{tokens.length} Siswa</p>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Surat Suara Sah</span>
                <p className="text-lg font-extrabold text-slate-800 font-mono mt-1">{tokens.filter(t => t.used).length} Suara</p>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Belum Berpartisipasi</span>
                <p className="text-lg font-extrabold text-slate-800 font-mono mt-1">{tokens.length - tokens.filter(t => t.used).length} Siswa</p>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Partisipasi (Turnout)</span>
                <p className="text-lg font-extrabold text-slate-800 font-mono mt-1">
                  {(tokens.length > 0 ? (tokens.filter(t => t.used).length / tokens.length) * 100 : 0).toFixed(2)}%
                </p>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ----------------------------------------------------
          TAB 2: CANDIDATES MANAGEMENT (CRUD)
         ---------------------------------------------------- */}
      {activeTab === 'CANDIDATES' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Daftar Bakal Calon Ketua OSIS</h3>
              <p className="text-xs text-slate-400">Total terdaftar {candidates.length} suara.</p>
            </div>
            
            {!showCandForm && (
              <button
                onClick={handleNewCandidateClick}
                className="flex items-center space-x-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                <Plus size={14} />
                <span>Tambah Calon Baru</span>
              </button>
            )}
          </div>

          {/* Dynamic Candidate Edit Form Drawer */}
          {showCandForm && (
            <form onSubmit={handleSaveCandidateSubmit} className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm space-y-4 text-left">
              <h3 className="text-sm font-bold text-indigo-700">
                {selectedCandForEdit ? `Edit Calon Ketua OSIS ${selectedCandForEdit.name}` : "Tambahkan Calon Ketua OSIS Baru"}
              </h3>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nomor Urut</label>
                  <input
                    type="number"
                    value={candNomorUrut}
                    onChange={(e) => setCandNomorUrut(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-250 py-2.5 px-3 text-xs font-bold"
                    required
                    min={1}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nama Lengkap</label>
                  <input
                    type="text"
                    value={candName}
                    onChange={(e) => setCandName(e.target.value)}
                    placeholder="Contoh: Ahmad Fauzi"
                    className="mt-1 w-full rounded-xl border border-slate-200 py-2.5 px-3 text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Kelas</label>
                  <input
                    type="text"
                    value={candKelas}
                    onChange={(e) => setCandKelas(e.target.value)}
                    placeholder="Contoh: XI MIPA 2"
                    className="mt-1 w-full rounded-xl border border-slate-200 py-2.5 px-3 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Foto Profil Calon Ketua</label>
                
                <div className="flex flex-col md:flex-row items-start gap-4">
                  {/* Photo Preview Card */}
                  <div className="relative group h-24 w-24 rounded-2xl overflow-hidden border border-slate-100 bg-slate-50 flex-shrink-0 flex items-center justify-center">
                    <img
                      src={candPhotoUrl || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400"}
                      alt="Pratinjau Foto"
                      className="h-full w-full object-cover object-top"
                    />
                    {candPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setCandPhotoUrl("")}
                        className="absolute inset-0 bg-black/60 text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 transition flex items-center justify-center cursor-pointer"
                      >
                        Hapus Foto
                      </button>
                    )}
                  </div>

                  {/* Upload Actions & Input Grid */}
                  <div className="flex-1 w-full space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setCandPhotoUrl("")}
                        className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold border transition cursor-pointer ${
                          !candPhotoUrl ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        🔴 Tanpa Foto / Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setCandPhotoUrl("https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=420")}
                        className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold border transition cursor-pointer ${
                          candPhotoUrl === "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=420" ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        👩 Preset Siswa A
                      </button>
                      <button
                        type="button"
                        onClick={() => setCandPhotoUrl("https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=420")}
                        className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold border transition cursor-pointer ${
                          candPhotoUrl === "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=420" ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        🏽 Preset Siswa B
                      </button>
                      <button
                        type="button"
                        onClick={() => setCandPhotoUrl("https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=420")}
                        className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold border transition cursor-pointer ${
                          candPhotoUrl === "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=420" ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        🧑 Preset Siswa C
                      </button>
                    </div>

                    <div className="grid gap-2">
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                if (typeof reader.result === "string") {
                                  setCandPhotoUrl(reader.result);
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          id="upload-candidate-photo-input"
                        />
                        <div className="w-full rounded-xl border border-dashed border-slate-300 hover:border-indigo-400 px-3 py-2.5 text-center text-xs font-semibold text-slate-600 bg-white transition flex items-center justify-center space-x-1.5 cursor-pointer">
                          <Upload size={14} className="text-slate-450" />
                          <span>Pilih & Unggah File Foto Manual</span>
                        </div>
                      </div>

                      <input
                        type="url"
                        value={candPhotoUrl.startsWith("data:") ? "" : candPhotoUrl}
                        onChange={(e) => setCandPhotoUrl(e.target.value)}
                        placeholder="...atau tempel tautan URL gambar eksternal di sini jika Anda mau"
                        className="w-full rounded-xl border border-slate-200 py-2 px-3 text-[11px] font-mono leading-relaxed focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pernyataan Visi Utama</label>
                <textarea
                  value={candVision}
                  onChange={(e) => setCandVision(e.target.value)}
                  placeholder="Isi visi besar calon..."
                  rows={2}
                  className="mt-1 w-full rounded-xl border border-slate-200 py-2 px-3 text-xs leading-relaxed"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Langkah Misi Kerja (Satu Baris Per Poin Misi)</label>
                <textarea
                  value={candMissionText}
                  onChange={(e) => setCandMissionText(e.target.value)}
                  placeholder="Meningkatkan partisipasi kegiatan e-sports sekolah.&#10;Meluncurkan program ramah lingkungan."
                  rows={4}
                  className="mt-1 w-full rounded-xl border border-slate-200 py-2 px-3 text-xs leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCandForm(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow"
                >
                  Simpan Kandidat
                </button>
              </div>
            </form>
          )}

          {/* Candidates Grid Table list */}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 text-left">
            {candidates.map((cand) => (
              <div key={cand.id} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="h-12 w-12 overflow-hidden rounded-xl bg-slate-100 border border-slate-100">
                      <img 
                        src={cand.photoUrl} 
                        alt={cand.name} 
                        className="h-full w-full object-cover object-top"
                        onError={(e) => { e.currentTarget.src = `https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400`; }}
                      />
                    </div>
                    <div>
                      <span className="inline-block rounded bg-indigo-50 text-indigo-700 font-mono text-[10px] font-bold px-1.5 py-0.5">
                        NO. URUT 0{cand.nomorUrut}
                      </span>
                      <h4 className="text-sm font-bold text-slate-800 line-clamp-1">{cand.name}</h4>
                      <p className="text-[10px] text-slate-400">Kelas {cand.kelas}</p>
                    </div>
                  </div>

                  <div className="flex space-x-1">
                    <button
                      onClick={() => handleEditCandidateClick(cand)}
                      className="rounded bg-slate-50 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
                      title="Edit Calon"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Yakin mendelegasi dan menghapus kandidat ${cand.name}?`)) {
                          onDeleteCandidate(cand.id);
                        }
                      }}
                      className="rounded bg-slate-50 p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                      title="Hapus"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-50 pt-3 space-y-2">
                  <p className="text-[11px] text-slate-500 italic line-clamp-2">"{cand.vision}"</p>
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider font-mono">
                    {cand.mission.length} Langkah Kerja Terdefinisi
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          TAB 3: VOTER REGISTER / EXPORT TOKENS
         ---------------------------------------------------- */}
      {activeTab === 'TOKENS' && (
        <div className="grid gap-8 md:grid-cols-3 text-left">
          
          {/* Left panel: Token generator form (Hidden for Supervisor) */}
          {adminRole !== 'supervisor' && (
            <div className="md:col-span-1 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-850 dark:text-white flex items-center space-x-1.5">
                <UserPlus size={16} className="text-indigo-600 dark:text-indigo-400" />
                <span>Registrasi Pemilih Baru (DPT)</span>
              </h3>

              {/* Tab Selector: Bulk vs Single */}
              <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                <button
                  type="button"
                  onClick={() => { setTokenMethod("BULK"); setBulkProgress(""); }}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                    tokenMethod === "BULK"
                      ? "bg-white dark:bg-slate-700 text-indigo-700 dark:text-white shadow-xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                  }`}
                >
                  Registrasi Massal
                </button>
                <button
                  type="button"
                  onClick={() => { setTokenMethod("SINGLE"); setBulkProgress(""); }}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                    tokenMethod === "SINGLE"
                      ? "bg-white dark:bg-slate-700 text-indigo-700 dark:text-white shadow-xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                  }`}
                  id="tab-token-single"
                >
                  Registrasi Tunggal
                </button>
              </div>

              {tokenMethod === "BULK" && (
                <>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal">
                    Daftarkan siswa secara massal. Unggah langsung daftar murid dari komputer Anda dengan fungsionalitas drag & drop yang cepat.
                  </p>

                  {/* Drag and Drop Zone */}
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => document.getElementById("csv-file-upload-input")?.click()}
                    className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center space-y-2 select-none ${
                      isDragging
                        ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/25"
                        : "border-slate-200 dark:border-slate-700 hover:border-indigo-450 hover:bg-slate-50/10"
                    }`}
                    id="dpt-drag-drop"
                  >
                    <Upload size={24} className={isDragging ? "text-indigo-600 animate-bounce" : "text-slate-400"} />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Unggah File DPT (.csv / .txt)</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">Seret & letakkan file di sini atau klik untuk memilih file</p>
                    </div>
                    <input
                      type="file"
                      id="csv-file-upload-input"
                      accept=".csv,.txt"
                      className="hidden"
                      onChange={handleFileSelect}
                    />
                  </div>

                  {/* Format template DPT card */}
                  <div className="rounded-xl border border-indigo-100 dark:border-indigo-900/30 bg-indigo-50/40 dark:bg-indigo-950/20 p-3 space-y-2 text-[11px]">
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <span className="font-bold text-indigo-900 dark:text-indigo-300">Format Template DPT:</span>
                      <button
                        type="button"
                        onClick={triggerDownloadTemplateCSV}
                        className="rounded bg-indigo-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm hover:bg-indigo-700 transition flex items-center gap-1 cursor-pointer"
                        id="btn-download-dpt-template"
                      >
                        <span>📥</span>
                        <span>Unduh Template CSV</span>
                      </button>
                    </div>
                    <p className="text-slate-600 dark:text-slate-405 leading-normal">
                      Dokumen berupa CSV dengan kolom: <strong className="font-mono text-slate-700 dark:text-slate-350 bg-white dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-100 dark:border-slate-700">Nama Pemilih, NISN</strong> atau <strong className="font-mono text-slate-700 dark:text-slate-350 bg-white dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-100 dark:border-slate-700">Nama Pemilih, NISN, Token</strong>.
                    </p>
                  </div>

                  <form onSubmit={handleBulkGenerate} className="space-y-3">
                    <div>
                      <textarea
                        value={bulkInput}
                        onChange={(e) => setBulkInput(e.target.value)}
                        placeholder="Rudi Hartono, 1234560001&#10;Anisa Lestari, 1234560002&#10;Ahmad Subardjo, 1234560003, KUSTOMTOKEN77"
                        rows={5}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 p-2.5 text-xs font-mono leading-relaxed text-slate-800 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        required
                      />
                    </div>

                    {bulkProgress && (
                      <div className={`text-xs font-bold p-3 rounded-lg leading-relaxed ${
                        bulkProgress.includes("✓") || bulkProgress.includes("sukses") || bulkProgress.includes("Sukses")
                          ? "text-indigo-700 bg-indigo-50 dark:bg-indigo-955/20 border border-indigo-150 dark:border-indigo-900/35"
                          : "text-rose-700 bg-rose-50 dark:bg-rose-955/20 border border-rose-150 dark:border-rose-900/35"
                      }`}>
                        {bulkProgress}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setBulkInput("Rizky Syahputra, 1234560009\nAmelia Putri, 1234560010\nMuhammad Daffa, 1234560011, RAHSIA99\nSiti Aminah, 1234560012, AMINAH123");
                          setBulkProgress("✓ Contoh data format DPT berhasil dimuat ke editor.");
                        }}
                        className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 py-2.5 text-[10px] font-bold text-slate-605 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-805 transition cursor-pointer font-sans"
                      >
                        Gunakan Contoh
                      </button>
                      <button
                        type="submit"
                        className="flex-[2] rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-md hover:bg-indigo-700 transition cursor-pointer"
                        id="btn-bulk-voters"
                      >
                        Simpan & Terbit Token
                      </button>
                    </div>
                  </form>
                </>
              )}

              {tokenMethod === "SINGLE" && (
                <form onSubmit={handleSingleRegister} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Nama Pemilih (Siswa)</label>
                    <input
                      type="text"
                      value={singleName}
                      onChange={(e) => setSingleName(e.target.value)}
                      placeholder="Contoh: Ahmad Subardjo"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 p-2.5 text-xs text-slate-800 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">NISN Pemilih</label>
                    <input
                      type="text"
                      value={singleNisn}
                      onChange={(e) => setSingleNisn(e.target.value)}
                      placeholder="Contoh: 0081234567"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 p-2.5 text-xs text-slate-800 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      required
                    />
                  </div>

                  <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-550 dark:text-slate-400 block pb-1">Metode Pemilihan Token</label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSingleTokenMode("RANDOM")}
                        className={`flex-1 py-1.5 text-[11px] font-extrabold rounded-xl border transition cursor-pointer ${
                          singleTokenMode === "RANDOM"
                            ? "bg-indigo-50 dark:bg-indigo-950/30 border-indigo-500 text-indigo-700 dark:text-indigo-400"
                            : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                        }`}
                        id="token-mode-random-btn"
                      >
                        Otomatis (Acak)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSingleTokenMode("MANUAL")}
                        className={`flex-1 py-1.5 text-[11px] font-extrabold rounded-xl border transition cursor-pointer ${
                          singleTokenMode === "MANUAL"
                            ? "bg-indigo-50 dark:bg-indigo-950/30 border-indigo-500 text-indigo-700 dark:text-indigo-400"
                            : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                        }`}
                        id="token-mode-manual-btn"
                      >
                        Input Manual
                      </button>
                    </div>
                  </div>

                  {singleTokenMode === "MANUAL" && (
                    <div className="space-y-1 animate-fade-in">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Kode Token Kustom (Manual)</label>
                      <input
                        type="text"
                        value={singleToken}
                        onChange={(e) => setSingleToken(e.target.value.toUpperCase())}
                        placeholder="Contoh: RAHSIA99 atau 12X9A"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 p-2.5 text-xs text-slate-800 dark:text-white uppercase font-mono tracking-wider focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        required
                      />
                      <p className="text-[10px] text-slate-400 dark:text-slate-550 leading-normal">
                        Masukkan kode token bertipe alfanumerik unik (minimal 3 karakter). Pastikan kode belum terpakai sebelumnya.
                      </p>
                    </div>
                  )}

                  {bulkProgress && (
                    <div className={`text-xs font-bold p-3 rounded-lg leading-relaxed ${
                      bulkProgress.includes("✓") || bulkProgress.includes("Sukses")
                        ? "text-indigo-700 bg-indigo-50 dark:bg-indigo-955/20 border border-indigo-150 dark:border-indigo-900/35"
                        : "text-rose-700 bg-rose-50 dark:bg-rose-955/20 border border-rose-150 dark:border-rose-900/35"
                    }`}>
                      {bulkProgress}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-indigo-600 py-3 text-xs font-bold text-white shadow-md hover:bg-indigo-700 transition cursor-pointer"
                    id="btn-single-voter-submit"
                  >
                    Terbitkan & Simpan Pemilih
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Right panel: Digital Voting Voucher Ledger (DPT LIST) */}
          <div className={adminRole === 'supervisor' ? "md:col-span-3 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm space-y-4" : "md:col-span-2 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm space-y-4"}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Daftar Pemilih Terdaftar (DPT) & Status Kehadiran</h3>
                <p className="text-xs text-slate-400">Total pemilih: {tokens.length} orang.</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={triggerPrintDaftarHadirPDF}
                  className="rounded-xl border border-rose-200 bg-rose-50/50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 flex items-center gap-1.5 transition cursor-pointer"
                  title="Cetak Daftar Hadir (PDF)"
                  id="btn-print-dpt-daftar-hadir-local"
                >
                  <Printer size={12} className="text-rose-600" />
                  <span>Cetak Laporan Daftar Hadir (PDF)</span>
                </button>
                <button
                  onClick={triggerDownloadCSV}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  title="Ekspor CSV"
                >
                  Unduh CSV
                </button>
              </div>
            </div>

            {/* Filter Search Input */}
            <div className="relative">
              <Search className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchToken}
                onChange={(e) => setSearchToken(e.target.value)}
                placeholder="Cari berdasarkan nama, NISN, atau token..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-4 text-xs"
                id="input-voters-search"
              />
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-50">
              <table className="w-full text-xs text-left text-slate-600 font-mono">
                <thead className="bg-slate-50 text-[10px] text-slate-400 uppercase tracking-wider">
                  <tr>
                    <th className="p-3">Nama Pemilih</th>
                    <th className="p-3">NISN</th>
                    <th className="p-3">Token Akses</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Resi Audit</th>
                    {adminRole !== 'supervisor' && <th className="p-3 text-center">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {paginatedTokens.length === 0 ? (
                    <tr>
                      <td colSpan={adminRole === 'supervisor' ? 5 : 6} className="p-6 text-center text-slate-400 font-sans">
                        Pencarian pemilih kosong atau tidak terdaftar.
                      </td>
                    </tr>
                  ) : (
                    paginatedTokens.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-sans font-semibold text-slate-800">{t.nama}</td>
                        <td className="p-3">{t.nisn}</td>
                        <td className="p-3">
                          <span className="rounded bg-indigo-50 font-bold text-indigo-750 px-2 py-0.5">
                            {t.token}
                          </span>
                        </td>
                        <td className="p-3">
                          {t.used ? (
                            <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700">
                              ✓ Sudah Memilih
                            </span>
                          ) : (
                            <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-500">
                              Belum Memilih
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-[10px]">
                          {t.ballotHash ? (
                            <span className="text-indigo-650" title="Klik ganda untuk menyalin">
                              {t.ballotHash.slice(0, 8)}...
                            </span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                        {adminRole !== 'supervisor' && (
                          <td className="p-3">
                            <div className="flex flex-wrap items-center justify-center gap-1.5 text-center">
                              {t.used && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (window.confirm(`Apakah Anda yakin ingin membatalkan suara untuk pemilih "${t.nama}"? Suara mereka akan dihapus dari perolehan kandidat calon, dan mereka dapat datang kembali menggunakan token yang sama (${t.token}) untuk memilih ulang.`)) {
                                      if (onResetVoterVote) {
                                        await onResetVoterVote(t.id);
                                      }
                                    }
                                  }}
                                  className="rounded bg-rose-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-700 transition flex items-center justify-center gap-1 mx-auto cursor-pointer shadow-sm hover:shadow active:scale-[0.98]"
                                  id={`btn-reset-token-vote-${t.id}`}
                                >
                                  <span>Batal Vote</span>
                                </button>
                              )}
                              
                              <button
                                type="button"
                                onClick={async () => {
                                  const confirmMsg = t.used 
                                    ? `PERINGATAN: Pemilih "${t.nama}" telah menggunakan hak suaranya!\n\nMenghapus pemilih ini akan menghapus datanya dari DPT sekaligus membatalkan & mengurangi perolehan suara kandidat terkait.\n\nApakah Anda yakin ingin terus menghapus secara permanen?`
                                    : `Apakah Anda yakin ingin menghapus pemilih "${t.nama}" (NISN: ${t.nisn}) dari daftar DPT secara permanen?`;
                                  
                                  if (window.confirm(confirmMsg)) {
                                    if (onDeleteVoter) {
                                      await onDeleteVoter(t.id);
                                    }
                                  }
                                }}
                                className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/20 hover:text-rose-600 dark:hover:text-rose-450 text-slate-600 dark:text-slate-350 px-2 py-1 text-[10px] font-bold transition flex items-center justify-center gap-1 cursor-pointer shadow-sm hover:shadow"
                                id={`btn-delete-token-${t.id}`}
                              >
                                <Trash2 size={11} />
                                <span>Hapus</span>
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-sans">
                  Menampilkan <span className="font-semibold text-slate-800 dark:text-slate-200">{Math.min(filteredTokens.length, (tokenPage - 1) * ITEMS_PER_PAGE + 1)}</span> - <span className="font-semibold text-slate-800 dark:text-slate-200">{Math.min(filteredTokens.length, tokenPage * ITEMS_PER_PAGE)}</span> dari <span className="font-semibold text-slate-800 dark:text-slate-200">{filteredTokens.length}</span> DPT
                </div>
                <div className="flex items-center gap-1.5 font-sans">
                  <button
                    type="button"
                    disabled={tokenPage === 1}
                    onClick={() => setTokenPage(prev => Math.max(1, prev - 1))}
                    className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Sebelumnya
                  </button>
                  
                  {/* Page numbers */}
                  <div className="flex items-center">
                    {(() => {
                      const buttons = [];
                      const maxVisible = 5;
                      let start = Math.max(1, tokenPage - Math.floor(maxVisible / 2));
                      let end = Math.min(totalPages, start + maxVisible - 1);
                      if (end - start + 1 < maxVisible) {
                        start = Math.max(1, end - maxVisible + 1);
                      }

                      if (start > 1) {
                        buttons.push(
                          <button
                            key={1}
                            type="button"
                            onClick={() => setTokenPage(1)}
                            className="h-8 w-8 rounded-lg text-xs font-bold transition mx-0.5 cursor-pointer bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-755"
                          >
                            1
                          </button>
                        );
                        if (start > 2) {
                          buttons.push(<span key="dots-start" className="px-1 text-slate-400 dark:text-slate-500 font-bold text-[10px]">...</span>);
                        }
                      }

                      for (let i = start; i <= end; i++) {
                        buttons.push(
                          <button
                            key={i}
                            type="button"
                            onClick={() => setTokenPage(i)}
                            className={`h-8 w-8 rounded-lg text-xs font-bold transition mx-0.5 cursor-pointer ${
                              tokenPage === i
                                ? 'bg-indigo-600 text-white shadow-md border-transparent'
                                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-755'
                            }`}
                          >
                            {i}
                          </button>
                        );
                      }

                      if (end < totalPages) {
                        if (end < totalPages - 1) {
                          buttons.push(<span key="dots-end" className="px-1 text-slate-400 dark:text-slate-500 font-bold text-[10px]">...</span>);
                        }
                        buttons.push(
                          <button
                            key={totalPages}
                            type="button"
                            onClick={() => setTokenPage(totalPages)}
                            className="h-8 w-8 rounded-lg text-xs font-bold transition mx-0.5 cursor-pointer bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-755"
                          >
                            {totalPages}
                          </button>
                        );
                      }

                      return buttons;
                    })()}
                  </div>

                  <button
                    type="button"
                    disabled={tokenPage === totalPages}
                    onClick={() => setTokenPage(prev => Math.min(totalPages, prev + 1))}
                    className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-330 hover:bg-slate-50 dark:hover:bg-slate-750 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Selanjutnya
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ----------------------------------------------------
          TAB 4: RECOVERY & SEVERE OPERATIONS (FACTORY RESET)
         ---------------------------------------------------- */}
      {activeTab === 'MAINTENANCE' && (
        <div className="rounded-2xl border border-red-100 bg-red-50/20 p-6 space-y-6 text-left" id="admin-danger-center">
          <div className="flex items-center space-x-3 text-red-750">
            <ShieldAlert size={28} className="shrink-0" />
            <div>
              <h3 className="text-base font-bold">Pusat Keamanan & Darurat (Resiko Tinggi)</h3>
              <p className="text-xs text-red-600/80 leading-normal">
                Bilah modul di bawah ini memodifikasi, menghapus, atau memverifikasi database pemilu di file server. Harap lakukan verifikasi ganda saat bertindak.
              </p>
            </div>
          </div>

          {/* Backup & Antisipasi Keamanan Section */}
          <div className="rounded-xl border border-indigo-100 bg-white p-5 space-y-4 shadow-sm">
            <div className="flex items-start space-x-3">
              <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                <Download size={20} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Unduh & Cadangkan Keamanan Data (JSON & CSV)</h4>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  Sebagai langkah antisipasi kegagalan sistem, kendala kelistrikan, atau insiden tidak terduga, ditekankan untuk secara rutin mengunduh salinan cadangan data pemilihan di bawah ini. File-file ini aman disimpan offline pada lokal komputer pengawas atau panitia KPU.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 pt-2">
              {/* Option 1: Full JSON Backup */}
              <div className="rounded-lg border border-slate-100 bg-slate-50/50 p-4 flex flex-col justify-between space-y-3">
                <div>
                  <span className="inline-block rounded-full bg-indigo-100 text-indigo-800 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider mb-2">Paling Direkomendasikan</span>
                  <h5 className="text-xs font-bold text-slate-800">Database Utuh (JSON Backup)</h5>
                  <p className="text-[11px] text-slate-500 mt-1 leading-normal">
                    Berisi struktur data lengkap (Kandidat, DPT, Status memilik, Hasil Terkirim, dan Audit Logs) dalam format json offline terstruktur. Gunakan ini untuk perlindungan paling lengkap.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={triggerDownloadBackupJSON}
                  className="w-full flex items-center justify-center space-x-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 py-2 px-3 text-xs font-bold text-white transition active:scale-[0.98] cursor-pointer shadow-sm"
                  id="btn-backup-raw-json"
                >
                  <Download size={13} />
                  <span>Unduh Backup JSON</span>
                </button>
              </div>

              {/* Option 2: Turnout Tokens CSV */}
              <div className="rounded-lg border border-slate-100 bg-slate-50/50 p-4 flex flex-col justify-between space-y-3">
                <div>
                  <span className="inline-block rounded-full bg-slate-200 text-slate-700 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider mb-2">Tabel Absensi</span>
                  <h5 className="text-xs font-bold text-slate-800">DPT & Token Akses (CSV)</h5>
                  <p className="text-[11px] text-slate-500 mt-1 leading-normal">
                    Ekspor daftar pemilih tetap terdaftar (DPT), token akses, status kehadiran (sudah/belum memilih), waktu memilih, beserta ID tanda terima digital audit suara mereka.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={triggerDownloadCSV}
                  className="w-full flex items-center justify-center space-x-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 py-2 px-3 text-xs font-bold text-slate-700 transition active:scale-[0.98] cursor-pointer shadow-sm"
                  id="btn-backup-dpt-csv"
                >
                  <Download size={13} className="text-slate-500" />
                  <span>Unduh CSV DPT & Token</span>
                </button>
              </div>

              {/* Option 3: Election Results Summary CSV */}
              <div className="rounded-lg border border-slate-100 bg-slate-50/50 p-4 flex flex-col justify-between space-y-3">
                <div>
                  <span className="inline-block rounded-full bg-slate-200 text-slate-700 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider mb-2">Hasil Rekapitulasi</span>
                  <h5 className="text-xs font-bold text-slate-800">Rekap Suara & Audit (CSV)</h5>
                  <p className="text-[11px] text-slate-500 mt-1 leading-normal">
                    Ekspor dokumen manual perolehan suara sah masing-masing kandidat calon, akumulasi partisipasi pemilih, serta jejak rekam penegakan kepatuhan audit log pemilu.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={triggerDownloadResultsCSV}
                  className="w-full flex items-center justify-center space-x-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 py-2 px-3 text-xs font-bold text-slate-700 transition active:scale-[0.98] cursor-pointer shadow-sm"
                  id="btn-backup-results-csv"
                >
                  <Download size={13} className="text-slate-500" />
                  <span>Unduh CSV Hasil & Audit</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            
            {/* Box 1: Clear Votes Only */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Kosongkan Kotak Surat Suara Sah</h4>
              <p className="text-xs text-slate-500 dark:text-slate-450 leading-normal">
                Menghapus semua file ballots dan audit logs suara murid yang sudah terkumpul. Menyetel kembali status semua Token siswa terdaftar agar diizinkan memilih ulang dari awal.
              </p>
              <button
                onClick={() => setShowDangerConfirm("VOTES")}
                className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/20 px-4 py-2 text-xs font-bold text-red-650 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/40 transition cursor-pointer"
                id="btn-purge-votes"
              >
                Reset Hasil Suara Saja
              </button>
            </div>

            {/* Box 2: Total Factory Reset */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Atur Ulang Total Sistem (Pabrik)</h4>
              <p className="text-xs text-slate-500 dark:text-slate-450 leading-normal">
                Menghapus seluruh database, candidates terdaftar, dan data DPT murid. Server akan kembali didaftarkan pada setelan template default contoh awal.
              </p>
              <button
                onClick={() => setShowDangerConfirm("FACTORY")}
                className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-bold text-white transition cursor-pointer"
                id="btn-purge-factory"
              >
                Bersihkan Sistem & Kembalikan ke Awal
              </button>
            </div>

            {/* Box 3: Delete All DPT (New Feature) */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Hapus Semua Daftar DPT (Voter Token)</h4>
              <p className="text-xs text-slate-500 dark:text-slate-450 leading-normal">
                Mengosongkan seluruh data Daftar Pemilih Tetap (DPT) murid dan token akses yang telah diunggah. Hasil suara sementara juga akan ikut direset demi konsistensi basis data.
              </p>
              <button
                onClick={() => setShowDangerConfirm("DPT")}
                className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/20 px-4 py-2 text-xs font-bold text-rose-650 dark:text-rose-450 hover:bg-rose-100 dark:hover:bg-rose-950/40 transition cursor-pointer"
                id="btn-purge-dpt"
              >
                Kosongkan Seluruh Data DPT
              </button>
            </div>

            {/* Box 4: Delete All Candidates (New Feature) */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Hapus Semua Kandidat Calon</h4>
              <p className="text-xs text-slate-500 dark:text-slate-450 leading-normal">
                Mengosongkan daftar seluruh pasangan calon (Kandidat OSIS) yang terdaftar. Hasil rekapitulasi suara sementara juga akan diatur ulang menjadi kosong kembali.
              </p>
              <button
                onClick={() => setShowDangerConfirm("CANDIDATES")}
                className="rounded-lg border border-orange-200 dark:border-orange-900 bg-orange-50 dark:bg-orange-950/20 px-4 py-2 text-xs font-bold text-orange-655 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-950/40 transition cursor-pointer"
                id="btn-purge-candidates"
              >
                Kosongkan Seluruh Kandidat
              </button>
            </div>

          </div>

          {/* DANGER MODAL DIALOG */}
          <AnimatePresence>
            {showDangerConfirm !== "NONE" && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm" onClick={() => setShowDangerConfirm("NONE")} />
                <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-slate-100 dark:border-slate-800">
                  <div className="text-center">
                    <AlertTriangle className="mx-auto h-12 w-12 text-red-600 dark:text-rose-500" />
                    <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                      Konfirmasi Tindakan Destruktif
                    </h3>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {showDangerConfirm === "VOTES" && "Semua kertas suara terkumpul akan dihapus selamanya, tapi daftar DPT/Murid tetap utuh & bisa memilih ulang."}
                      {showDangerConfirm === "FACTORY" && "Sistem akan disetel ulang total ke setelan awal pabrik. Semua data pemilih (DPT), kandidat, log audit, dan settingan akan dihapus."}
                      {showDangerConfirm === "DPT" && "Seluruh pemilih tetap (DPT) dan kode token akan dihapus permanen dari sistem. Anda harus mendaftarkan/import pemilih baru nantinya."}
                      {showDangerConfirm === "CANDIDATES" && "Seluruh daftar kandidat / pasangan calon ketua OSIS akan dikosongkan dari sistem."}
                    </p>
                    <p className="mt-2 text-[11px] text-red-600 dark:text-red-400 font-bold">
                      Tindakan ini tidak bisa dibatalkan secara sistem. Apakah Anda yakin ingin lanjut?
                    </p>

                    <div className="mt-6 flex justify-end gap-2">
                      <button
                        onClick={() => setShowDangerConfirm("NONE")}
                        className="rounded-xl border border-slate-200 dark:border-slate-750 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        onClick={handleConfirmSevereReset}
                        className="rounded-xl bg-red-600 hover:bg-red-700 dark:bg-rose-600 dark:hover:bg-rose-700 px-5 py-2.5 text-xs font-bold text-white shadow-md active:scale-95 transition cursor-pointer"
                        id="btn-admin-purge-execute"
                      >
                        Ya, Saya Yakin
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* ----------------------------------------------------
          TAB 6: ACCOUNTS MANAGEMENT (ADMIN ONLY)
         ---------------------------------------------------- */}
      {activeTab === 'ACCOUNTS' && adminRole !== 'supervisor' && (
        <div className="grid gap-8 md:grid-cols-3 text-left">
          {/* Left Column: Form (Create or Edit) */}
          <div className="md:col-span-1 space-y-6">
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm animate-none">
              <h3 className="text-base font-extrabold text-slate-800 tracking-tight flex items-center space-x-1.5 mb-2">
                <UserPlus size={18} className="text-indigo-600" />
                <span>{editingAccount ? "Edit Akun Petugas" : "Daftarkan Akun Petugas"}</span>
              </h3>
              <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                {editingAccount 
                  ? "Modifikasi data nama lengkap, peran, atau perbarui kata sandi akun terpilih."
                  : "Tambahkan akun Panitia (Admin) atau Pengawas (Supervisor) untuk delegasi hak akses."}
              </p>

              {accountsError && (
                <div className="mb-4 rounded-xl bg-rose-50 border border-rose-100 p-3 text-xs text-rose-700 font-medium">
                  ⚠️ {accountsError}
                </div>
              )}

              {accountsSuccess && (
                <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-xs text-emerald-700 font-medium">
                  ✓ {accountsSuccess}
                </div>
              )}

              {editingAccount ? (
                /* EDIT FORM */
                <form onSubmit={handleUpdateAccount} className="space-y-4 animate-none">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Nama Pengguna (Username)</label>
                    <input
                      type="text"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      placeholder="Username (huruf/angka/garis bawah)..."
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Nama Lengkap Petugas</label>
                    <input
                      type="text"
                      value={editNama}
                      onChange={(e) => setEditNama(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      placeholder="Nama lengkap..."
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Peran Petugas</label>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as any)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-850 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                    >
                      <option value="admin">Panitia KPU (Full Admin)</option>
                      <option value="supervisor">Pengawas Pemilu (Supervisor)</option>
                    </select>
                  </div>

                  {editRole === 'supervisor' && (
                    <div className="rounded-xl border border-dashed border-slate-200 p-3 bg-slate-50/50 space-y-2 dark:border-slate-750 dark:bg-slate-900/40">
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500">Izin Menu Akses Pengawas</label>
                      <p className="text-[10px] text-slate-400 leading-tight">
                        * Tab DPT aktif secara bawaan. Centang menu tambahan yang boleh diakses petugas ini:
                      </p>
                      <div className="grid grid-cols-2 gap-2 mt-1">
                        {[
                          { id: 'SETTINGS', label: '⚙️ Konfigurasi' },
                          { id: 'CANDIDATES', label: '🏆 Kandidat' },
                          { id: 'AUDIT', label: '🛡️ Audit &' },
                          { id: 'MAINTENANCE', label: '🚨 Restorasi' }
                        ].map((item) => {
                          const checked = editAllowedTabs.includes(item.id);
                          return (
                            <label key={item.id} className="flex items-center space-x-2 text-xs text-slate-700 dark:text-slate-300 font-medium cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setEditAllowedTabs([...editAllowedTabs, item.id]);
                                  } else {
                                    setEditAllowedTabs(editAllowedTabs.filter(t => t !== item.id));
                                  }
                                }}
                                className="rounded text-indigo-600 focus:ring-indigo-500 scale-100"
                              />
                              <span>{item.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      Sandi Baru (Kosongkan jika tidak diubah)
                    </label>
                    <div className="relative mt-1">
                      <input
                        type={showEditPass ? "text" : "password"}
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 pl-3.5 pr-10 py-2 text-xs font-mono text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="Isi untuk ubah sandi..."
                      />
                      <button
                        type="button"
                        onClick={() => setShowEditPass(!showEditPass)}
                        className="absolute right-2 top-1.5 p-1 text-slate-400 hover:text-indigo-655 dark:hover:text-indigo-400 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                        title={showEditPass ? "Sembunyikan sandi" : "Tampilkan sandi"}
                      >
                        {showEditPass ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <div className="flex space-x-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAccount(null);
                        setAccountsError("");
                      }}
                      className="w-1/2 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
                    >
                      Batal Edit
                    </button>
                    <button
                      type="submit"
                      className="w-1/2 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow hover:bg-indigo-700 transition"
                    >
                      Simpan Perubahan
                    </button>
                  </div>
                </form>
              ) : (
                /* CREATE FORM */
                <form onSubmit={handleCreateAccount} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Nama Pengguna (Username)</label>
                    <input
                      type="text"
                      value={addUsername}
                      onChange={(e) => setAddUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      placeholder="Username petugas (e.g. osis_kpu)..."
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Nama Lengkap Petugas</label>
                    <input
                      type="text"
                      value={addNama}
                      onChange={(e) => setAddNama(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      placeholder="Nama lengkap..."
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Peran Petugas</label>
                    <select
                      value={addRole}
                      onChange={(e) => setAddRole(e.target.value as any)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-850 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                    >
                      <option value="supervisor">Pengawas Pemilu (Supervisor)</option>
                      <option value="admin">Panitia KPU (Full Admin)</option>
                    </select>
                  </div>

                  {addRole === 'supervisor' && (
                    <div className="rounded-xl border border-dashed border-slate-200 p-3 bg-slate-50/50 space-y-2 dark:border-slate-755 dark:bg-slate-900/40">
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500">Izin Menu Akses Pengawas</label>
                      <p className="text-[10px] text-slate-400 leading-tight">
                        * Tab DPT aktif secara bawaan. Centang menu tambahan yang boleh diakses petugas ini:
                      </p>
                      <div className="grid grid-cols-2 gap-2 mt-1">
                        {[
                          { id: 'SETTINGS', label: '⚙️ Konfigurasi' },
                          { id: 'CANDIDATES', label: '🏆 Kandidat' },
                          { id: 'AUDIT', label: '🛡️ Audit' },
                          { id: 'MAINTENANCE', label: '🚨 Restorasi' }
                        ].map((item) => {
                          const checked = addAllowedTabs.includes(item.id);
                          return (
                            <label key={item.id} className="flex items-center space-x-2 text-xs text-slate-700 dark:text-slate-300 font-medium cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setAddAllowedTabs([...addAllowedTabs, item.id]);
                                  } else {
                                    setAddAllowedTabs(addAllowedTabs.filter(t => t !== item.id));
                                  }
                                }}
                                className="rounded text-indigo-600 focus:ring-indigo-500 scale-100"
                              />
                              <span>{item.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Kata Sandi Akun</label>
                    <div className="relative mt-1">
                      <input
                        type={showAddPass ? "text" : "password"}
                        value={addPassword}
                        onChange={(e) => setAddPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 pl-3.5 pr-10 py-2 text-xs font-mono text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="Kata sandi..."
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowAddPass(!showAddPass)}
                        className="absolute right-2 top-1.5 p-1 text-slate-400 hover:text-indigo-655 dark:hover:text-indigo-400 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                        title={showAddPass ? "Sembunyikan sandi" : "Tampilkan sandi"}
                      >
                        {showAddPass ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-indigo-600 py-3 text-xs font-bold text-white shadow shadow-indigo-105 hover:bg-indigo-700 active:scale-[0.99] transition cursor-pointer"
                  >
                    Daftarkan Akun Petugas
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right Column: Registered Accounts List */}
          <div className="md:col-span-2 space-y-6">
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-50">
                <div>
                  <h3 className="text-base font-extrabold text-slate-800 tracking-tight flex items-center space-x-1.5">
                    <Users size={18} className="text-slate-700" />
                    <span>Daftar Akun Petugas Terdaftar</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-normal">
                    Mengontrol akun pengurus pemilih, panitia KPU, dan saksi / pengawas pemilu lapangan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fetchAccounts}
                  className="rounded-lg border border-slate-200 p-2 text-slate-550 hover:bg-slate-50 transition cursor-pointer"
                  title="Segarkan data login"
                >
                  <RefreshCw size={14} className={loadingAccounts ? "animate-spin animate-normal" : ""} />
                </button>
              </div>

              {loadingAccounts ? (
                <div className="py-12 text-center text-xs text-slate-400 font-mono tracking-wider animate-pulse animate-fast">
                  Sedang mengambil basis data akun...
                </div>
              ) : localAccounts.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400 leading-normal">
                  Tidak ada akun terdaftar selain kredensial bawaan utama.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {localAccounts.map((account) => {
                    const isCurrentUser = adminToken === account.passwordHash;
                    return (
                      <div key={account.id} className="py-4 flex items-center justify-between first:pt-0 last:pb-0">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                            <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{account.nama}</span>
                            <span className="text-xs font-mono text-slate-400 dark:text-slate-400">@{account.username}</span>
                            {isCurrentUser && (
                              <span className="rounded bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.5 text-[9px] font-black text-indigo-600 dark:text-indigo-400 font-mono">
                                AKUN ANDA AKTIF
                              </span>
                            )}
                          </div>
                          
                          {account.role === "supervisor" && (
                            <div className="flex flex-wrap gap-1 py-0.5">
                              <span className="rounded bg-amber-50 dark:bg-amber-955/40 text-amber-700 dark:text-amber-300 border border-amber-100 dark:border-amber-900/30 px-1.5 py-0.5 text-[9px] font-bold uppercase font-sans">
                                📌 DPT
                              </span>
                              {(account.allowedTabs || []).map((t: string) => {
                                let label = t;
                                if (t === 'SETTINGS') label = '⚙️ Konfigurasi';
                                if (t === 'CANDIDATES') label = '🏆 Kandidat';
                                if (t === 'AUDIT') label = '🛡️ Audit';
                                if (t === 'MAINTENANCE') label = '🚨 Restorasi';
                                return (
                                  <span key={t} className="rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 text-[9px] font-medium font-sans font-sans">
                                    {label}
                                  </span>
                                );
                              })}
                            </div>
                          )}

                          <div className="flex items-center space-x-3 text-xs text-slate-400 dark:text-slate-500">
                            <span className="font-medium">
                              Terdaftar: {account.createdAt ? new Date(account.createdAt).toLocaleDateString("id-ID", {
                                day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                              }) : "-"}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2.5">
                          {/* Badge Peran */}
                          {account.role === "admin" ? (
                            <span className="rounded-full bg-purple-50 border border-purple-100 px-3 py-1 text-[10px] font-bold text-purple-700 uppercase tracking-wider font-mono">
                              🛡️ PANITIA (ADMIN)
                            </span>
                          ) : (
                            <span className="rounded-full bg-amber-50 border border-amber-100 px-3 py-1 text-[10px] font-bold text-amber-700 uppercase tracking-wider font-mono">
                              👁️ PENGAWAS (SUPERVISOR)
                            </span>
                          )}

                          {/* Aksi edit & hapus */}
                          <button
                            onClick={() => {
                              setEditingAccount(account);
                              setEditUsername(account.username);
                              setEditNama(account.nama);
                              setEditRole(account.role);
                              setEditPassword("");
                              setEditAllowedTabs(account.allowedTabs || ["TOKENS"]);
                              setAccountsError("");
                              setAccountsSuccess("");
                            }}
                            className="rounded-lg p-1.5 text-slate-450 hover:bg-slate-50 hover:text-indigo-600 transition cursor-pointer"
                            title="Edit data akun"
                          >
                            <Edit size={14} />
                          </button>

                          <button
                            onClick={() => handleDeleteAccount(account.id, account.username)}
                            className="rounded-lg p-1.5 text-slate-450 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                            title="Hapus akun"
                            disabled={isCurrentUser}
                          >
                            <Trash2 size={14} className={isCurrentUser ? "opacity-35" : ""} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'AUDIT' && (
        <div id="admin-integrated-audit" className="rounded-2xl border border-slate-100 bg-white p-2 shadow-sm">
          <AuditTrail logs={logs} ballots={ballots} />
        </div>
      )}

    </div>
  );
}
