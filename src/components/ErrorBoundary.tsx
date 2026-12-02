import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kendala saat memuat permainan.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07143A] text-white flex items-center justify-center p-4">
          <div className="max-w-md w-full card-3d rounded-2xl p-5 space-y-3 border border-cyan-400/40 text-center">
            <h1 className="font-display text-lg font-extrabold text-cyan-300">
              Gagal Memuat Layar Permainan
            </h1>
            <p className="text-xs text-blue-200 leading-relaxed">
              {this.state.message}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-display font-extrabold text-xs cursor-pointer"
              >
                Muat Ulang Game
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem('landlord_tycoon_save_v3');
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
                className="min-h-[44px] px-3 rounded-xl bg-[#0D1E54] border border-rose-400/40 text-rose-200 font-bold text-xs cursor-pointer"
              >
                Reset Lokal
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
