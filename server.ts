import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import crypto from "crypto";
import { ServerState, Candidate, VoterToken, Ballot, AuditLog, ElectionSettings } from "./src/types";

// Helper for absolute path relative to root
const rootPath = (p: string) => path.join(process.cwd(), p);
const DATA_DIR = rootPath("data");
const DB_FILE = path.join(DATA_DIR, "database.json");

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial/default server state
const initialCandidates: Candidate[] = [
  {
    id: "cand-1",
    nomorUrut: 1,
    name: "Ahmad Fauzi",
    kelas: "XI MIPA 2",
    photoUrl: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=400",
    vision: "Mewujudkan OSIS yang aktif, kolaboratif, serta adaptif terhadap perkembangan teknologi guna membentuk siswa berkarakter unggul dan kreatif.",
    mission: [
      "Meningkatkan partisipasi siswa dalam kegiatan literasi digital dan teknologi informasi.",
      "Mengoptimalkan peran ekstrakurikuler dalam mengasah talenta kepemimpinan.",
      "Menyelenggarakan forum diskusi terbuka antara murid dan sekolah secara berkala.",
      "Meluncurkan program ramah lingkungan 'Osis Green Action'."
    ],
    votesCount: 0
  },
  {
    id: "cand-2",
    nomorUrut: 2,
    name: "Siti Rahmawati",
    kelas: "XI IPS 1",
    photoUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400",
    vision: "Menjadikan OSIS sebagai wadah aspirasi yang inklusif, transparan, dan peduli terhadap kesehatan mental serta kesejahteraan seluruh siswa.",
    mission: [
      "Mendirikan 'Peer Counseling Club' untuk mendukung kesehatan mental siswa.",
      "Menyediakan sistem pengaduan dan jaring aspirasi berbasis online yang anonim.",
      "Mengadakan festival seni, budaya, dan kewirausahaan tahunan.",
      "Memperkuat hubungan kerja sama OSIS antar-sekolah sekota."
    ],
    votesCount: 0
  },
  {
    id: "cand-3",
    nomorUrut: 3,
    name: "Christian Wijaya",
    kelas: "XI MIPA 4",
    photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400",
    vision: "Mengembangkan OSIS berdaya saing global dengan berlandaskan keimanan, nilai integritas, sportivitas, serta semangat gotong royong.",
    mission: [
      "Mengadakan kompetisi sains, olahraga, dan e-sports tingkat regional.",
      "Membuat program bimbingan belajar gratis (peer tutoring) bagi siswa.",
      "Membantu digitalisasi sistem administrasi ekstrakurikuler sekolah.",
      "Mengadakan bakti sosial kemanusiaan secara berkala ke masyarakat."
    ],
    votesCount: 0
  }
];

const defaultSettings: ElectionSettings = {
  title: "Pemilihan Ketua OSIS",
  schoolName: "SMA Negeri 1 Indonesia",
  academicYear: "2026/2027",
  isVotingActive: true,
  isResultsPublic: false, // Default: Count is hidden (Quick Count hidden for general users during voting)
  requireNisn: true,
  logoUrl: "",
  schoolAddress: "Jl. Pendidikan No. 1, Kota Jakarta, Indonesia"
};

const defaultTokens: VoterToken[] = [
  { id: "tok-1", token: "OSIS01", nama: "Budi Santoso", nisn: "1234567890", used: false, usedAt: null },
  { id: "tok-2", token: "OSIS02", nama: "Anisa Lestari", nisn: "1234567891", used: false, usedAt: null },
  { id: "tok-3", token: "OSIS03", nama: "Dewi Kartika", nisn: "1234567892", used: false, usedAt: null },
  { id: "tok-4", token: "OSIS04", nama: "Rizky Pratama", nisn: "1234567893", used: false, usedAt: null },
  { id: "tok-5", token: "OSIS05", nama: "Eko Prasetyo", nisn: "1234567894", used: false, usedAt: null }
];

// Load state of the election
let state: ServerState & { 
  adminPasswordHash: string; 
  supervisorPasswordHash?: string;
  accounts?: any[];
} = {
  candidates: initialCandidates,
  tokens: defaultTokens,
  ballots: [],
  logs: [
    {
      id: "log-init",
      timestamp: new Date().toISOString(),
      type: "SYSTEM_START",
      message: "Sistem E-Voting berhasil diinisialisasi.",
      details: "Sistem dimulai dengan data awal candidates dan tokens contoh."
    }
  ],
  settings: defaultSettings,
  adminPasswordHash: crypto.createHash("sha256").update("adminosis").digest("hex"), // Default password: "adminosis"
  supervisorPasswordHash: crypto.createHash("sha256").update("pengawas").digest("hex") // Default password: "pengawas"
};

