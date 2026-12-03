import { api } from "./client";
import type {
  AdminStats,
  CreateSubAdminRequest,
  Deposit,
  OtpSettings,
  PaymentConfig,
  UpdateBalanceRequest,
  UpdateDepositStatusRequest,
  UpdateOtpSettingsRequest,
  UpdateRoleRequest,
  UpdateSubAdminRequest,
  UpdateWhatsAppSettingsRequest,
  UpdateWithdrawalStatusRequest,
  User,
  WhatsAppConfig,
  Withdrawal,
} from "./types";

export const adminApi = {
  stats() {
    return api.get<AdminStats>("/admin/stats");
  },

  getOtpSettings() {
    return api.get<OtpSettings>("/admin/otp-settings");
  },

  updateOtpSettings(body: UpdateOtpSettingsRequest) {
    return api.put<OtpSettings>("/admin/otp-settings", body);
  },

  getWhatsAppSettings() {
    return api.get<WhatsAppConfig>("/admin/whatsapp-settings");
  },

  updateWhatsAppSettings(body: UpdateWhatsAppSettingsRequest) {
    return api.put<WhatsAppConfig>("/admin/whatsapp-settings", body);
  },

  getPaymentConfig() {
    return api.get<PaymentConfig>("/admin/payment-config");
  },

  updatePaymentConfig(body: Partial<PaymentConfig>) {
    return api.put<PaymentConfig>("/admin/payment-config", body);
  },

  deposits() {
    return api.get<Deposit[]>("/admin/deposits");
  },

  updateDepositStatus(id: string, body: UpdateDepositStatusRequest) {
    return api.put<Deposit>(`/admin/deposits/${id}/status`, body);
  },

  withdrawals() {
    return api.get<Withdrawal[]>("/admin/withdrawals");
  },

  updateWithdrawalStatus(id: string, body: UpdateWithdrawalStatusRequest) {
    return api.put<Withdrawal>(`/admin/withdrawals/${id}/status`, body);
  },

  users() {
    return api.get<{ users: User[] }>("/admin/users");
  },

  updateUserBalance(id: string, body: UpdateBalanceRequest) {
    return api.put<{ user: User }>(`/admin/users/${id}/balance`, body);
  },

  updateUserRole(id: string, body: UpdateRoleRequest) {
    return api.put<{ user: User }>(`/admin/users/${id}/role`, body);
  },

  toggleSuspendUser(id: string) {
    return api.put<{ user: User }>(`/admin/users/${id}/suspend`);
  },

  deleteUser(id: string) {
    return api.delete<null>(`/admin/users/${id}`);
  },

  resetDatabase() {
    return api.post<null>("/admin/reset-database");
  },

  subAdmins() {
    return api.get<User[]>("/admin/subadmins");
  },

  createSubAdmin(body: CreateSubAdminRequest) {
    return api.post<User>("/admin/subadmins", body);
  },

  updateSubAdmin(id: string, body: UpdateSubAdminRequest) {
    return api.put<User>(`/admin/subadmins/${id}`, body);
  },

  deleteSubAdmin(id: string) {
    return api.delete<null>(`/admin/subadmins/${id}`);
  },
};
