import { ArrowLeft, ArrowRight, Compass, Gavel, LocateFixed, Sparkles, Trophy, X } from 'lucide-react';
import { useState } from 'react';

interface TutorialModalProps {
  onClose: () => void;
}

const TUTORIAL_STEPS = [
  {
    badge: 'Langkah 1 · GPS Nyata vs Agen',
    title: 'Anda di GPS Asli, Agen Terbang Bebas',
    description:
      'Penanda biru "Anda (GPS)" selalu mengikuti posisi fisik Anda saat berjalan di dunia nyata. Sementara itu, "Agen" adalah utusan terpisah yang bisa diterbangkan ke mana saja menggunakan Kurir Kota, Kereta Ekspres, hingga Pesawat Jet!',
    tip: 'Tekan titik daratan mana saja di peta atau pilih kota untuk mengirim Agen. Gunakan Berlian jika ingin mempercepat kedatangan.',
    Icon: LocateFixed,
    accent: 'from-cyan-400 to-emerald-400',
  },
  {
    badge: 'Langkah 2 · Beli Saham Properti Nyata',
    title: 'Pindai Sekitar Agen & Kuasai Aset',
    description:
      'Setelah Agen mendarat, properti nyata di sekitar Agen akan muncul. Ketuk ikon bangunan heksagonal untuk menggeser persentase saham (1%–100%) atau aktifkan Investasi Otomatis.',
    tip: 'Properti Langka & Ikon Bintang 5 membutuhkan 2 mata uang sekaligus (Kas Tunai + Berlian) dan menghasilkan sewa paling besar.',
    Icon: Compass,
    accent: 'from-amber-400 to-orange-500',
  },
  {
    badge: 'Langkah 3 · Sewa, Level 1–5 & Lelang Cerdas',
    title: 'Upgrade ke Level 5 & Menangkan Lelang',
    description:
      'Propertimu mengumpulkan sewa otomatis dari kunjungan harian dan cuaca dunia nyata. Tingkatkan fasilitas hingga Level 5, lengkapi set kategori untuk bonus koleksi, dan tawar aset rival di Pasar Lelang!',
    tip: 'Pemain AI juga cerdas menawar hingga harga wajar. Tingkatkan Keahlian Tuan Tanah dan Keahlian Agen agar tak terkalahkan.',
    Icon: Gavel,
    accent: 'from-fuchsia-400 to-violet-500',
  },
  {
    badge: 'Langkah 4 · Event, Bingkai & Top 100 Global',
    title: 'Buka Foto 3D Eksklusif & Raih Hadiah Rank #1–#3',
    description:
      'Selesaikan Event di Beranda dan naik ke peringkat Top 100 untuk membuka bingkai profil bertingkat (Perunggu hingga Raja Tanah) serta wajah 3D langka!',
    tip: 'Papan peringkat direset setiap 15 menit. Peringkat #1, #2, dan #3 menerima hadiah besar langsung di profil & brankas mereka.',
    Icon: Trophy,
    accent: 'from-yellow-300 to-amber-500',
  },
];

export function TutorialModal({ onClose }: TutorialModalProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const current = TUTORIAL_STEPS[stepIdx];
  const Icon = current.Icon;
  const isLast = stepIdx === TUTORIAL_STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[115] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3.5">
      <div className="w-full max-w-md card-3d rounded-[26px] p-5 text-white space-y-4 animate-sheet-up">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-400/15 border border-cyan-400/35 text-[10px] font-extrabold text-cyan-300 uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>Panduan Tuan Tanah</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-bold text-blue-100 cursor-pointer transition-colors"
          >
            <span>Lewati</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-col items-center text-center space-y-3 pt-1">
          <div
            className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${current.accent} p-[2px] shadow-[0_10px_28px_rgba(34,211,238,0.35)]`}
          >
            <div className="w-full h-full rounded-[14px] bg-[#0B1B4D] flex items-center justify-center">
              <Icon className="w-8 h-8 text-white" />
            </div>
          </div>

          <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wide">
            {current.badge}
          </div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-white leading-snug">
            {current.title}
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
            {current.description}
          </p>

          <div className="w-full card-3d-sub rounded-xl p-3 text-left text-[11px] text-cyan-200 leading-relaxed">
            <span className="font-extrabold text-amber-300">Tips Pro: </span>
            {current.tip}
          </div>
        </div>

        {/* Dots Indicator */}
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {TUTORIAL_STEPS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStepIdx(idx)}
              aria-label={`Langkah ${idx + 1}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === stepIdx ? 'w-7 bg-cyan-400' : 'w-2 bg-blue-400/35 hover:bg-blue-300/60'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="px-3.5 py-2.5 rounded-xl bg-[#162C6E] border border-blue-400/30 text-xs font-bold text-blue-100 disabled:opacity-35 cursor-pointer inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </button>

          {isLast ? (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 btn-3d py-2.5 rounded-xl bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-400 text-slate-950 font-display font-extrabold text-xs uppercase tracking-wide cursor-pointer"
            >
              Mulai Bangun Kerajaan!
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1))}
              className="flex-1 btn-3d py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 font-display font-extrabold text-xs uppercase tracking-wide cursor-pointer inline-flex items-center justify-center gap-1"
            >
              <span>Lanjut</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
