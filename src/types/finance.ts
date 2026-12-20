import type { IconKey } from '../utils/customLogo';

export type TransactionType = 'income' | 'expense' | 'transfer';

export type WalletType = 'cash' | 'bank' | 'ewallet' | 'savings';

export type { BuiltinIconKey, IconKey } from '../utils/customLogo';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  balance: number;
  icon: IconKey;
  color: string;
  accountNumber?: string;
}

export interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense';
  icon: IconKey;
  color: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  walletId: string;
  toWalletId?: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  note: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  monthKey: string; // YYYY-MM
  limit: number;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // YYYY-MM-DD
  color: string;
  icon: IconKey;
}

export interface DebtPayment {
  id: string;
  debtId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  walletId?: string;
  transactionId?: string;
  note: string;
  createdAt?: string;
}

export interface DebtRecord {
  id: string;
  personName: string;
  kind: 'debt' | 'receivable'; // debt = Hutang saya, receivable = Piutang (orang hutang ke saya)
  amount: number;
  paidAmount?: number;
  payments?: DebtPayment[];
  dueDate?: string;
  walletId?: string;
  transactionId?: string;
  note: string;
  isPaid: boolean;
}

export interface RecurringBill {
  id: string;
  name: string;
  amount: number;
  categoryId: string;
  walletId: string;
  dueDay: number; // 1-31
  lastPaidMonth?: string; // YYYY-MM
}

export interface FinanceState {
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  debts: DebtRecord[];
  bills: RecurringBill[];
}

export interface MonthlySummary {
  monthKey: string;
  income: number;
  expense: number;
  net: number;
  savingsRate: number;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  color: string;
  icon: IconKey;
  total: number;
  percentage: number;
  count: number;
}

export interface BudgetStatus {
  budget: Budget;
  categoryName: string;
  categoryColor: string;
  categoryIcon: IconKey;
  spent: number;
  remaining: number;
  percentage: number;
  status: 'safe' | 'warning' | 'exceeded';
}

export type TransactionSortBy = 'newest' | 'oldest' | 'highest' | 'lowest';

export interface TransactionFilters {
  search?: string;
  type?: TransactionType | 'all';
  walletId?: string;
  categoryId?: string;
  monthKey?: string; // YYYY-MM or 'all'
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  sortBy?: TransactionSortBy;
}
