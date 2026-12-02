import {
  Activity,
  Code2,
  Crown,
  Flame,
  Gavel,
  Gem,
  LogIn,
  MessageCircle,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatMoney } from '../tycoon/economy';
import {
  FeedReactionType,
  GlobalChatMessage,
  GlobalFeedItem,
  TycoonState,
} from '../tycoon/types';
import { FramedAvatar } from './FramedAvatar';

interface GlobalFeedViewProps {
  state: TycoonState;
  feedItems: GlobalFeedItem[];
  chatMessages: GlobalChatMessage[];
  firebaseUser?: {
    uid: string;
    email?: string | null;
    displayName?: string | null;
    emailVerified?: boolean;
  } | null;
  onSendChatMessage: (text: string) => Promise<{ ok: boolean; error?: string }>;
  onDeleteChatMessage: (msgId: string) => void;
  onOpenAuthModal: () => void;
  onReact: (itemId: string, reaction: FeedReactionType) => void;
  onComment: (itemId: string, text: string) => void;
  onInspectActor: (actorName: string, actorId?: string) => void;
}

const REACTIONS: Array<{ id: FeedReactionType; label: string; Icon: typeof Flame }> = [
  { id: 'fire', label: 'Panas', Icon: Flame },
  { id: 'clap', label: 'Hebat', Icon: ThumbsUp },
  { id: 'gem', label: 'Sultan', Icon: Gem },
  { id: 'wow', label: 'Kagum', Icon: Sparkles },
];

