import { useEffect, useRef, useState } from 'react';

interface GameLoadingScreenProps {
  onComplete: () => void;
}

const LOADING_STEPS = [
  'Memuat Peta Dunia Nyata...',
  'Mengkalibrasi GPS Lokasi Pemain...',
  'Menyiapkan Pesawat Agen & Radar 5★...',
  'Menghubungkan Bursa Properti Global...',
];

export function GameLoadingScreen({ onComplete }: GameLoadingScreenProps) {
  const [progress, setProgress] = useState(14);
  const [stepIdx, setStepIdx] = useState(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const stepTimer = setInterval(() => {
      setStepIdx((prev) => Math.min(LOADING_STEPS.length - 1, prev + 1));
    }, 340);

    const progTimer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return Math.min(100, prev + 12);
      });
    }, 130);

    const doneTimer = setTimeout(() => {
      onCompleteRef.current();
    }, 1500);

    return () => {
      clearInterval(stepTimer);
      clearInterval(progTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[120] bg-gradient-to-b from-[#07143A] via-[#0B1E59] to-[#061030] flex flex-col items-center justify-center p-6 text-white select-none">
      {/* 3D Isometric Map & 3D Property Icon */}
      <div className="relative w-52 h-52 flex items-center justify-center mb-4">
        <div className="absolute inset-4 rounded-full bg-cyan-400/15 blur-2xl animate-pulse" />
        <svg viewBox="0 0 220 220" className="w-full h-full drop-shadow-[0_18px_36px_rgba(6,182,212,0.35)]">
          <defs>
            <linearGradient id="mapTop" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#0F2466" />
            </linearGradient>
            <linearGradient id="bldgFront" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
            <linearGradient id="bldgSide" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id="goldPin" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>

          {/* 3D Map Base Extrusion */}
          <polygon points="24,132 110,178 196,132 196,144 110,190 24,144" fill="#061238" />
          <polygon
            points="110,82 196,128 110,174 24,128"
            fill="url(#mapTop)"
            stroke="#38BDF8"
            strokeWidth="2"
          />
          {/* Isometric Street Grid */}
          <line x1="67" y1="105" x2="153" y2="151" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1.5" />
          <line x1="67" y1="151" x2="153" y2="105" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1.5" />
          <line x1="48" y1="115" x2="132" y2="161" stroke="#60A5FA" strokeOpacity="0.25" strokeWidth="1" />
          <line x1="88" y1="93" x2="174" y2="139" stroke="#60A5FA" strokeOpacity="0.25" strokeWidth="1" />

          {/* Secondary 3D Skyscraper (Left) */}
          <polygon points="56,118 76,129 76,88 56,77" fill="#1E40AF" stroke="#7DD3FC" strokeWidth="1" />
          <polygon points="76,129 96,118 96,77 76,88" fill="#1E3A8A" stroke="#7DD3FC" strokeWidth="1" />
          <polygon points="76,66 96,77 76,88 56,77" fill="#60A5FA" />

          {/* Secondary 3D Skyscraper (Right) */}
          <polygon points="130,126 148,136 148,96 130,86" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1" />
          <polygon points="148,136 166,126 166,86 148,96" fill="#0369A1" stroke="#BAE6FD" strokeWidth="1" />
          <polygon points="148,76 166,86 148,96 130,86" fill="#7DD3FC" />

          {/* Hero 3D Landmark Tower (Center) */}
          <polygon points="88,134 110,146 110,64 88,52" fill="url(#bldgFront)" stroke="#A7F3D0" strokeWidth="1.4" />
          <polygon points="110,146 132,134 132,52 110,64" fill="url(#bldgSide)" stroke="#BAE6FD" strokeWidth="1.4" />
          <polygon points="110,40 132,52 110,64 88,52" fill="#A7F3D0" />
          {/* Tower Windows */}
          <line x1="94" y1="68" x2="104" y2="73" stroke="#ECFEFF" strokeWidth="2" strokeOpacity="0.7" />
          <line x1="94" y1="82" x2="104" y2="87" stroke="#ECFEFF" strokeWidth="2" strokeOpacity="0.7" />
          <line x1="94" y1="96" x2="104" y2="101" stroke="#ECFEFF" strokeWidth="2" strokeOpacity="0.7" />
          <line x1="116" y1="73" x2="126" y2="68" stroke="#E0F2FE" strokeWidth="2" strokeOpacity="0.65" />
          <line x1="116" y1="87" x2="126" y2="82" stroke="#E0F2FE" strokeWidth="2" strokeOpacity="0.65" />

          {/* Floating 3D Hex Star Badge */}
          <polygon
            points="110,10 128,20 128,38 110,48 92,38 92,20"
            fill="url(#goldPin)"
            stroke="#FEF9C3"
            strokeWidth="2"
          />
          <polygon
            points="110,18 113,25 121,26 115,31 116,38 110,34 104,38 105,31 99,26 107,25"
            fill="#0F172A"
          />
        </svg>
      </div>

      {/* Title & Version */}
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-center bg-gradient-to-r from-cyan-300 via-white to-emerald-300 bg-clip-text text-transparent">
        Tuan Tanah Tycoon 1.0
      </h1>
      <p className="text-xs text-cyan-200/85 mt-1 text-center">
        Kerajaan Properti Dunia Nyata Berbasis GPS
      </p>

      {/* Progress Bar */}
      <div className="w-full max-w-xs mt-6 space-y-2">
        <div className="h-2.5 w-full rounded-full bg-[#13296B] border border-cyan-400/35 overflow-hidden p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300 transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-mono text-cyan-200 tabular-nums">
          <span className="font-sans text-blue-100 truncate">{LOADING_STEPS[stepIdx]}</span>
          <span className="font-bold text-emerald-300">{progress}%</span>
        </div>
      </div>

      {progress >= 100 && (
        <button
          type="button"
          onClick={() => onCompleteRef.current()}
          className="btn-3d mt-5 px-5 py-2 rounded-full bg-gradient-to-r from-emerald-300 to-cyan-400 text-slate-950 font-extrabold text-xs cursor-pointer"
        >
          Masuk ke Permainan
        </button>
      )}
    </div>
  );
}