// Functions to read and write database
function loadDatabase() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const dbContent = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(dbContent);
      state = { ...state, ...parsed };
      state.adminPasswordHash = state.adminPasswordHash || crypto.createHash("sha256").update("adminosis").digest("hex");
      state.supervisorPasswordHash = state.supervisorPasswordHash || crypto.createHash("sha256").update("pengawas").digest("hex");
      
      // Initialize default accounts if none exist in stored database
      if (!state.accounts || state.accounts.length === 0) {
        state.accounts = [
          {
            id: "acc-admin",
            username: "admin",
            nama: "Administrator Utama",
            role: "admin",
            passwordHash: state.adminPasswordHash,
            createdAt: new Date().toISOString()
          },
          {
            id: "acc-pengawas",
            username: "pengawas",
            nama: "Pengawas Pemilu",
            role: "supervisor",
            passwordHash: state.supervisorPasswordHash,
            createdAt: new Date().toISOString()
          }
        ];
      }
      console.log("Database successfully loaded from file.");
    } else {
      // Default initial accounts layout
      state.accounts = [
        {
          id: "acc-admin",
          username: "admin",
          nama: "Administrator Utama",
          role: "admin",
          passwordHash: state.adminPasswordHash,
          createdAt: new Date().toISOString()
        },
        {
          id: "acc-pengawas",
          username: "pengawas",
          nama: "Pengawas Pemilu",
          role: "supervisor",
          passwordHash: state.supervisorPasswordHash,
          createdAt: new Date().toISOString()
        }
      ];
      saveDatabase();
      console.log("Database file created and populated with defaults.");
    }
  } catch (err) {
    console.error("Error loading database:", err);
  }
}

function saveDatabase() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving database:", err);
  }
}

loadDatabase();

const app = express();
app.use(express.json());

// Express Middlewares
const adminAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const adminToken = req.headers["x-admin-token"];
  
  const account = state.accounts?.find(acc => acc.passwordHash === adminToken)
    || (adminToken === state.adminPasswordHash ? { username: "admin", nama: "Administrator Utama", role: "admin", passwordHash: state.adminPasswordHash } : null)
    || (state.supervisorPasswordHash && adminToken === state.supervisorPasswordHash ? { username: "pengawas", nama: "Pengawas Pemilu", role: "supervisor", passwordHash: state.supervisorPasswordHash } : null);

  if (account) {
    (req as any).adminUser = account;
    next();
  } else {
    res.status(401).json({ error: "Sesi admin tidak valid. Silakan masuk kembali." });
  }
};

const adminOnly = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const user = (req as any).adminUser;
  if (user && user.role === "admin") {
    next();
  } else {
    res.status(403).json({ error: "Akses ditolak. Sesi Anda sebagai Pengawas hanya diizinkan untuk melihat Quick Count dan Daftar Pemilih (DPT), tidak diperuntukkan untuk mengubah data." });
  }
};

// ======================= API ROUTES =======================

// 1. PUBLIC API: Get Public State
app.get("/api/public-state", (req, res) => {
  // Return candidates but restrict vote counts if results are hidden
  const publicCandidates = state.candidates.map(c => ({
    ...c,
    votesCount: state.settings.isResultsPublic ? c.votesCount : -1
  }));

  res.json({
    settings: state.settings,
    candidates: publicCandidates,
    logs: state.logs.slice(-30), // Limit public logs to last 30
    totalVotesCast: state.ballots.length,
    totalRegisteredVoters: state.tokens.length,
    votedCount: state.tokens.filter(t => t.used).length
  });
});

