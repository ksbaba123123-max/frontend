/**
 * API contracts aligned with backend ResponseView + controllers.
 * Base path: /api/v1
 * Auth: Authorization: Bearer <jwt>
 */

export type UserRole = "user" | "admin" | "superadmin" | "subadmin" | "agent";

export type TransactionStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
  errors?: unknown;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface User {
  id?: string;
  _id?: string;
  username: string;
  email?: string;
  name?: string;
  mobile: string;
  role: UserRole;
  permissions?: string[];
  walletBalance?: number;
  isVerified?: boolean;
  isSuspended?: boolean;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthUserPayload {
  token: string;
  user: User;
}

/* ── Auth DTOs ── */

export interface SendOtpRequest {
  mobile: string;
  purpose?: "verification" | "login" | "reset" | string;
}

export interface SendOtpResponse {
  mobile: string;
  otp?: string;
  defaultOtpNotice?: string;
  expiresAt: string;
}

export interface VerifyOtpRequest {
  mobile: string;
  otp: string;
}

export interface VerifyOtpResponse {
  mobile: string;
  verified: boolean;
}

export interface RegisterRequest {
  username: string;
  mobile: string;
  password: string;
  otp: string;
  email?: string;
  name?: string;
}

export interface LoginRequest {
  password: string;
  otp?: string;
  identifier?: string;
  username?: string;
  email?: string;
  mobile?: string;
}

export interface LoginRequiresOtp {
  requiresOtp: true;
  userKey: string;
  username: string;
  mobile: string;
  maskedMobile: string;
  otp?: string;
  otpNotice?: string;
}

export type LoginResponse = AuthUserPayload | LoginRequiresOtp;

export interface ResetPasswordRequest {
  otp: string;
  newPassword: string;
  identifier?: string;
  mobile?: string;
  username?: string;
}

export interface WhatsAppConfig {
  enabled: boolean;
  number: string;
  message?: string;
  defaultMessage?: string;
}

/* ── Payment / Deposit ── */

export interface PaymentConfig {
  upi: {
    upiId: string;
    accountName: string;
    qrImageUrl: string;
  };
  bank: {
    bankName: string;
    accountNumber: string;
    ifscCode: string;
    accountName: string;
  };
  paytm: {
    number: string;
    upiId: string;
    accountName: string;
  };
  limits: {
    minAmount: number;
    maxAmount: number;
  };
  rules: string[];
  whatsappNumber?: string;
}

export interface DepositRequest {
  amount: number;
  utr: string;
  proof?: string;
  method?: string;
  username?: string;
  mobile?: string;
}

export interface Deposit {
  _id: string;
  transactionNo: string;
  username: string;
  mobile: string;
  amount: number;
  utr: string;
  proof?: string;
  method?: string;
  status: TransactionStatus;
  date: string;
  createdAt?: string;
}

/* ── Withdrawal / Bank accounts ── */

export interface BankAccount {
  _id: string;
  userId?: string;
  username: string;
  mobile: string;
  accountType: string;
  name: string;
  accountNumber: string;
  ifscCode: string;
  withdrawPassword?: string;
  createdAt?: string;
}

export interface SaveAccountRequest {
  accountType?: string;
  name: string;
  accountNumber: string;
  ifscCode: string;
  withdrawPassword?: string;
  username?: string;
  mobile?: string;
}

export interface UpdateAccountRequest {
  name?: string;
  accountNumber?: string;
  ifscCode?: string;
  withdrawPassword?: string;
  accountType?: string;
}

export interface WithdrawRequest {
  amount: number;
  accountDetails: {
    name?: string;
    accountNumber: string;
    ifscCode?: string;
    mobile?: string;
  };
  withdrawPassword?: string;
  username?: string;
  mobile?: string;
}

export interface Withdrawal {
  _id: string;
  transactionNo: string;
  username: string;
  mobile: string;
  amount: number;
  account?: string;
  accountDetails: {
    name: string;
    accountNumber: string;
    ifscCode: string;
    mobile?: string;
  };
  status: TransactionStatus;
  date: string;
  createdAt?: string;
}

/* ── Admin ── */

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  totalBalance: number;
  whatsapp: WhatsAppConfig;
  defaultOtp: string;
  useDefaultOtp: boolean;
  dltEnabled: boolean;
  smsProvider: string;
  serverUptime: number;
  nodeEnv: string;
}

export interface OtpSettings {
  defaultOtp: string;
  useDefaultOtp: boolean;
  expiryMinutes: number;
  dlt: {
    enabled: boolean;
    entityId: string;
    headerId: string;
    templateId: string;
    smsProvider: string;
    smsApiKey?: string;
  };
}

export interface UpdateOtpSettingsRequest {
  defaultOtp?: string;
  useDefaultOtp?: boolean;
  expiryMinutes?: number;
  dlt?: Partial<OtpSettings["dlt"]>;
}

export interface UpdateWhatsAppSettingsRequest {
  number?: string;
  enabled?: boolean;
  defaultMessage?: string;
}

export interface UpdateBalanceRequest {
  amount: number;
}

export interface UpdateRoleRequest {
  role: UserRole;
}

export interface CreateSubAdminRequest {
  name: string;
  username: string;
  mobile: string;
  password: string;
  permissions?: string[];
}

export interface UpdateSubAdminRequest {
  name?: string;
  permissions?: string[];
  isSuspended?: boolean;
  password?: string;
}

export interface UpdateDepositStatusRequest {
  status: TransactionStatus;
}

export interface UpdateWithdrawalStatusRequest {
  status: TransactionStatus;
}

export interface HealthResponse {
  status: string;
  timestamp: string;
  service: string;
  dltStatus: string;
}
