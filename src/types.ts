/**
 * Types definition for E-Voting Ketua OSIS
 */

export interface Candidate {
  id: string; // unique candidate ID
  nomorUrut: number; // candidate sequential number (e.g. 1, 2, 3)
  name: string;
  kelas: string;
  photoUrl: string;
  vision: string;
  mission: string[]; // list of mission points
  votesCount: number; // cache count of votes
}

export interface VoterToken {
  id: string; // unique ID
  token: string; // 6-character random alphanumeric or similar
  nama: string; // student's name
  nisn: string; // student's school identifier number
  used: boolean;
  usedAt: string | null;
  ballotHash?: string | null; // cryptographic-like verification hash
}

export interface Ballot {
  id: string; // random UUID
  nomorUrut: number; // who they voted for
  timestamp: string;
  verificationHash: string; // SHA256/MD5 representation for voters to verify their vote on the audit trail
}

export interface AuditLog {
  id: string;
  timestamp: string;
  type: 'VOTE_CAST' | 'TOKEN_GENERATION' | 'TOKEN_DELETED' | 'CANDIDATE_UPDATE' | 'ELECTION_RESET' | 'SETTING_CHANGE' | 'SYSTEM_START' | 'VOTE_CANCELLED';
  message: string;
  details: string; // extra metadata
  voterHash?: string; // used for voters to trace their votes
}

export interface ElectionSettings {
  title: string;
  schoolName: string;
  academicYear: string;
  isVotingActive: boolean;
  isResultsPublic: boolean;
  requireNisn: boolean; // whether voter needs to enter NISN alongside token
  logoUrl?: string; // custom school/organization logo
  schoolAddress?: string; // address of the school/organization
}

export interface ServerState {
  candidates: Candidate[];
  tokens: VoterToken[];
  ballots: Ballot[];
  logs: AuditLog[];
  settings: ElectionSettings;
}

export interface AdminAccount {
  id: string;
  username: string;
  nama: string;
  role: 'admin' | 'supervisor';
  passwordHash: string;
  createdAt: string;
}