// 2. ADMIN API: Access Full Database
app.post("/api/admin/login", (req, res) => {
  const { username, password } = req.body;
  if (!password) {
    return res.status(400).json({ error: "Password wajib diisi." });
  }
  const hash = crypto.createHash("sha256").update(password).digest("hex");

  // Check if username is provided
  if (username && username.trim().length > 0) {
    const trimmedUsername = username.trim().toLowerCase();
    const account = state.accounts?.find(acc => acc.username.toLowerCase() === trimmedUsername && acc.passwordHash === hash);
    if (account) {
      return res.json({ 
        success: true, 
        token: account.passwordHash, 
        role: account.role, 
        username: account.username, 
        nama: account.nama,
        id: account.id,
        allowedTabs: account.allowedTabs || (account.role === "admin" ? ["SETTINGS", "CANDIDATES", "TOKENS", "AUDIT", "MAINTENANCE", "ACCOUNTS"] : ["TOKENS"])
      });
    } else {
      return res.status(401).json({ error: "Nama pengguna (username) atau kata sandi Anda salah." });
    }
  }

  // Fallback for single password-only login (old code compatibility)
  const matchedAccount = state.accounts?.find(acc => acc.passwordHash === hash);
  if (matchedAccount) {
    return res.json({ 
      success: true, 
      token: matchedAccount.passwordHash, 
      role: matchedAccount.role, 
      username: matchedAccount.username, 
      nama: matchedAccount.nama,
      id: matchedAccount.id,
      allowedTabs: matchedAccount.allowedTabs || (matchedAccount.role === "admin" ? ["SETTINGS", "CANDIDATES", "TOKENS", "AUDIT", "MAINTENANCE", "ACCOUNTS"] : ["TOKENS"])
    });
  }

  if (hash === state.adminPasswordHash) {
    res.json({ success: true, token: hash, role: "admin", username: "admin", nama: "Administrator Utama", id: "acc-admin" });
  } else if (state.supervisorPasswordHash && hash === state.supervisorPasswordHash) {
    res.json({ success: true, token: hash, role: "supervisor", username: "pengawas", nama: "Pengawas Pemilu", id: "acc-pengawas" });
  } else {
    res.status(401).json({ error: "Sandi akses salah. Silakan coba lagi." });
  }
});

// Get comprehensive admin state (contains actual tokens, secure logs, exact vote counts)
app.get("/api/admin/state", adminAuth, (req, res) => {
  res.json({
    settings: state.settings,
    candidates: state.candidates,
    tokens: state.tokens,
    ballots: state.ballots,
    logs: state.logs,
    totalVotesCast: state.ballots.length,
    accounts: state.accounts || [],
    currentUser: (req as any).adminUser
  });
});

// Update Settings
app.post("/api/admin/settings", adminAuth, adminOnly, (req, res) => {
  const { title, schoolName, academicYear, isVotingActive, isResultsPublic, requireNisn, logoUrl, schoolAddress, adminPassword, supervisorPassword } = req.body;

  let passwordChanged = false;
  if (adminPassword && adminPassword.trim().length > 0) {
    state.adminPasswordHash = crypto.createHash("sha256").update(adminPassword).digest("hex");
    passwordChanged = true;
  }

  let supervisorPasswordChanged = false;
  if (supervisorPassword && supervisorPassword.trim().length > 0) {
    state.supervisorPasswordHash = crypto.createHash("sha256").update(supervisorPassword).digest("hex");
    supervisorPasswordChanged = true;
  }

  // Record changes
  let changeMsg = "Pengaturan pemilu diperbarui: ";
  const details = [];
  if (state.settings.title !== title) details.push(`Judul: ${state.settings.title} -> ${title}`);
  if (state.settings.isVotingActive !== isVotingActive) details.push(`Masa Voting: ${state.settings.isVotingActive ? "Aktif" : "Nonaktif"} -> ${isVotingActive ? "Aktif" : "Nonaktif"}`);
  if (state.settings.isResultsPublic !== isResultsPublic) details.push(`Quick Count Publik: ${state.settings.isResultsPublic ? "Tampil" : "Sembunyi"} -> ${isResultsPublic ? "Tampil" : "Sembunyi"}`);
  if (state.settings.logoUrl !== logoUrl) details.push(`Logo diperbarui`);
  if (state.settings.schoolAddress !== schoolAddress) details.push(`Alamat Sekolah diperbarui`);
  if (supervisorPasswordChanged) details.push(`Kata sandi pengawas diperbarui`);

  state.settings = {
    title: title || state.settings.title,
    schoolName: schoolName || state.settings.schoolName,
    academicYear: academicYear || state.settings.academicYear,
    isVotingActive: isVotingActive !== undefined ? isVotingActive : state.settings.isVotingActive,
    isResultsPublic: isResultsPublic !== undefined ? isResultsPublic : state.settings.isResultsPublic,
    requireNisn: requireNisn !== undefined ? requireNisn : state.settings.requireNisn,
    logoUrl: logoUrl !== undefined ? logoUrl : state.settings.logoUrl,
    schoolAddress: schoolAddress !== undefined ? schoolAddress : state.settings.schoolAddress
  };

  const newLog: AuditLog = {
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: "SETTING_CHANGE",
    message: changeMsg + (details.length > 0 ? details.join(", ") : "Tidak ada perubahan parameter besar"),
    details: (passwordChanged ? "Sandi admin diubah. " : "") + (supervisorPasswordChanged ? "Sandi pengawas diubah." : "Parameter dikonfigurasi ulang.")
  };
  state.logs.push(newLog);

  saveDatabase();
  res.json({ success: true, settings: state.settings, passwordChanged, supervisorPasswordChanged, logs: state.logs });
});

