import { api } from "./client";
import type {
  BankAccount,
  Deposit,
  DepositRequest,
  PaymentConfig,
  SaveAccountRequest,
  UpdateAccountRequest,
  Withdrawal,
  WithdrawRequest,
} from "./types";

export const paymentApi = {
  getConfig() {
    return api.get<PaymentConfig>("/payment/config", { auth: false });
  },

  myDeposits(query?: { username?: string; mobile?: string }) {
    return api.get<Deposit[]>("/payment/my-deposits", { query });
  },

  submitDeposit(body: DepositRequest) {
    return api.post<Deposit>("/payment/deposit", body);
  },

  myWithdrawals(query?: { username?: string; mobile?: string }) {
    return api.get<Withdrawal[]>("/payment/my-withdrawals", { query });
  },

  submitWithdraw(body: WithdrawRequest) {
    return api.post<Withdrawal>("/payment/withdraw", body);
  },

  myAccounts(query?: { username?: string; mobile?: string }) {
    return api.get<BankAccount[]>("/payment/my-accounts", { query });
  },

  saveAccount(body: SaveAccountRequest) {
    return api.post<BankAccount>("/payment/save-account", body);
  },

  updateAccount(id: string, body: UpdateAccountRequest) {
    return api.put<BankAccount>(`/payment/account/${id}`, body);
  },

  deleteAccount(id: string) {
    return api.delete<null>(`/payment/account/${id}`);
  },
};
