import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          compact
            ? 'inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-extrabold text-[10px] shadow cursor-pointer hover:brightness-110 shrink-0'
            : 'btn-3d inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 text-xs font-extrabold hover:brightness-105 cursor-pointer'
        }
      >
        <Download className="w-3.5 h-3.5" />
        <span>{compact ? 'Instal App' : 'Instal Aplikasi ke Layar Utama (PWA)'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          className={
            compact
              ? 'inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#102566] border border-cyan-400/45 text-cyan-200 font-bold text-[10px] cursor-pointer shrink-0'
              : 'btn-3d inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-[#0D1E54] border border-cyan-400/45 text-cyan-200 text-xs font-bold hover:bg-[#102566] cursor-pointer'
          }
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>{compact ? 'Instal iOS' : 'Cara Instal di iPhone / iPad'}</span>
        </button>

        {showGuideModal && (
          <div className="fixed inset-0 z-[135] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm card-3d rounded-2xl p-5 text-white space-y-3 animate-sheet-up">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-extrabold text-white">
                  Instal di iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="text-blue-200 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-blue-100 leading-relaxed">
                1. Ketuk tombol <strong>Bagikan (Share)</strong> di bilah bawah Safari.
                <br />
                2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong>.
                <br />
                3. Saat dibuka, izinkan akses <strong>GPS Lokasi</strong> agar peta real-time aktif.
              </p>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="btn-3d w-full py-2 rounded-xl bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-16 left-3 z-[90] flex items-center gap-2 rounded-xl bg-amber-500/95 border border-amber-300 px-3 py-1.5 text-[11px] font-bold text-slate-950 shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Mode Luring — Menggunakan data lokal tersimpan.</span>
    </div>
  );
}