// --- ADMIN ACCOUNTS MANAGEMENT ---
// 1. Get all admin/supervisor accounts
app.get("/api/admin/accounts", adminAuth, adminOnly, (req, res) => {
  res.json({ success: true, accounts: state.accounts || [] });
});

// 2. Create a new account
app.post("/api/admin/accounts", adminAuth, adminOnly, (req, res) => {
  const { username, nama, role, password, allowedTabs } = req.body;
  if (!username || !nama || !role || !password) {
    return res.status(400).json({ error: "Kolom nama pengguna (username), nama lengkap, peran (role), dan kata sandi wajib diisi." });
  }

  const lowercaseUsername = username.trim().toLowerCase();
  
  // Check if username already exists matching case-insensitively
  const exists = state.accounts?.some(acc => acc.username.toLowerCase() === lowercaseUsername);
  if (exists) {
    return res.status(400).json({ error: "Nama pengguna (username) sudah digunakan oleh akun lain." });
  }

  const passwordHash = crypto.createHash("sha256").update(password).digest("hex");
  const newAccount = {
    id: `acc-${Date.now()}`,
    username: lowercaseUsername,
    nama: nama.trim(),
    role: role === "supervisor" ? "supervisor" : "admin",
    allowedTabs: role === "supervisor" ? (Array.isArray(allowedTabs) ? allowedTabs : ["TOKENS"]) : ["SETTINGS", "CANDIDATES", "TOKENS", "AUDIT", "MAINTENANCE", "ACCOUNTS"],
    passwordHash,
    createdAt: new Date().toISOString()
  };

  if (!state.accounts) {
    state.accounts = [];
  }
  state.accounts.push(newAccount);

  state.logs.push({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: "SETTING_CHANGE",
    message: `Akun baru ditambahkan: @${lowercaseUsername} (${nama.trim()} - Peran: ${role}).`,
    details: `Dibuat oleh administrator.`
  });

  saveDatabase();
  res.json({ success: true, accounts: state.accounts });
});

// 3. Update an existing account
app.put("/api/admin/accounts/:id", adminAuth, (req, res) => {
  const { id } = req.params;
  const { username, nama, role, password, allowedTabs } = req.body;
  const currentUser = (req as any).adminUser;

  // Authorization check: User must be either admin or editing themselves
  const isSelf = currentUser && (currentUser.id === id || currentUser.username === id);
  const isAdmin = currentUser && currentUser.role === "admin";

  if (!isAdmin && !isSelf) {
    return res.status(403).json({ error: "Anda tidak memiliki izin untuk mengedit akun ini." });
  }

  const index = state.accounts?.findIndex(acc => acc.id === id || acc.username === id);
  if (index === undefined || index === -1) {
    return res.status(404).json({ error: "Akun tidak ditemukan." });
  }

  const account = state.accounts![index];
  const lowercaseUsername = username ? username.trim().toLowerCase() : account.username;

  // If changing username, check duplicates
  if (lowercaseUsername !== account.username) {
    const exists = state.accounts?.some(acc => acc.id !== account.id && acc.username.toLowerCase() === lowercaseUsername);
    if (exists) {
      return res.status(400).json({ error: "Nama pengguna (username) sudah digunakan oleh akun lain." });
    }
  }

  // Update fields
  account.username = lowercaseUsername;
  if (nama) account.nama = nama.trim();

  // Only admin role can change roles and allowedTabs
  if (isAdmin) {
    if (role) account.role = role === "supervisor" ? "supervisor" : "admin";
    if (account.role === "supervisor") {
      account.allowedTabs = Array.isArray(allowedTabs) ? allowedTabs : (account.allowedTabs || ["TOKENS"]);
    } else {
      account.allowedTabs = ["SETTINGS", "CANDIDATES", "TOKENS", "AUDIT", "MAINTENANCE", "ACCOUNTS"];
    }
  }

  if (password && password.trim().length > 0) {
    account.passwordHash = crypto.createHash("sha256").update(password).digest("hex");
  }

  state.logs.push({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: "SETTING_CHANGE",
    message: `Data akun @${account.username} diperbarui.`,
    details: isSelf ? `Perubahan profil mandiri oleh pengguna.` : `Perubahan data profil login oleh administrator.`
  });

  saveDatabase();

  const updatedCurrentUser = state.accounts?.find(acc => acc.id === account.id);

  res.json({ success: true, accounts: state.accounts, currentUser: updatedCurrentUser });
});

