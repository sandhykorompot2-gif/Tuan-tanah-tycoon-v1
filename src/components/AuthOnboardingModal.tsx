import {
  CheckCircle2,
  Globe,
  KeyRound,
  LogIn,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { formatFirebaseAuthError } from '../tycoon/firebase';

interface AuthOnboardingModalProps {
  firebaseUser?: {
    uid: string;
    email?: string | null;
    displayName?: string | null;
    emailVerified?: boolean;
  } | null;
  defaultDisplayName: string;
  onSignUpEmail: (email: string, password: string, displayName: string) => Promise<void>;
  onSignInEmail: (email: string, password: string) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshAuthUser: () => Promise<void>;
  onDismiss: () => void;
}

export function AuthOnboardingModal({
  firebaseUser,
  defaultDisplayName,
  onSignUpEmail,
  onSignInEmail,
  onSignInGoogle,
  onResendVerification,
  onRefreshAuthUser,
  onDismiss,
}: AuthOnboardingModalProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState(defaultDisplayName || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const needsVerification = Boolean(firebaseUser && !firebaseUser.emailVerified);
  const isFullyVerified = Boolean(firebaseUser && firebaseUser.emailVerified);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Masukkan alamat email asli yang valid.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'register') {
        await onSignUpEmail(cleanEmail, password, name.trim() || defaultDisplayName);
        setInfoMsg(
          'Akun dibuat! Cek kotak masuk email Anda untuk klik tautan verifikasi agar profil & teman dapat menemukan akun Anda.'
        );
      } else {
        await onSignInEmail(cleanEmail, password);
        setInfoMsg('Berhasil masuk dengan email!');
      }
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await onSignInGoogle();
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      if (!msg.includes('dibatalkan')) setErrorMsg(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await onResendVerification();
      setInfoMsg('Email verifikasi baru telah dikirim. Periksa kotak masuk atau folder Spam.');
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRefresh = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await onRefreshAuthUser();
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md card-3d text-white rounded-t-[26px] sm:rounded-[26px] p-5 max-h-[92vh] overflow-y-auto animate-sheet-up space-y-4 border-cyan-400/45">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-cyan-300 mb-0.5">
              <Globe className="w-3.5 h-3.5" />
              <span>Akun Tuan Tanah Global</span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
              Daftar & Masuk Dengan Email Asli
            </h2>
            <p className="text-[11px] text-blue-200 mt-0.5 leading-snug">
              Gunakan email asli agar teman dapat mencarimu dengan mudah di Rank, ikut Chat Global, dan progres tersimpan aman di Cloud.
            </p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup jendela akun"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-blue-200 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isFullyVerified && firebaseUser ? (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/45 p-4 space-y-3">
            <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Akun Terverifikasi & Tersinkron!</span>
            </div>
            <p className="text-xs text-blue-100">
              Email <strong className="text-white">{firebaseUser.email}</strong> aktif. Teman bisa mencarimu via email ini atau Kode Temanmu.
            </p>
            <button
              type="button"
              onClick={onDismiss}
              className="btn-3d w-full min-h-[44px] rounded-xl bg-emerald-400 text-slate-950 font-display font-extrabold text-xs cursor-pointer"
            >
              Mulai Bermain
            </button>
          </div>
        ) : needsVerification && firebaseUser ? (
          <div className="rounded-2xl bg-amber-500/15 border border-amber-400/45 p-4 space-y-3">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <span>Menunggu Verifikasi Email</span>
            </div>
            <p className="text-xs text-blue-100 leading-relaxed">
              Kami telah mengirim tautan verifikasi ke <strong className="text-white">{firebaseUser.email}</strong>. Klik tautan di email Anda lalu tekan tombol muat ulang di bawah ini.
            </p>
            {infoMsg && (
              <div className="text-[11px] text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-xl px-3 py-2">
                {infoMsg}
              </div>
            )}
            {errorMsg && (
              <div className="text-[11px] text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-2">
                {errorMsg}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleResend}
                className="min-h-[44px] px-3 rounded-xl bg-[#0D1E54] border border-cyan-400/40 text-cyan-200 text-xs font-bold hover:bg-cyan-400/15 cursor-pointer"
              >
                Kirim Ulang Email
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleRefresh}
                className="btn-3d min-h-[44px] px-3 rounded-xl bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sudah Verifikasi</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Tabs Daftar / Masuk */}
            <div className="grid grid-cols-2 gap-1.5 bg-[#0A1845] p-1 rounded-xl border border-blue-400/25">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`min-h-[40px] rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === 'register'
                    ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow'
                    : 'text-blue-200 hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Daftar Akun</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`min-h-[40px] rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow'
                    : 'text-blue-200 hover:text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk Email</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label className="block text-[11px] font-semibold text-cyan-200 mb-1">
                    Nama Pemain
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    placeholder="Contoh: Sandhy Korompot"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#0D1E54] border border-blue-400/35 text-xs text-white placeholder:text-blue-300/55 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-cyan-200 mb-1">
                  Alamat Email Asli
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-cyan-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="nama@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-[#0D1E54] border border-blue-400/35 text-xs text-white placeholder:text-blue-300/55 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-cyan-200 mb-1">
                  Kata Sandi
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-cyan-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    placeholder="Minimal 6 karakter"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-[#0D1E54] border border-blue-400/35 text-xs text-white placeholder:text-blue-300/55 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="text-[11px] text-rose-200 bg-rose-500/20 border border-rose-400/40 rounded-xl px-3 py-2 leading-snug">
                  {errorMsg}
                </div>
              )}
              {infoMsg && (
                <div className="text-[11px] text-emerald-200 bg-emerald-500/20 border border-emerald-400/40 rounded-xl px-3 py-2 leading-snug">
                  {infoMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="btn-3d w-full min-h-[44px] rounded-xl bg-gradient-to-r from-emerald-400 via-cyan-300 to-sky-400 text-slate-950 font-display font-extrabold text-xs hover:brightness-105 cursor-pointer disabled:opacity-60"
              >
                {busy
                  ? 'Memproses...'
                  : mode === 'register'
                    ? 'Daftar & Simpan Email Asli'
                    : 'Masuk Dengan Email'}
              </button>
            </form>

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-blue-400/25" />
              <span className="shrink mx-3 text-[10px] text-blue-200/80 font-semibold">
                atau masuk instan 1-klik
              </span>
              <div className="flex-grow border-t border-blue-400/25" />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="w-full min-h-[44px] rounded-xl bg-white text-slate-950 font-display font-extrabold text-xs hover:bg-slate-100 cursor-pointer inline-flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
            >
              <LogIn className="w-4 h-4 text-blue-600" />
              <span>Masuk dengan Akun Google</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onDismiss}
          className="w-full min-h-[40px] rounded-xl bg-[#0D1E54] border border-blue-400/25 text-[11px] font-semibold text-blue-200 hover:text-white cursor-pointer"
        >
          Main Tanpa Login (Lokal Saja)
        </button>
      </div>
    </div>
  );
}
