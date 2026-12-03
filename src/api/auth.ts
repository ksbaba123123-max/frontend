import { api, clearAuth, setStoredUser, setToken } from "./client";
import type {
  AuthUserPayload,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  ResetPasswordRequest,
  SendOtpRequest,
  SendOtpResponse,
  User,
  VerifyOtpRequest,
  VerifyOtpResponse,
  WhatsAppConfig,
} from "./types";

function persistSession(payload: AuthUserPayload): AuthUserPayload {
  setToken(payload.token);
  setStoredUser(payload.user);
  return payload;
}

export const authApi = {
  sendOtp(body: SendOtpRequest) {
    return api.post<SendOtpResponse>("/auth/send-otp", body, { auth: false });
  },

  verifyOtp(body: VerifyOtpRequest) {
    return api.post<VerifyOtpResponse>("/auth/verify-otp", body, { auth: false });
  },

  async register(body: RegisterRequest) {
    const data = await api.post<AuthUserPayload>("/auth/register", body, {
      auth: false,
    });
    return persistSession(data);
  },

  async login(body: LoginRequest) {
    const data = await api.post<LoginResponse>("/auth/login", body, {
      auth: false,
    });
    if ("token" in data && data.token) {
      return persistSession(data);
    }
    return data;
  },

  resetPassword(body: ResetPasswordRequest) {
    return api.post<null>("/auth/reset-password", body, { auth: false });
  },

  me() {
    return api.get<{ user: User }>("/auth/me");
  },

  whatsappConfig() {
    return api.get<WhatsAppConfig>("/auth/whatsapp-config", { auth: false });
  },

  /** Dev/admin utility — wipe backend data. Keep gated in UI. */
  clearDb() {
    return api.post<null>("/auth/clear-db", undefined, { auth: false });
  },

  logout() {
    clearAuth();
  },
};