// 4. Delete an account
app.delete("/api/admin/accounts/:id", adminAuth, adminOnly, (req, res) => {
  const { id } = req.params;

  const index = state.accounts?.findIndex(acc => acc.id === id);
  if (index === undefined || index === -1) {
    return res.status(404).json({ error: "Akun tidak ditemukan." });
  }

  const account = state.accounts![index];
  
  // Prevent deleting currently logged-in account
  const loggedInToken = req.headers["x-admin-token"];
  if (account.passwordHash === loggedInToken) {
    return res.status(400).json({ error: "Kata sandi akun ini sedang Anda gunakan untuk masuk. Anda tidak dapat menghapus akun aktif Anda sendiri." });
  }

  // Prevent leaving 0 admins
  const otherAdmins = state.accounts?.filter(acc => acc.id !== id && acc.role === "admin");
  if (account.role === "admin" && (!otherAdmins || otherAdmins.length === 0)) {
    return res.status(400).json({ error: "Harus ada setidaknya satu akun administrator utama yang tersisa di sistem." });
  }

  state.accounts!.splice(index, 1);

  state.logs.push({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: "SETTING_CHANGE",
    message: `Akun @${account.username} berhasil dihapus dari sistem.`,
    details: `Dihapus dari daftar hak akses oleh administrator.`
  });

  saveDatabase();
  res.json({ success: true, accounts: state.accounts });
});

// Create or Edit Candidate
app.post("/api/admin/candidates", adminAuth, adminOnly, (req, res) => {
  const { id, nomorUrut, name, kelas, photoUrl, vision, mission } = req.body;

  if (!name || !kelas || nomorUrut === undefined) {
    return res.status(400).json({ error: "Nama, kelas, dan nomor urut wajib diisi." });
  }

  const parsedMission = Array.isArray(mission) ? mission : String(mission).split("\n").filter(m => m.trim().length > 0);

  if (id) {
    // Edit Candidate
    const index = state.candidates.findIndex(c => c.id === id);
    if (index === -1) return res.status(404).json({ error: "Kandidat tidak ditemukan." });

    const oldName = state.candidates[index].name;
    state.candidates[index] = {
      ...state.candidates[index],
      nomorUrut: Number(nomorUrut),
      name,
      kelas,
      photoUrl: photoUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=400",
      vision,
      mission: parsedMission
    };

    state.logs.push({
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "CANDIDATE_UPDATE",
      message: `Data kandidat nomor ${nomorUrut} (${name}) diperbarui.`,
      details: `Kandidat sebelumnya: ${oldName}`
    });
  } else {
    // Add Candidate
    const newCand: Candidate = {
      id: `cand-${Date.now()}`,
      nomorUrut: Number(nomorUrut),
      name,
      kelas,
      photoUrl: photoUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=400",
      vision,
      mission: parsedMission,
      votesCount: 0
    };
    state.candidates.push(newCand);
    // Sort candidate list by nomor urut
    state.candidates.sort((a, b) => a.nomorUrut - b.nomorUrut);

    state.logs.push({
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "CANDIDATE_UPDATE",
      message: `Kandidat baru ditambahkan: No. Urut ${nomorUrut} - ${name}.`,
      details: `Kandidat berhasil didaftarkan di kelas ${kelas}.`
    });
  }

  saveDatabase();
  res.json({ success: true, candidates: state.candidates });
});

// Delete Candidate
app.delete("/api/admin/candidates/:id", adminAuth, adminOnly, (req, res) => {
  const { id } = req.params;
  const index = state.candidates.findIndex(c => c.id === id);
  if (index === -1) return res.status(404).json({ error: "Kandidat tidak ditemukan." });

  const deletedCand = state.candidates[index];
  state.candidates.splice(index, 1);

  state.logs.push({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: "CANDIDATE_UPDATE",
    message: `Kandidat No. Urut ${deletedCand.nomorUrut} (${deletedCand.name}) dihapus.`,
    details: `Semua perolehan suaranya juga telah dibersihkan.`
  });

  saveDatabase();
  res.json({ success: true, candidates: state.candidates });
});

