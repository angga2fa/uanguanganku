import { Category, FinanceState } from '../types/finance';

export const DEFAULT_CATEGORIES: Category[] = [
  // Expense categories
  { id: 'cat-makan', name: 'Makan & Minum', type: 'expense', icon: 'utensils', color: '#E11D48' },
  { id: 'cat-kopi', name: 'Kopi & Jajan', type: 'expense', icon: 'coffee', color: '#B45309' },
  { id: 'cat-grosir', name: 'Belanja Harian', type: 'expense', icon: 'shopping-cart', color: '#D97706' },
  { id: 'cat-belanja', name: 'Belanja & Gaya Hidup', type: 'expense', icon: 'shopping-bag', color: '#EC4899' },
  { id: 'cat-transport', name: 'Transportasi', type: 'expense', icon: 'car', color: '#0284C7' },
  { id: 'cat-bbm', name: 'BBM & Parkir', type: 'expense', icon: 'fuel', color: '#0369A1' },
  { id: 'cat-tagihan', name: 'Listrik, Air & Tagihan', type: 'expense', icon: 'zap', color: '#7C3AED' },
  { id: 'cat-internet', name: 'Internet & Pulsa', type: 'expense', icon: 'wifi', color: '#0EA5E9' },
  { id: 'cat-hunian', name: 'Rumah & Sewa', type: 'expense', icon: 'home', color: '#0D9488' },
  { id: 'cat-kesehatan', name: 'Kesehatan & Obat', type: 'expense', icon: 'heart-pulse', color: '#16A34A' },
  { id: 'cat-pendidikan', name: 'Pendidikan & Buku', type: 'expense', icon: 'graduation-cap', color: '#2563EB' },
  { id: 'cat-hiburan', name: 'Hiburan & Langganan', type: 'expense', icon: 'film', color: '#DB2777' },
  { id: 'cat-travel', name: 'Liburan & Perjalanan', type: 'expense', icon: 'plane', color: '#0891B2' },
  { id: 'cat-olahraga', name: 'Olahraga & Kebugaran', type: 'expense', icon: 'dumbbell', color: '#4F46E5' },
  { id: 'cat-keluarga', name: 'Keluarga & Anak', type: 'expense', icon: 'baby', color: '#F97316' },
  { id: 'cat-perawatan', name: 'Perawatan Diri', type: 'expense', icon: 'sparkles', color: '#C026D3' },
  { id: 'cat-cicilan', name: 'Cicilan & Kredit', type: 'expense', icon: 'credit-card', color: '#DC2626' },
  { id: 'cat-sosial', name: 'Sedekah & Sosial', type: 'expense', icon: 'hand-heart', color: '#10B981' },
  { id: 'cat-lainnya-out', name: 'Lainnya', type: 'expense', icon: 'more-horizontal', color: '#64748B' },
  // Income categories
  { id: 'cat-gaji', name: 'Gaji Bulanan', type: 'income', icon: 'briefcase', color: '#059669' },
  { id: 'cat-usaha', name: 'Usaha & Penjualan', type: 'income', icon: 'store', color: '#16A34A' },
  { id: 'cat-freelance', name: 'Freelance & Proyek', type: 'income', icon: 'laptop', color: '#0284C7' },
  { id: 'cat-investasi', name: 'Hasil Investasi', type: 'income', icon: 'trending-up', color: '#0D9488' },
  { id: 'cat-bonus', name: 'Bonus & THR', type: 'income', icon: 'award', color: '#D97706' },
  { id: 'cat-hadiah', name: 'Hadiah & Cashback', type: 'income', icon: 'gift', color: '#DB2777' },
  { id: 'cat-sewa-in', name: 'Pendapatan Sewa', type: 'income', icon: 'building-2', color: '#0891B2' },
  { id: 'cat-refund', name: 'Pengembalian Dana', type: 'income', icon: 'rotate-ccw', color: '#7C3AED' },
  { id: 'cat-lainnya-in', name: 'Pemasukan Lain', type: 'income', icon: 'more-horizontal', color: '#64748B' },
];

export function createEmptyState(): FinanceState {
  return {
    wallets: [],
    categories: DEFAULT_CATEGORIES,
    transactions: [],
    budgets: [],
    goals: [],
    debts: [],
    bills: [],
  };
}
