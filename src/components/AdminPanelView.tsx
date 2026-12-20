import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  adminDeleteUserCloudData,
  adminListAllUsers,
  AdminManagedAccount,
  adminSetUserDisabled,
} from '../services/firestoreFinance';
import { ADMIN_EMAIL, AuthUser } from '../utils/auth';
import { formatDateTimeLabel, formatRupiah } from '../utils/finance';
import { ConfirmDialog } from './ConfirmDialog';
import { UserAvatar } from './UserAvatar';

interface AdminPanelViewProps {
  currentUser: AuthUser;
  onBack?: () => void;
  onOpenSettings?: () => void;
}

function formatIsoDateTime(iso: string): string {
  const dateObj = new Date(iso);
  if (Number.isNaN(dateObj.getTime())) return '-';
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  const hh = String(dateObj.getHours()).padStart(2, '0');
  const mm = String(dateObj.getMinutes()).padStart(2, '0');
  return formatDateTimeLabel(`${y}-${m}-${d}`, `${hh}:${mm}`);
}

export function AdminPanelView({ currentUser, onBack, onOpenSettings }: AdminPanelViewProps) {
  const [accounts, setAccounts] = useState<AdminManagedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'disabled'>('all');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{
    action: 'disable' | 'enable' | 'delete';
    account: AdminManagedAccount;
  } | null>(null);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await adminListAllUsers();
      setAccounts(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat daftar akun pengguna. Pastikan Firestore Rules terbaru sudah dipublish.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (statusFilter === 'active' && acc.disabled) return false;
      if (statusFilter === 'disabled' && !acc.disabled) return false;
      if (!q) return true;
      return (
        acc.name.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.uid.toLowerCase().includes(q)
      );
    });
  }, [accounts, search, statusFilter]);

  const stats = useMemo(() => {
    let activeCount = 0;
    let disabledCount = 0;
    let totalTransactions = 0;
    let totalBalanceAll = 0;
    for (const acc of accounts) {
      if (acc.disabled) disabledCount++;
      else activeCount++;
      totalTransactions += acc.transactionCount;
      totalBalanceAll += acc.totalBalance;
    }
    return {
      totalUsers: accounts.length,
      activeCount,
      disabledCount,
      totalTransactions,
      totalBalanceAll,
    };
  }, [accounts]);

  const executeConfirmAction = async () => {
    if (!confirmTarget) return;
    const { action, account } = confirmTarget;
    setConfirmTarget(null);
    setBusyUid(account.uid);
    setError('');
    setNotice('');
    try {
      if (action === 'disable' || action === 'enable') {
        const nextDisabled = action === 'disable';
        await adminSetUserDisabled(account.uid, nextDisabled);
        setAccounts((prev) =>
          prev.map((a) => (a.uid === account.uid ? { ...a, disabled: nextDisabled } : a))
        );
        setNotice(
          nextDisabled
            ? `Akun "${account.name}" (${account.email}) telah dinonaktifkan.`
            : `Akun "${account.name}" (${account.email}) telah diaktifkan kembali.`
        );
      } else if (action === 'delete') {
        await adminDeleteUserCloudData(account.uid);
        setAccounts((prev) => prev.filter((a) => a.uid !== account.uid));
        setNotice(
          `Seluruh data Cloud dan profil akun "${account.name}" (${account.email}) berhasil dihapus.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menjalankan aksi pengelola.');
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
        <div className="flex items-center gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-[#C4B5FD] text-black border-2 border-black nb-shadow-xs flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-xl font-display font-extrabold text-black">Panel Admin &amp; Kelola Akun</h1>
            <p className="text-sm font-medium text-neutral-600 mt-0.5">
              Pengelola {currentUser.identifier} · Pantau pengguna, nonaktifkan akses, atau hapus data akun
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="btn-press h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl border-2 border-black bg-white hover:bg-[#FDE047] hover:text-black nb-shadow-xs text-black text-xs sm:text-sm font-bold whitespace-nowrap"
            >
              <Settings className="w-4 h-4" />
              <span>Pengaturan</span>
            </button>
          )}
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="btn-press h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl border-2 border-black bg-white hover:bg-[#FDE047] hover:text-black nb-shadow-xs text-black text-xs sm:text-sm font-bold whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Beranda</span>
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              void loadAccounts();
            }}
            className="btn-press h-10 inline-flex items-center gap-2 px-4 rounded-xl border-2 border-black bg-[#34D399] hover:bg-[#10B981] disabled:opacity-60 text-black nb-shadow-xs text-xs sm:text-sm font-extrabold whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Memuat...' : 'Muat Ulang'}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white nb-card-sm rounded-2xl p-4 sm:p-5 interactive-card">
          <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-600">Total Akun Terdaftar</div>
          <div className="text-2xl font-extrabold font-mono text-black tabular-nums mt-1.5">
            {stats.totalUsers}
          </div>
        </div>
        <div className="bg-white nb-card-sm rounded-2xl p-4 sm:p-5 interactive-card">
          <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-600">Status Aktif / Nonaktif</div>
          <div className="text-base sm:text-lg font-extrabold font-mono tabular-nums mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="text-emerald-700">{stats.activeCount} Aktif</span>
            <span className="text-neutral-400">/</span>
            <span className="text-rose-600">{stats.disabledCount} Nonaktif</span>
          </div>
        </div>
        <div className="bg-white nb-card-sm rounded-2xl p-4 sm:p-5 interactive-card">
          <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-600">Total Transaksi Cloud</div>
          <div className="text-2xl font-extrabold font-mono text-black tabular-nums mt-1.5">
            {stats.totalTransactions}
          </div>
        </div>
        <div className="bg-[#34D399] text-black nb-card-sm rounded-2xl p-4 sm:p-5 interactive-card">
          <div className="text-xs font-extrabold uppercase tracking-wider text-black">Total Saldo Semua Akun</div>
          <div className="text-base sm:text-lg font-extrabold font-mono text-black tabular-nums mt-1.5 break-words">
            {formatRupiah(stats.totalBalanceAll)}
          </div>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-[#FDE047] text-black nb-card-sm rounded-2xl p-4 sm:px-5 flex items-start gap-3 text-xs font-semibold leading-relaxed">
        <ShieldAlert className="w-4 h-4 text-black shrink-0 mt-0.5" />
        <div>
          Menu ini khusus untuk akun pengelola <strong>{ADMIN_EMAIL}</strong>. Menonaktifkan akun akan memblokir akses workspace pengguna tersebut seketika, sedangkan menghapus data akun akan membersihkan profil dan seluruh catatan keuangannya di Cloud Firestore.
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm font-bold text-black bg-[#FB7185] border-2 border-black nb-shadow-xs rounded-2xl px-4 py-3">
          {error}
        </p>
      )}
      {notice && (
        <p className="text-sm font-bold text-black bg-[#34D399] border-2 border-black nb-shadow-xs rounded-2xl px-4 py-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </p>
      )}

      {/* Search & Filter */}
      <div className="bg-white nb-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-black absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, atau UID pengguna..."
            aria-label="Cari akun pengguna"
            className="w-full h-11 pl-10 pr-4 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl focus:outline-none focus:bg-[#FFFBEB]"
          />
        </div>
        <div className="h-11 grid grid-cols-3 sm:flex items-center gap-1 p-1 bg-neutral-100 border-2 border-black rounded-xl shrink-0">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'active', label: 'Aktif' },
              { id: 'disabled', label: 'Nonaktif' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`btn-press h-full px-3 rounded-lg text-xs font-bold flex items-center justify-center ${
                statusFilter === tab.id
                  ? 'bg-[#FDE047] text-black border-2 border-black font-extrabold'
                  : 'text-neutral-700 hover:text-black border-2 border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Account List */}
      <div className="bg-white nb-card rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm font-bold text-neutral-600">
            Memuat daftar akun pengguna dari Cloud...
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="w-8 h-8 text-neutral-400 mx-auto" />
            <p className="text-sm font-bold text-neutral-600">
              Tidak ada akun yang cocok dengan pencarian Anda.
            </p>
          </div>
        ) : (
          <div className="divide-y-2 divide-neutral-200">
            {filteredAccounts.map((acc) => {
              const isSelf =
                acc.uid === currentUser.id || acc.email.trim().toLowerCase() === ADMIN_EMAIL;
              const isBusy = busyUid === acc.uid;

              return (
                <div
                  key={acc.uid}
                  className="p-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FEF9C3]/40 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <UserAvatar
                      name={acc.name}
                      avatarUrl={acc.avatarUrl}
                      className="w-11 h-11 rounded-xl text-sm shrink-0"
                    />
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-black truncate">
                          {acc.name}
                        </span>
                        {isSelf && (
                          <span className="px-2 py-0.5 rounded-md bg-[#C4B5FD] text-black border border-black text-[10px] font-extrabold">
                            Admin Utama
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-md border border-black text-[10px] font-extrabold ${
                            acc.disabled
                              ? 'bg-[#FB7185] text-black'
                              : 'bg-[#34D399] text-black'
                          }`}
                        >
                          {acc.disabled ? 'Dinonaktifkan' : 'Aktif'}
                        </span>
                      </div>

                      <div className="text-xs text-neutral-700 font-semibold truncate">
                        {acc.email}
                      </div>

                      <div className="text-[11px] font-medium text-neutral-600 flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
                        <span>Bergabung: {formatIsoDateTime(acc.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{acc.walletCount} dompet</span>
                        <span aria-hidden="true">·</span>
                        <span>{acc.transactionCount} transaksi</span>
                        <span aria-hidden="true">·</span>
                        <span>{acc.debtCount} utang/piutang</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-extrabold font-mono text-black">
                          Saldo: {formatRupiah(acc.totalBalance)}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-neutral-500 truncate">
                        UID: {acc.uid}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 lg:justify-end">
                    {isSelf ? (
                      <span className="text-xs font-bold text-neutral-500 px-2">
                        Akun pengelola aktif
                      </span>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            setConfirmTarget({
                              action: acc.disabled ? 'enable' : 'disable',
                              account: acc,
                            })
                          }
                          className={`btn-press inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 border-black nb-shadow-xs text-xs font-extrabold text-black disabled:opacity-60 ${
                            acc.disabled
                              ? 'bg-[#34D399] hover:bg-[#10B981]'
                              : 'bg-[#FDE047] hover:bg-yellow-300'
                          }`}
                        >
                          {acc.disabled ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Ban className="w-3.5 h-3.5" />
                          )}
                          <span>{acc.disabled ? 'Aktifkan' : 'Nonaktifkan'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            setConfirmTarget({
                              action: 'delete',
                              account: acc,
                            })
                          }
                          className="btn-press inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FB7185] hover:bg-rose-400 text-black border-2 border-black nb-shadow-xs text-xs font-extrabold disabled:opacity-60"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isBusy ? 'Memproses...' : 'Hapus Data Akun'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={confirmTarget !== null}
        variant={confirmTarget?.action === 'enable' ? 'primary' : 'danger'}
        title={
          confirmTarget?.action === 'disable'
            ? 'Nonaktifkan Akun Pengguna?'
            : confirmTarget?.action === 'enable'
            ? 'Aktifkan Kembali Akun?'
            : 'Hapus Seluruh Data Akun Ini?'
        }
        description={
          confirmTarget
            ? confirmTarget.action === 'disable'
              ? `Akun "${confirmTarget.account.name}" (${confirmTarget.account.email}) akan diblokir sementara dari ruang kerja Catatan sampai Anda mengaktifkannya kembali.`
              : confirmTarget.action === 'enable'
              ? `Pulihkan akses untuk akun "${confirmTarget.account.name}" (${confirmTarget.account.email})?`
              : `Seluruh data Cloud (${confirmTarget.account.walletCount} dompet, ${confirmTarget.account.transactionCount} transaksi, profil, utang/piutang) milik "${confirmTarget.account.name}" (${confirmTarget.account.email}) akan dihapus permanen.`
            : ''
        }
        confirmLabel={
          confirmTarget?.action === 'disable'
            ? 'Ya, Nonaktifkan'
            : confirmTarget?.action === 'enable'
            ? 'Ya, Aktifkan'
            : 'Ya, Hapus Data Akun'
        }
        onCancel={() => setConfirmTarget(null)}
        onConfirm={() => {
          void executeConfirmAction();
        }}
      />
    </div>
  );
}