export function GlobalFeedView({
  state,
  feedItems,
  chatMessages,
  firebaseUser,
  onSendChatMessage,
  onDeleteChatMessage,
  onOpenAuthModal,
  onReact,
  onComment,
  onInspectActor,
}: GlobalFeedViewProps) {
  const [sectionTab, setSectionTab] = useState<'chat' | 'feed'>('chat');
  const [filter, setFilter] = useState<'all' | 'sales' | 'auctions'>('all');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});

  const [chatInput, setChatInput] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);
  const [sendingChat, setSendingChat] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (sectionTab === 'chat') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages.length, sectionTab]);

  const visibleItems = feedItems.filter((item) => {
    if (filter === 'sales')
      return item.type === 'sale' || item.type === 'buyout' || item.type === 'upgrade';
    if (filter === 'auctions')
      return item.type === 'auction_win' || item.type === 'auction_list';
    return true;
  });

  const handleSubmitComment = (itemId: string) => {
    const text = (commentDrafts[itemId] || '').trim();
    if (!text) return;
    onComment(itemId, text);
    setCommentDrafts((prev) => ({ ...prev, [itemId]: '' }));
    setOpenComments((prev) => ({ ...prev, [itemId]: true }));
  };

  const handleSendChat = async () => {
    const text = chatInput.trim();
    if (!text || sendingChat) return;
    setChatError(null);
    setSendingChat(true);
    try {
      const res = await onSendChatMessage(text);
      if (res.ok) {
        setChatInput('');
      } else if (res.error) {
        setChatError(res.error);
      }
    } finally {
      setSendingChat(false);
    }
  };

  const canUseChat = Boolean(firebaseUser && firebaseUser.emailVerified);

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 pb-24 space-y-3.5">
      {/* Top Mode Switch: Chat Global (Pemain Asli) vs Transaksi Global */}
      <div className="grid grid-cols-2 gap-1.5 bg-[#0A1845] p-1.5 rounded-2xl border border-blue-400/30">
        <button
          type="button"
          onClick={() => setSectionTab('chat')}
          className={`min-h-[44px] px-3 rounded-xl font-display text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            sectionTab === 'chat'
              ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow'
              : 'text-blue-200 hover:text-white'
          }`}
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>Chat Global (Pemain Asli)</span>
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('feed')}
          className={`min-h-[44px] px-3 rounded-xl font-display text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            sectionTab === 'feed'
              ? 'bg-gradient-to-r from-cyan-400 to-indigo-400 text-slate-950 shadow'
              : 'text-blue-200 hover:text-white'
          }`}
        >
          <Activity className="w-4 h-4 shrink-0" />
          <span>Transaksi Global ({feedItems.length})</span>
        </button>
      </div>

      {/* SECTION 1: CHAT GLOBAL KHUSUS PEMAIN ASLI (ZERO AI) */}
      {sectionTab === 'chat' && (
        <section className="card-3d rounded-2xl border-emerald-400/35 p-3.5 sm:p-4 space-y-3 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-blue-400/20">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-300 mb-0.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>100% Pemain Manusia Terverifikasi · Tanpa AI</span>
              </div>
              <h2 className="font-display text-sm sm:text-base font-extrabold text-white">
                Ruang Chat Global Tuan Tanah
              </h2>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#0D1E54] border border-cyan-400/35 font-mono text-[10px] font-bold text-cyan-200">
              {chatMessages.length} Pesan Live
            </span>
          </div>

          {/* Auth Gate Notice if not signed in / unverified */}
          {!canUseChat && (
            <div className="rounded-xl bg-gradient-to-r from-cyan-500/15 to-amber-500/15 border border-cyan-400/40 p-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="text-xs text-blue-100 leading-snug">
                {firebaseUser && !firebaseUser.emailVerified
                  ? 'Verifikasi email Anda terlebih dahulu agar dapat membaca dan mengirim chat bersama pemain asli.'
                  : 'Masuk dengan Email Asli atau Google untuk bergabung di Chat Global khusus pemain manusia.'}
              </div>
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="btn-3d min-h-[40px] px-3 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-display font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{firebaseUser ? 'Verifikasi Email' : 'Masuk / Daftar'}</span>
              </button>
            </div>
          )}

          {/* Message List */}
          <div className="space-y-2 max-h-[420px] min-h-[240px] overflow-y-auto pr-1">
            {chatMessages.length === 0 ? (
              <div className="py-12 text-center space-y-1">
                <MessageCircle className="w-8 h-8 text-cyan-400/50 mx-auto mb-1.5" />
                <div className="text-xs font-bold text-white">
                  {canUseChat
                    ? 'Belum ada percakapan global saat ini'
                    : 'Masuk akun terverifikasi untuk melihat Chat Global'}
                </div>
                <p className="text-[11px] text-blue-200">
                  Hanya pesan dari pemain manusia sungguhan yang muncul di sini. Tidak ada bot atau AI.
                </p>
              </div>
            ) : (
              chatMessages.map((msg) => {
                const isMine = Boolean(firebaseUser?.uid && msg.uid === firebaseUser.uid);
                const timeStr = new Date(msg.createdAt).toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={msg.id}
                    className={`rounded-2xl p-2.5 flex items-start gap-2.5 border ${
                      isMine
                        ? 'bg-gradient-to-r from-cyan-500/18 to-[#122666] border-cyan-400/45'
                        : 'bg-[#0C1D52]/90 border-blue-400/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onInspectActor(msg.senderName, msg.senderId)}
                      className="shrink-0 cursor-pointer my-0.5"
                    >
                      <FramedAvatar
                        avatarId={msg.senderAvatarId}
                        frameId={msg.senderFrameId}
                        alt={msg.senderName}
                        size="xs"
                        isDeveloper={msg.isDeveloper}
                      />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <button
                            type="button"
                            onClick={() => onInspectActor(msg.senderName, msg.senderId)}
                            className={`text-xs font-extrabold hover:underline cursor-pointer truncate ${
                              isMine ? 'text-cyan-200' : 'text-white'
                            }`}
                          >
                            {msg.senderName}
                          </button>
                          {msg.isDeveloper && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-[8.5px] font-extrabold shrink-0">
                              <Code2 className="w-2.5 h-2.5" />
                              <span>Developer</span>
                            </span>
                          )}
                          {msg.isVip && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-400/25 border border-amber-300/60 text-[8.5px] font-extrabold text-amber-200 shrink-0">
                              <Crown className="w-2.5 h-2.5 text-amber-300" />
                              <span>VIP</span>
                            </span>
                          )}
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-[8px] font-bold text-emerald-300 shrink-0">
                            Pemain Asli
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono text-[9px] text-blue-300/80 tabular-nums">
                            {timeStr}
                          </span>
                          {isMine && (
                            <button
                              type="button"
                              onClick={() => onDeleteChatMessage(msg.id)}
                              aria-label="Hapus pesan"
                              className="p-1 text-rose-300/80 hover:text-rose-200 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-blue-50 mt-1 break-words leading-relaxed">
                        {msg.text}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatBottomRef} />
          </div>

          {chatError && (
            <div className="text-[11px] text-rose-200 bg-rose-500/20 border border-rose-400/40 rounded-xl px-3 py-2">
              {chatError}
            </div>
          )}

          {/* Composer */}
          <div className="flex items-center gap-2 pt-2 border-t border-blue-400/20">
            <input
              type="text"
              maxLength={240}
              disabled={!canUseChat || sendingChat}
              placeholder={
                canUseChat
                  ? 'Tulis pesan ke seluruh pemain asli...'
                  : 'Masuk & verifikasi akun untuk mengirim chat...'
              }
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSendChat();
              }}
              className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-[#0D1E54] border border-blue-400/35 text-xs text-white placeholder:text-blue-300/55 focus:outline-none focus:border-cyan-400 disabled:opacity-60"
            />
            <button
              type="button"
              disabled={!canUseChat || sendingChat || !chatInput.trim()}
              onClick={() => void handleSendChat()}
              aria-label="Kirim pesan chat global"
              className={`btn-3d min-w-[44px] min-h-[44px] px-3.5 rounded-xl font-display font-extrabold text-xs inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
                canUseChat && chatInput.trim()
                  ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                  : 'bg-[#0D1E54] text-blue-300/45 border border-blue-400/20 cursor-not-allowed'
              }`}
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Kirim</span>
            </button>
          </div>
        </section>
      )}

      {/* SECTION 2: AKTIVITAS TRANSAKSI GLOBAL */}
      {sectionTab === 'feed' && (
        <>
          <div className="card-3d rounded-2xl border-cyan-400/35 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-white flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span>Aktivitas Transaksi Global</span>
              </h2>
              <p className="text-[10px] text-blue-200 mt-0.5">
                Aliran langsung penjualan properti bernilai tinggi & hasil lelang server. Beri reaksi atau komentar.
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[#162C6E] p-1 rounded-xl border border-blue-400/25">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'sales', label: 'Penjualan' },
                  { id: 'auctions', label: 'Hasil Lelang' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-cyan-400 text-slate-950 shadow'
                      : 'text-blue-200 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {visibleItems.length === 0 ? (
            <div className="card-3d rounded-2xl p-8 text-center">
              <Activity className="w-8 h-8 text-cyan-400/60 mx-auto mb-2" />
              <div className="text-xs font-bold text-white">Belum ada transaksi global</div>
              <p className="text-[11px] text-blue-200 mt-1">
                Pembelian saham besar dan hasil lelang di seluruh server akan muncul di sini secara langsung.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleItems.map((item) => {
                const showComments = openComments[item.id] ?? item.comments.length > 0;
                const minsAgo = Math.max(1, Math.round((Date.now() - item.timestamp) / 60000));

                return (
                  <article
                    key={item.id}
                    className={`card-3d rounded-2xl p-3.5 space-y-2.5 ${
                      item.isLegendary ? 'border-amber-400/55' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => onInspectActor(item.actorName, item.actorId)}
                        className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
                      >
                        <div className="group-hover:scale-105 transition-transform shrink-0">
                          <FramedAvatar
                            avatarId={item.actorAvatarId}
                            frameId={item.actorFrameId}
                            alt={item.actorName}
                            size="sm"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-white group-hover:text-cyan-300 truncate">
                              {item.actorName}
                            </span>
                            <span className="text-[10px] text-blue-200">· {minsAgo} menit lalu</span>
                          </div>
                          <div className="text-[11px] text-cyan-200 flex items-center gap-1 mt-0.5">
                            {item.type === 'auction_win' || item.type === 'auction_list' ? (
                              <Gavel className="w-3 h-3 text-amber-400 shrink-0" />
                            ) : item.isLegendary ? (
                              <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                            ) : null}
                            <span className="truncate font-semibold">{item.propertyName}</span>
                          </div>
                        </div>
                      </button>

                      <div className="text-right shrink-0">
                        <div className="font-mono text-xs sm:text-sm font-extrabold text-emerald-400 tabular-nums">
                          {formatMoney(item.amount)}
                        </div>
                        <div className="text-[9px] text-blue-200 font-mono">
                          {item.sharePercent ? `${item.sharePercent.toFixed(0)}% Saham · ` : ''}
                          {item.category}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-blue-100 leading-relaxed">{item.summary}</p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-blue-400/20">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {REACTIONS.map((rx) => {
                          const RxIcon = rx.Icon;
                          const list = item.reactions[rx.id] || [];
                          const reacted = list.includes(state.playerId);
                          return (
                            <button
                              key={rx.id}
                              type="button"
                              onClick={() => onReact(item.id, rx.id)}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                                reacted
                                  ? 'btn-3d bg-cyan-400 text-slate-950'
                                  : 'bg-[#162C6E] text-blue-200 hover:bg-[#1D398A] border border-blue-400/20'
                              }`}
                            >
                              <RxIcon className="w-3 h-3" />
                              <span>{rx.label}</span>
                              {list.length > 0 && (
                                <span className="font-mono tabular-nums">{list.length}</span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenComments((prev) => ({ ...prev, [item.id]: !showComments }))
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#162C6E] border border-blue-400/25 text-cyan-200 text-[10px] font-bold hover:bg-[#1D398A] cursor-pointer"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>{item.comments.length} Komentar</span>
                      </button>
                    </div>

                    {showComments && (
                      <div className="pt-2 space-y-2 border-t border-blue-400/15">
                        {item.comments.length > 0 && (
                          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                            {item.comments.map((cm) => (
                              <div
                                key={cm.id}
                                className="card-3d-sub flex items-start gap-2 rounded-xl px-2.5 py-1.5"
                              >
                                <div className="mt-0.5 shrink-0">
                                  <FramedAvatar
                                    avatarId={cm.avatarId}
                                    frameId={cm.frameId}
                                    alt={cm.authorName}
                                    size="xs"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <button
                                    type="button"
                                    onClick={() => onInspectActor(cm.authorName, cm.authorId)}
                                    className="text-[10px] font-bold text-cyan-300 hover:underline cursor-pointer"
                                  >
                                    {cm.authorName}
                                  </button>
                                  <p className="text-[11px] text-white break-words">{cm.text}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            maxLength={160}
                            placeholder="Tulis komentar tentang transaksi ini..."
                            value={commentDrafts[item.id] || ''}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSubmitComment(item.id);
                            }}
                            className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#162C6E] border border-blue-400/30 text-xs text-white placeholder:text-blue-300/60 focus:outline-none focus:border-cyan-400"
                          />
                          <button
                            type="button"
                            onClick={() => handleSubmitComment(item.id)}
                            aria-label="Kirim komentar"
                            className="btn-3d w-8 h-8 rounded-xl bg-emerald-400 text-slate-950 flex items-center justify-center hover:bg-emerald-300 cursor-pointer shrink-0"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