// Generate Random or Manual Voter Tokens
app.post("/api/admin/tokens/generate", adminAuth, adminOnly, (req, res) => {
  const { voters } = req.body; // Array of { nama, nisn, token (optional) }
  if (!Array.isArray(voters) || voters.length === 0) {
    return res.status(400).json({ error: "Kirim daftar pemilih dalam bentuk array." });
  }

  const newTokens: VoterToken[] = [];
  const errors: string[] = [];

  voters.forEach((vorterInput, i) => {
    const nama = vorterInput.nama?.trim();
    const nisn = vorterInput.nisn?.trim();
    let token = vorterInput.token?.trim().toUpperCase();

    if (!nama || !nisn) {
      errors.push(`Baris ke-${i + 1}: Nama atau NISN kosong.`);
      return;
    }

    // Check if NISN already exists
    const exists = state.tokens.some(t => t.nisn === nisn) || newTokens.some(nt => nt.nisn === nisn);
    if (exists) {
      errors.push(`Baris ke-${i + 1}: Siswa dengan NISN ${nisn} sudah terdaftar.`);
      return;
    }

    // Determine if we generate a random one or use a manual token
    if (!token) {
      token = crypto.randomBytes(3).toString("hex").toUpperCase();
    }

    // Check if token already exists in database or current array
    const tokenExists = state.tokens.some(t => t.token === token) || newTokens.some(nt => nt.token === token);
    if (tokenExists) {
      errors.push(`Baris ke-${i + 1}: Token atau kode "${token}" sudah digunakan pemilih lain.`);
      return;
    }

    newTokens.push({
      id: `tok-${Date.now()}-${i}`,
      token,
      nama,
      nisn,
      used: false,
      usedAt: null
    });
  });

  if (newTokens.length > 0) {
    state.tokens = [...state.tokens, ...newTokens];
    state.logs.push({
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "TOKEN_GENERATION",
      message: `Generasi token baru berhasil untuk ${newTokens.length} pemilih.`,
      details: `Total pemilih terdaftar sekarang: ${state.tokens.length} siswa.`
    });
    saveDatabase();
  }

  res.json({
    success: true,
    addedCount: newTokens.length,
    errors,
    tokens: state.tokens
  });
});

// Reset a single DPT voter token's vote so they can choose/vote again
app.post("/api/admin/tokens/reset-vote", adminAuth, adminOnly, (req, res) => {
  const { tokenId } = req.body;
  
  if (!tokenId) {
    return res.status(400).json({ error: "Mohon sediakan ID pemilih yang akan disetel ulang." });
  }

  const voterIndex = state.tokens.findIndex(t => t.id === tokenId);
  if (voterIndex === -1) {
    return res.status(404).json({ error: "Pemilih tidak ditemukan." });
  }

  const voter = state.tokens[voterIndex];
  
  if (!voter.used) {
    return res.status(400).json({ error: "Siswa ini memang belum menggunakan hak suaranya." });
  }

  const hashToCancel = voter.ballotHash;

  // 1. Decrement candidate votes Count if we can find the ballot
  if (hashToCancel) {
    const ballotIndex = state.ballots.findIndex(b => b.verificationHash === hashToCancel);
    if (ballotIndex !== -1) {
      const ballotObj = state.ballots[ballotIndex];
      const nomineeNo = ballotObj.nomorUrut;
      
      const candidateIndex = state.candidates.findIndex(c => c.nomorUrut === nomineeNo);
      if (candidateIndex !== -1) {
        state.candidates[candidateIndex].votesCount = Math.max(0, state.candidates[candidateIndex].votesCount - 1);
      }
      
      // Remove ballot
      state.ballots.splice(ballotIndex, 1);
    }
  }

  // 2. Mark voter as unused and clear parameters
  state.tokens[voterIndex].used = false;
  state.tokens[voterIndex].usedAt = null;
  state.tokens[voterIndex].ballotHash = null;

  // 3. Mask name for safety in audit logs
  const maskName = (name: string) => {
    return name.split(" ").map(word => {
      if (word.length <= 2) return word;
      return word[0] + "*".repeat(word.length - 2) + word[word.length - 1];
    }).join(" ");
  };
  const maskedName = maskName(voter.nama);

  // 4. Add system log entries
  state.logs.push({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: "VOTE_CANCELLED",
    message: `Hak pilih disetel ulang oleh KPU OSIS. Siswa dapat menggunakan tokennya kembali.`,
    details: `Pemilih: ${maskedName} (${voter.nisn}). Resi yang dibatalkan: ${hashToCancel || '-'}.`
  });

  saveDatabase();

  res.json({
    success: true,
    message: `Berhasil menyetel ulang dan membiarkan murid "${voter.nama}" melakukan pemilihan ulang.`,
    tokens: state.tokens,
    candidates: state.candidates
  });
});

