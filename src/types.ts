export type UserRole = 'admin' | 'user';

export interface PublicProfile {
  uid: string;
  displayName?: string;
  photoURL?: string;
  role: UserRole;
  level: number;
  points: number;
  isVerified: boolean;
  verificationStatus: 'pending' | 'verified' | 'rejected';
}

export interface PrivateData {
  email: string;
  balance: number;
  cpf?: string;
  lastRouletteSpin?: string;
  lastDailyReward?: string;
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  depositLimitDaily?: number;
  depositLimitWeekly?: number;
  depositLimitMonthly?: number;
  lossLimitDaily?: number;
  selfExclusionUntil?: string;
}

export interface UserProfile extends PublicProfile, PrivateData {}

export interface BetEvent {
  id: string;
  title: string;
  description: string;
  odds: number;
  status: 'open' | 'closed' | 'resolved';
  result?: string;
  createdAt: string;
}

export interface UserBet {
  id: string;
  userId: string;
  eventId: string;
  amount: number;
  prediction: string;
  status: 'pending' | 'won' | 'lost';
  createdAt: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  amount: number;
  pixKey: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
}

export interface GameSession {
  id: string;
  userId: string;
  gameType: 'crash' | 'double' | 'slots' | 'mines';
  betAmount: number;
  payout: number;
  multiplier: number;
  outcome: string;
  createdAt: any;
}

export interface ChatMessage {
  id: string;
  userId: string;
  displayName: string;
  photoURL?: string;
  text: string;
  role: UserRole;
  level: number;
  createdAt: any;
}

export interface Deposit {
  id: string;
  userId: string;
  amount: number;
  method: 'pix' | 'card' | 'crypto';
  status: 'pending' | 'completed' | 'failed';
  createdAt: any;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}
