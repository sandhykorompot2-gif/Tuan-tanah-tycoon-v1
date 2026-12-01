import {
  Bell,
  BellOff,
  BookOpen,
  Check,
  Cloud,
  Code2,
  Coins,
  Copy,
  Flame,
  Gem,
  Globe,
  Lock,
  LogIn,
  LogOut,
  Music,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Touchpad,
  Unlock,
  UserCheck,
  Volume2,
  VolumeX,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  AVATAR_CATALOG,
  AvatarGender,
  FRAME_CATALOG,
  isAvatarUnlocked,
  isFrameUnlocked,
} from '../tycoon/avatars';
import { computeLevelProgress, computeNetWorth, deriveFriendCode, DEV_PASSCODE } from '../tycoon/economy';
import { FrameId, OnlinePlayerInfo, TycoonState, WeatherCondition } from '../tycoon/types';
import { FramedAvatar } from './FramedAvatar';

interface SettingsModalProps {
  state: TycoonState;
  currentRank: number;
  wsConnected: boolean;
  onlinePlayers: OnlinePlayerInfo[];
  firebaseUser?: { uid: string; email?: string | null; displayName?: string | null } | null;
  onSignInGoogle?: () => void;
  onSignOutGoogle?: () => void;
  onClose: () => void;
  onUpdateProfile: (name: string, avatarId: string) => void;
  onSelectFrame: (frameId: FrameId) => void;
  onOpenTutorial: () => void;
  onToggleOnlineMode: (online: boolean) => void;
  onToggleMarketNotifications: () => void;
  onToggleTouchEffects: () => void;
  onToggleMusic: () => void;
  onToggleMute: () => void;
  onOpenResetConfirm: () => void;
  onUnlockDevMode: () => void;
  onLockDevMode: () => void;
  onDevAction: (
    action:
      | { type: 'add_cash'; amount: number }
      | { type: 'add_coins'; amount: number }
      | { type: 'add_diamonds'; amount: number }
      | { type: 'boost_agent' }
      | { type: 'reset_gifts' }
      | { type: 'finish_travel' }
      | { type: 'set_weather'; weather: WeatherCondition | null }
      | { type: 'force_season_reset' }
      | { type: 'trigger_fever' }
      | { type: 'gift_player'; targetId: string; targetName: string; cash: number; coins: number }
  ) => void;
}