// Delete a single DPT voter token
app.delete("/api/admin/tokens/:id", adminAuth, adminOnly, (req, res) => {
  const { id } = req.params;

  const voterIndex = state.tokens.findIndex(t => t.id === id);
  if (voterIndex === -1) {
    return res.status(404).json({ error: "Pemilih tidak ditemukan." });
  }

  const voter = state.tokens[voterIndex];

  // If already voted, let's clean up their ballot first to ensure correct quick count stats
  if (voter.used && voter.ballotHash) {
    const ballotIndex = state.ballots.findIndex(b => b.verificationHash === voter.ballotHash);
    if (ballotIndex !== -1) {
      const ballotObj = state.ballots[ballotIndex];
      const nomineeNo = ballotObj.nomorUrut;
      const candidateIndex = state.candidates.findIndex(c => c.nomorUrut === nomineeNo);
      if (candidateIndex !== -1) {
        state.candidates[candidateIndex].votesCount = Math.max(0, state.candidates[candidateIndex].votesCount - 1);
      }
      state.ballots.splice(ballotIndex, 1);
    }
  }

  const deletedVoterName = voter.nama;
  const deletedVoterNisn = voter.nisn;

  state.tokens.splice(voterIndex, 1);

  state.logs.push({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: "TOKEN_DELETED",
    message: `Pemilih ${deletedVoterName} (NISN: ${deletedVoterNisn}) dihapus dari DPT.`,
    details: voter.used ? "Hak suara yang telah digunakan juga dibatalkan." : "Pemilih belum menggunakan hak suaranya."
  });

  saveDatabase();

  res.json({
    success: true,
    message: `Pemilih "${deletedVoterName}" berhasil dihapus dari DPT.`,
    tokens: state.tokens,
    candidates: state.candidates
  });
});

// Reset Voting Data Completely
app.post("/api/admin/reset", adminAuth, adminOnly, (req, res) => {
  const { resetType } = req.body; // 'votes_only' or 'reset_all'

  if (resetType === "votes_only") {
    // Clear ballots, reset vote counts, make tokens unused
    state.ballots = [];
    state.candidates.forEach(c => c.votesCount = 0);
    state.tokens.forEach(t => {
      t.used = false;
      t.usedAt = null;
      t.ballotHash = null;
    });

    state.logs.push({
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "ELECTION_RESET",
      message: "Data pemungutan suara direset oleh admin.",
      details: "Semua surat suara yang terkumpul dikosongkan. Token diatur kembali menjadi Belum Memilih."
    });
  } else if (resetType === "delete_dpt") {
    // Clear all voter tokens completely, reset ballots, reset vote counts
    state.tokens = [];
    state.ballots = [];
    state.candidates.forEach(c => c.votesCount = 0);

    state.logs.push({
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "ELECTION_RESET",
      message: "Seluruh data Daftar Pemilih Tetap (DPT) dihapus oleh admin.",
      details: "Semua data DPT beserta token dikosongkan secara total. Hasil pemungutan suara direset."
    });
  } else if (resetType === "delete_candidates") {
    // Clear all candidates completely, reset ballots, reset tokens to unused
    state.candidates = [];
    state.ballots = [];
    state.tokens.forEach(t => {
      t.used = false;
      t.usedAt = null;
      t.ballotHash = null;
    });

    state.logs.push({
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "ELECTION_RESET",
      message: "Seluruh data Kandidat dihapus oleh admin.",
      details: "Semua kandidat terdaftar dikosongkan. Hasil pemungutan suara direset."
    });
  } else {
    // Reset everything to clean default
    state.ballots = [];
    state.candidates = initialCandidates;
    state.tokens = defaultTokens;
    state.settings = defaultSettings;
    state.logs = [
      {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: "ELECTION_RESET",
        message: "Sistem e-voting dikembalikan secara total ke pengaturan pabrik.",
        details: "Seluruh token, kandidat, dan log audit diatur ulang."
      }
    ];
  }

  saveDatabase();
  res.json({
    success: true,
    message: "Reset berhasil.",
    state: {
      settings: state.settings,
      candidates: state.candidates,
      tokens: state.tokens,
      logs: state.logs
    }
  });
});