export function SettingsModal({
  state,
  currentRank,
  wsConnected,
  onlinePlayers,
  firebaseUser,
  onSignInGoogle,
  onSignOutGoogle,
  onClose,
  onUpdateProfile,
  onSelectFrame,
  onOpenTutorial,
  onToggleOnlineMode,
  onToggleMarketNotifications,
  onToggleTouchEffects,
  onToggleMusic,
  onToggleMute,
  onOpenResetConfirm,
  onUnlockDevMode,
  onLockDevMode,
  onDevAction,
}: SettingsModalProps) {
  const [nameInput, setNameInput] = useState(state.playerName);
  const [selectedAvatar, setSelectedAvatar] = useState(state.avatarId);
  const [genderFilter, setGenderFilter] = useState<'all' | AvatarGender>('all');
  const [copiedFriendCode, setCopiedFriendCode] = useState(false);
  const [devCodeInput, setDevCodeInput] = useState('');
  const [devError, setDevError] = useState<string | null>(null);
  const [giftTargetId, setGiftTargetId] = useState('');
  const [giftCustomName, setGiftCustomName] = useState('');
  const [giftCash, setGiftCash] = useState('100000');
  const [giftCoins, setGiftCoins] = useState('50');
  const [giftNotice, setGiftNotice] = useState<string | null>(null);

  const myFriendCode = state.friendCode || deriveFriendCode(state.playerId);
  const handleCopyCode = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(myFriendCode).catch(() => {});
    }
    setCopiedFriendCode(true);
    setTimeout(() => setCopiedFriendCode(false), 2000);
  };

  const { level: currentLevel } = computeLevelProgress(computeNetWorth(state));

  const recipientOptions =
    state.onlineMode && onlinePlayers.length > 0
      ? onlinePlayers.map((p) => ({
          id: p.id,
          name: p.name,
          tag: p.isBot ? 'Rival Online' : 'Pemain Online',
        }))
      : [
          { id: state.playerId, name: state.playerName, tag: 'Akun Saya' },
          ...state.localRivals.slice(0, 30).map((r) => ({
            id: r.id,
            name: r.name,
            tag: 'Pemain Offline',
          })),
        ];

  const effectiveTargetId = giftTargetId || recipientOptions[0]?.id || state.playerId;

  const filteredAvatars =
    genderFilter === 'all'
      ? AVATAR_CATALOG
      : AVATAR_CATALOG.filter((a) => a.gender === genderFilter);

  const maleCount = AVATAR_CATALOG.filter((a) => a.gender === 'male').length;
  const femaleCount = AVATAR_CATALOG.filter((a) => a.gender === 'female').length;

  const handleSaveProfile = () => {
    const cleanName = nameInput.trim() || 'Tuan Tanah Baru';
    onUpdateProfile(cleanName, selectedAvatar);
  };

  const handleUnlockDev = () => {
    if (devCodeInput.trim() === DEV_PASSCODE) {
      setDevError(null);
      setDevCodeInput('');
      onUnlockDevMode();
    } else {
      setDevError('Kode pengembangan salah.');
    }
  };

  const handleSendDevGift = () => {
    const customTrim = giftCustomName.trim();
    const matchedOption = recipientOptions.find((r) => r.id === effectiveTargetId);
    const targetId = customTrim ? customTrim : effectiveTargetId;
    const targetName = customTrim || matchedOption?.name || state.playerName;
    const cashAmt = Math.max(0, Math.round(Number(giftCash) || 0));
    const coinsAmt = Math.max(0, Math.round(Number(giftCoins) || 0));
    if (cashAmt === 0 && coinsAmt === 0) {
      setGiftNotice('Isi nominal Uang (Kas) atau Koin lebih dari 0.');
      return;
    }
    onDevAction({
      type: 'gift_player',
      targetId,
      targetName,
      cash: cashAmt,
      coins: coinsAmt,
    });
    setGiftNotice(`Terkirim ke ${targetName}: +$${cashAmt.toLocaleString()} & +${coinsAmt} Koin.`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md card-3d text-white rounded-t-[26px] sm:rounded-[26px] p-4 max-h-[90vh] overflow-y-auto animate-sheet-up space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-white">
              Pengaturan & Koleksi 3D
            </h2>
            <p className="text-[10px] text-blue-200">
              Wajah 3D, Bingkai Berjenjang, Audio, Tutorial, & Mode Pengembangan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="w-8 h-8 inline-flex items-center justify-center rounded-xl text-blue-200 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Profil & Wajah Manusia 3D (Kunci Event & Rank) */}
        <section className="card-3d-sub rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center gap-3">
            <FramedAvatar
              avatarId={selectedAvatar}
              frameId={state.frameId}
              alt={state.playerName}
              size="lg"
            />
            <div className="flex-1 min-w-0">
              <label htmlFor="player-name-input" className="block text-[10px] font-semibold text-cyan-200 mb-1">
                Nama Pemain
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={24}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#0D1E54] border border-blue-400/35 text-xs font-semibold text-white focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="btn-3d px-2.5 py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-[10px] font-extrabold hover:bg-emerald-300 cursor-pointer inline-flex items-center gap-1 shrink-0"
                >
                  <UserCheck className="w-3 h-3" />
                  <span>Simpan</span>
                </button>
              </div>
            </div>
          </div>

          {/* Kode Teman & Sinkronisasi Akun Google Cloud */}
          <div className="pt-2 border-t border-blue-400/20 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-blue-200 font-semibold">Kode Teman (Friend Code):</span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0D1E54] border border-cyan-400/45 font-mono text-[11px] font-extrabold text-cyan-200 hover:bg-cyan-400/20 cursor-pointer"
              >
                <span>{myFriendCode}</span>
                {copiedFriendCode ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3 text-cyan-300" />
                )}
              </button>
            </div>

            <div className="rounded-xl bg-[#0B1947] border border-blue-400/25 p-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-white flex items-center gap-1.5">
                  <Cloud className={`w-3.5 h-3.5 ${firebaseUser ? 'text-emerald-400' : 'text-cyan-300'}`} />
                  <span>{firebaseUser ? 'Akun Google Tersinkron' : 'Sinkron Cloud & Teman Lintas Perangkat'}</span>
                </div>
                <p className="text-[9.5px] text-blue-200 truncate">
                  {firebaseUser
                    ? `${firebaseUser.displayName || firebaseUser.email || 'Akun Google'} · Akun muncul di pencarian Rank.`
                    : 'Masuk Akun Google agar progres tersimpan & temanmu bisa menemukan akunmu.'}
                </p>
              </div>
              {firebaseUser ? (
                onSignOutGoogle && (
                  <button
                    type="button"
                    onClick={onSignOutGoogle}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/45 text-rose-200 text-[10px] font-bold hover:bg-rose-500/30 cursor-pointer inline-flex items-center gap-1 shrink-0"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Keluar</span>
                  </button>
                )
              ) : (
                onSignInGoogle && (
                  <button
                    type="button"
                    onClick={onSignInGoogle}
                    className="btn-3d px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-[10px] font-extrabold hover:brightness-105 cursor-pointer inline-flex items-center gap-1 shrink-0"
                  >
                    <LogIn className="w-3 h-3" />
                    <span>Masuk Google</span>
                  </button>
                )
              )}
            </div>
          </div>

          {/* Koleksi Bingkai 8 Tingkat Unik */}
          <div className="pt-2 border-t border-blue-400/20 space-y-2">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-amber-300 inline-flex items-center gap-1">
                <Shield className="w-3 h-3" />
                <span>Bingkai Profil ({FRAME_CATALOG.length} Tingkat)</span>
              </span>
              <span className="text-blue-200 font-mono">
                Rank #{currentRank || 100} · Lv.{currentLevel}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {FRAME_CATALOG.map((frame) => {
                const unlocked = isFrameUnlocked(frame, state, currentLevel, currentRank);
                const active = state.frameId === frame.id;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectFrame(frame.id)}
                    className={`p-2 rounded-xl border text-center transition-all ${
                      active
                        ? 'border-cyan-300 bg-cyan-400/20 ring-1 ring-cyan-400/50 cursor-pointer'
                        : unlocked
                          ? 'border-blue-400/25 bg-[#0D1E54] hover:border-cyan-400/50 cursor-pointer'
                          : 'border-slate-700/60 bg-slate-900/55 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex justify-center mb-1">
                      {unlocked ? (
                        <FramedAvatar
                          avatarId={selectedAvatar}
                          frameId={frame.id}
                          alt={frame.name}
                          size="sm"
                        />
                      ) : (
                        <div
                          className={`w-8 h-8 rounded-full p-[2.5px] bg-gradient-to-br ${frame.ringGradient} opacity-65`}
                        >
                          <div className="w-full h-full rounded-full bg-[#0A1944] flex items-center justify-center">
                            <Lock className="w-3 h-3 text-slate-300" />
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="text-[9px] font-bold text-white truncate">
                      {frame.name.replace('Bingkai ', '')}
                    </div>
                    <div className="text-[8px] text-cyan-200 truncate">
                      {unlocked ? (active ? 'Dipakai' : frame.tierLabel.split('·')[0].trim()) : frame.unlockLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pilihan Wajah 3D dengan Kunci Rank / Event */}
          <div className="pt-2 border-t border-blue-400/20">
            <div className="flex items-center justify-between gap-1 mb-2">
              <span className="text-[10px] font-semibold text-blue-100">
                Wajah 3D ({AVATAR_CATALOG.length} Koleksi)
              </span>
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'all', label: `Semua (${AVATAR_CATALOG.length})` },
                    { id: 'male', label: `Pria (${maleCount})` },
                    { id: 'female', label: `Wanita (${femaleCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGenderFilter(tab.id)}
                    className={`px-2 py-0.5 rounded-md text-[9px] font-bold cursor-pointer ${
                      genderFilter === tab.id
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-[#0D1E54] text-blue-200 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
              {filteredAvatars.map((av) => {
                const unlocked = isAvatarUnlocked(av, state, currentRank);
                const active = selectedAvatar === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      if (!unlocked) return;
                      setSelectedAvatar(av.id);
                      onUpdateProfile(nameInput.trim() || state.playerName, av.id);
                    }}
                    className={`relative p-1.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-cyan-400 bg-cyan-400/20 ring-1 ring-cyan-400/40 cursor-pointer'
                        : unlocked
                          ? 'border-blue-400/20 bg-[#0D1E54] hover:border-blue-400/50 cursor-pointer'
                          : 'border-slate-700/60 bg-slate-900/60 opacity-65 cursor-not-allowed'
                    }`}
                  >
                    <div className="relative mb-1">
                      <img
                        src={av.src}
                        alt={av.label}
                        className={`w-full aspect-square rounded-lg object-cover ${
                          unlocked ? '' : 'grayscale brightness-50'
                        }`}
                      />
                      {!unlocked && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/45 rounded-lg p-1 text-center">
                          <Lock className="w-4 h-4 text-amber-300 mb-0.5" />
                          <span className="text-[7px] font-bold text-amber-200 leading-tight">
                            {av.unlockLabel}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="text-[10px] font-bold text-white truncate">{av.label}</div>
                    <div className="text-[8px] text-blue-200 truncate">
                      {unlocked ? (av.gender === 'male' ? 'Pria' : 'Wanita') : av.unlockLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Mode Daring / Luring + Notifikasi Pasar + Audio + Tutorial */}
        <section className="card-3d-sub rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-semibold text-xs text-white flex items-center gap-1.5">
                {state.onlineMode ? (
                  <Globe className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-blue-300" />
                )}
                <span>Mode Koneksi</span>
              </div>
              <p className="text-[10px] text-blue-200 mt-0.5">
                {state.onlineMode
                  ? wsConnected
                    ? 'Daring · Pemain asli & bursa global.'
                    : 'Daring · Menghubungkan...'
                  : 'Luring · Rival pintar lokal.'}
              </p>
            </div>
            <div className="flex items-center bg-[#0D1E54] p-0.5 rounded-lg shrink-0 border border-blue-400/25">
              <button
                type="button"
                onClick={() => onToggleOnlineMode(true)}
                className={`px-2 py-1 rounded-md text-[10px] font-bold cursor-pointer ${
                  state.onlineMode ? 'bg-emerald-400 text-slate-950' : 'text-blue-200'
                }`}
              >
                Daring
              </button>
              <button
                type="button"
                onClick={() => onToggleOnlineMode(false)}
                className={`px-2 py-1 rounded-md text-[10px] font-bold cursor-pointer ${
                  !state.onlineMode ? 'bg-cyan-400 text-slate-950' : 'text-blue-200'
                }`}
              >
                Luring
              </button>
            </div>
          </div>

          <div className="h-px bg-blue-400/20" />

          <div className="flex items-center justify-between gap-2">
            <div className="font-semibold text-xs text-white flex items-center gap-1.5">
              {state.marketNotificationsEnabled ? (
                <Bell className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <BellOff className="w-3.5 h-3.5 text-blue-300/60" />
              )}
              <span>Notifikasi Pasar</span>
            </div>
            <button
              type="button"
              onClick={onToggleMarketNotifications}
              className={`min-w-[60px] py-1 px-2 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                state.marketNotificationsEnabled
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-[#0D1E54] text-blue-200 border border-blue-400/25'
              }`}
            >
              {state.marketNotificationsEnabled ? 'NYALA' : 'MATI'}
            </button>
          </div>

          <div className="h-px bg-blue-400/20" />

          <div className="flex items-center justify-between gap-2">
            <div className="font-semibold text-xs text-white flex items-center gap-1.5">
              <Touchpad
                className={`w-3.5 h-3.5 ${
                  state.touchEffectsEnabled ? 'text-cyan-400' : 'text-blue-300/60'
                }`}
              />
              <span>Efek Sentuhan Layar</span>
            </div>
            <button
              type="button"
              onClick={onToggleTouchEffects}
              className={`min-w-[60px] py-1 px-2 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                state.touchEffectsEnabled
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-[#0D1E54] text-blue-200 border border-blue-400/25'
              }`}
            >
              {state.touchEffectsEnabled ? 'NYALA' : 'MATI'}
            </button>
          </div>

          <div className="h-px bg-blue-400/20" />

          <div className="flex items-center justify-between gap-2">
            <div className="font-semibold text-xs text-white flex items-center gap-1.5">
              <Music className={`w-3.5 h-3.5 ${state.musicEnabled ? 'text-emerald-400' : 'text-blue-300/60'}`} />
              <span>Musik Latar</span>
            </div>
            <button
              type="button"
              onClick={onToggleMusic}
              className={`min-w-[60px] py-1 px-2 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                state.musicEnabled
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-[#0D1E54] text-blue-200 border border-blue-400/25'
              }`}
            >
              {state.musicEnabled ? 'NYALA' : 'MATI'}
            </button>
          </div>

          <div className="h-px bg-blue-400/20" />

          <div className="flex items-center justify-between gap-2">
            <div className="font-semibold text-xs text-white flex items-center gap-1.5">
              {state.muted ? (
                <VolumeX className="w-3.5 h-3.5 text-blue-300/60" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>Efek Suara</span>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className={`min-w-[60px] py-1 px-2 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                !state.muted
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-[#0D1E54] text-blue-200 border border-blue-400/25'
              }`}
            >
              {!state.muted ? 'NYALA' : 'MATI'}
            </button>
          </div>

          <div className="h-px bg-blue-400/20" />

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTutorial();
            }}
            className="w-full py-2 rounded-xl bg-[#0D1E54] border border-cyan-400/35 text-cyan-200 text-[11px] font-bold hover:bg-[#102566] cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Putar Ulang Tutorial Permainan</span>
          </button>
        </section>

        {/* Mode Pengembangan (Kode 2710) */}
        <section className="card-3d-sub rounded-2xl border-fuchsia-400/35 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-fuchsia-200">
              <Code2 className="w-4 h-4 text-fuchsia-400" />
              <span>Mode Pengembangan</span>
            </div>
            {state.devModeUnlocked ? (
              <button
                type="button"
                onClick={onLockDevMode}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-400/20 text-emerald-300 text-[9px] font-bold cursor-pointer"
              >
                <Unlock className="w-3 h-3" />
                <span>Aktif · Kunci</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[9px] text-blue-200">
                <Lock className="w-3 h-3" />
                <span>Terkunci</span>
              </span>
            )}
          </div>

          {!state.devModeUnlocked ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="Masukkan kode akses..."
                  value={devCodeInput}
                  onChange={(e) => setDevCodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleUnlockDev();
                  }}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0D1E54] border border-blue-400/35 text-xs font-mono text-white focus:outline-none focus:border-fuchsia-400"
                />
                <button
                  type="button"
                  onClick={handleUnlockDev}
                  className="btn-3d px-3 py-1.5 rounded-lg bg-fuchsia-500 text-white text-[10px] font-extrabold hover:bg-fuchsia-400 cursor-pointer shrink-0"
                >
                  Buka
                </button>
              </div>
              {devError && <div className="text-[10px] text-rose-300">{devError}</div>}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => onDevAction({ type: 'add_cash', amount: 250000 })}
                  className="py-1.5 px-2 rounded-lg bg-[#0D1E54] border border-emerald-400/40 text-emerald-300 font-bold hover:bg-emerald-500/20 cursor-pointer flex items-center justify-center gap-1"
                >
                  <Wallet className="w-3 h-3" />
                  <span>+$250K Kas</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDevAction({ type: 'add_cash', amount: 5000000 })}
                  className="py-1.5 px-2 rounded-lg bg-[#0D1E54] border border-emerald-400/40 text-emerald-300 font-bold hover:bg-emerald-500/20 cursor-pointer"
                >
                  +$5M Kas
                </button>
                <button
                  type="button"
                  onClick={() => onDevAction({ type: 'add_diamonds', amount: 100 })}
                  className="py-1.5 px-2 rounded-lg bg-[#0D1E54] border border-fuchsia-400/40 text-fuchsia-300 font-bold hover:bg-fuchsia-500/20 cursor-pointer flex items-center justify-center gap-1"
                >
                  <Gem className="w-3 h-3" />
                  <span>+100 Berlian</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDevAction({ type: 'add_coins', amount: 200 })}
                  className="py-1.5 px-2 rounded-lg bg-[#0D1E54] border border-amber-400/40 text-amber-300 font-bold hover:bg-amber-500/20 cursor-pointer flex items-center justify-center gap-1"
                >
                  <Coins className="w-3 h-3" />
                  <span>+200 Koin</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDevAction({ type: 'boost_agent' })}
                  className="py-1.5 px-2 rounded-lg bg-[#0D1E54] border border-cyan-400/40 text-cyan-300 font-bold hover:bg-cyan-500/20 cursor-pointer flex items-center justify-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>+1 Lv Agen & 1 Poin</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDevAction({ type: 'reset_gifts' })}
                  className="py-1.5 px-2 rounded-lg bg-[#0D1E54] border border-amber-400/40 text-amber-200 font-bold hover:bg-amber-500/20 cursor-pointer"
                >
                  Siapkan 3 Kotak Hadiah
                </button>
                <button
                  type="button"
                  onClick={() => onDevAction({ type: 'finish_travel' })}
                  className="py-1.5 px-2 rounded-lg bg-[#0D1E54] border border-cyan-400/40 text-cyan-200 font-bold hover:bg-cyan-500/20 cursor-pointer"
                >
                  Tiba Instan Agen
                </button>
                <button
                  type="button"
                  onClick={() => onDevAction({ type: 'force_season_reset' })}
                  className="py-1.5 px-2 rounded-lg bg-[#0D1E54] border border-rose-400/40 text-rose-300 font-bold hover:bg-rose-500/20 cursor-pointer"
                >
                  Reset Musim 15m
                </button>
                <button
                  type="button"
                  onClick={() => onDevAction({ type: 'trigger_fever' })}
                  className="col-span-2 py-1.5 px-2 rounded-lg bg-gradient-to-r from-amber-500/25 to-rose-500/25 border border-amber-400/55 text-amber-200 font-extrabold hover:brightness-110 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>Aktifkan Property Fever (60d · Sewa 2x)</span>
                </button>
              </div>

              {/* Kirim Koin & Uang ke Pemain Lain (Online maupun Offline) */}
              <div className="pt-2 border-t border-fuchsia-400/25 space-y-2">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-cyan-200 flex items-center gap-1">
                    <Send className="w-3 h-3 text-cyan-400" />
                    <span>Kirim Kas & Koin ke Pemain</span>
                  </span>
                  <span className="text-[9px] text-fuchsia-300 font-semibold">
                    {state.onlineMode ? 'Online / WebSocket' : 'Offline / Lokal'}
                  </span>
                </div>
                <select
                  value={effectiveTargetId}
                  onChange={(e) => setGiftTargetId(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1E54] border border-blue-400/35 text-[11px] font-semibold text-white focus:outline-none focus:border-cyan-400"
                >
                  {recipientOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name} ({opt.tag})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Atau ketik Nama / ID Pemain target (opsional)..."
                  value={giftCustomName}
                  onChange={(e) => setGiftCustomName(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1E54] border border-blue-400/25 text-[10px] text-white placeholder:text-blue-300/60 focus:outline-none focus:border-cyan-400"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[9px] text-emerald-300 font-semibold mb-0.5">
                      Uang (Kas $)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={giftCash}
                      onChange={(e) => setGiftCash(e.target.value)}
                      className="w-full px-2 py-1 rounded-lg bg-[#0D1E54] border border-emerald-400/35 text-[11px] font-mono text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-amber-300 font-semibold mb-0.5">
                      Koin
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={giftCoins}
                      onChange={(e) => setGiftCoins(e.target.value)}
                      className="w-full px-2 py-1 rounded-lg bg-[#0D1E54] border border-amber-400/35 text-[11px] font-mono text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSendDevGift}
                  className="btn-3d w-full py-1.5 rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 text-[10px] font-extrabold hover:brightness-105 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3 h-3" />
                  <span>Kirim Sekarang</span>
                </button>
                {giftNotice && (
                  <div className="text-[10px] text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 rounded-lg px-2 py-1">
                    {giftNotice}
                  </div>
                )}
              </div>

              <div className="pt-1 border-t border-blue-400/20">
                <div className="text-[9px] text-blue-200 mb-1">Kontrol Cuaca Lokasi:</div>
                <div className="grid grid-cols-4 gap-1 text-[9px]">
                  {(
                    [
                      { id: null, label: 'Otomatis' },
                      { id: 'clear', label: 'Cerah' },
                      { id: 'rain', label: 'Hujan' },
                      { id: 'storm', label: 'Badai' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={String(opt.id)}
                      type="button"
                      onClick={() => onDevAction({ type: 'set_weather', weather: opt.id })}
                      className={`py-1 rounded font-bold cursor-pointer ${
                        state.weatherOverride === opt.id
                          ? 'bg-cyan-400 text-slate-950'
                          : 'bg-[#0D1E54] text-blue-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Kredit di Pengaturan */}
        <section className="card-3d-sub rounded-2xl border-cyan-400/30 p-3 text-center space-y-0.5">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-300">
            Kredit Pembuat
          </div>
          <div className="font-display text-sm font-extrabold text-white">hyaraXart</div>
          <div className="text-xs font-bold text-emerald-400">Sandhy korompot</div>
        </section>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenResetConfirm();
            }}
            className="min-h-[36px] px-3 rounded-xl border border-rose-400/45 bg-rose-500/15 text-rose-200 text-[10px] font-bold hover:bg-rose-500/25 cursor-pointer inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Ulangi dari Level 1</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-3d min-h-[36px] px-4 rounded-xl bg-cyan-400 text-slate-950 text-[10px] font-extrabold hover:bg-cyan-300 cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