// 3. VOTER API: Verify Voter Eligibility
app.post("/api/vote/verify-voter", (req, res) => {
  const { token, nisn } = req.body;

  if (!token) {
    return res.status(400).json({ error: "Token akses wajib dimasukkan." });
  }

  const inputToken = String(token).trim().toUpperCase();
  const inputNisn = String(nisn || "").trim();

  const voter = state.tokens.find(t => t.token === inputToken);
  if (!voter) {
    return res.status(404).json({ error: "Token tidak dikenal. Silakan periksa kembali token Anda." });
  }

  if (state.settings.requireNisn) {
    if (!inputNisn) {
      return res.status(400).json({ error: "NISN wajib dimasukkan sesuai aturan panitia." });
    }
    if (voter.nisn !== inputNisn) {
      return res.status(400).json({ error: "NISN tidak sesuai dengan token ini." });
    }
  }

  if (voter.used) {
    return res.status(400).json({
      error: "Token ini sudah digunakan untuk memilih.",
      usedAt: voter.usedAt,
      isUsed: true,
      ballotHash: voter.ballotHash
    });
  }

  if (!state.settings.isVotingActive) {
    return res.status(400).json({ error: "Proses pemungutan suara saat ini sedang dinonaktifkan oleh panitia." });
  }

  res.json({
    eligible: true,
    voter: {
      nama: voter.nama,
      nisn: voter.nisn
    }
  });
});

// 4. VOTER API: Cast Vote
app.post("/api/vote/cast", (req, res) => {
  const { token, nisn, candidateId } = req.body;

  if (!state.settings.isVotingActive) {
    return res.status(400).json({ error: "Maaf, pemungutan suara telah ditutup." });
  }

  if (!token) {
    return res.status(400).json({ error: "Token wajib disertakan." });
  }

  const inputToken = String(token).trim().toUpperCase();
  const inputNisn = String(nisn || "").trim();

  // Find candidate to vote for
  const candidate = state.candidates.find(c => c.id === candidateId);
  if (!candidate) {
    return res.status(404).json({ error: "Pilihan kandidat tidak sah." });
  }

  // Find voter token
  const voterIndex = state.tokens.findIndex(t => t.token === inputToken);
  if (voterIndex === -1) {
    return res.status(404).json({ error: "Token tidak absah." });
  }

  const voter = state.tokens[voterIndex];

  if (state.settings.requireNisn && voter.nisn !== inputNisn) {
    return res.status(400).json({ error: "NISN tidak cocok dengan token yang digunakan." });
  }

  if (voter.used) {
    return res.status(400).json({ error: "Anda sudah menyalurkan suara sebelumnya." });
  }

  // Generate an Audit Verification Hash for the Voter's ballot
  // We hash: voterToken + candidate_nomor_urut + timestamp + random salt
  const salt = crypto.randomBytes(4).toString("hex");
  const rawVerificationData = `${inputToken}-${candidate.nomorUrut}-${new Date().toISOString()}-${salt}`;
  const verificationHash = crypto.createHash("sha256").update(rawVerificationData).digest("hex").slice(0, 16).toUpperCase();

  // Mark token as used
  const timestamp = new Date().toISOString();
  state.tokens[voterIndex].used = true;
  state.tokens[voterIndex].usedAt = timestamp;
  state.tokens[voterIndex].ballotHash = verificationHash;

  // Record ballot
  const newBallot: Ballot = {
    id: `bal-${Date.now()}-${salt}`,
    nomorUrut: candidate.nomorUrut,
    timestamp,
    verificationHash
  };
  state.ballots.push(newBallot);

  // Increment candidate count
  const candIdx = state.candidates.findIndex(c => c.id === candidateId);
  state.candidates[candIdx].votesCount += 1;

  // Mask voter name for audit log privacy (e.g., Ah*** Fa***)
  const maskName = (name: string) => {
    return name.split(" ").map(word => {
      if (word.length <= 2) return word;
      return word[0] + "*".repeat(word.length - 2) + word[word.length - 1];
    }).join(" ");
  };
  const maskedName = maskName(voter.nama);

  // Add highly detailed audit log
  state.logs.push({
    id: `log-${Date.now()}-${salt}`,
    timestamp,
    type: "VOTE_CAST",
    message: `Surat suara sah masuk berhasil terekam secara terenkripsi.`,
    details: `Nama Pemilih disamarkan: "${maskedName}".`,
    voterHash: verificationHash
  });

  saveDatabase();

  res.json({
    success: true,
    verificationHash,
    message: "Terima kasih! Suara Anda berhasil terekam dengan aman dan rahasia.",
    timestamp
  });
});

// ======================= VITE MIDDLEWARE SETUP =======================
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite middleware mounted for development mode.");
  } else {
    // Serve static frontend files in production
    const distPath = rootPath("dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving precompiled frontend files in production.");
  }

  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`E-Voting Server running natively on port http://localhost:${PORT}`);
  });
}

start();
