import {
  Activity,
  Crown,
  Flame,
  Gavel,
  Gem,
  MessageSquare,
  Send,
  Sparkles,
  ThumbsUp,
} from 'lucide-react';
import { useState } from 'react';
import { formatMoney } from '../tycoon/economy';
import { FeedReactionType, GlobalFeedItem, TycoonState } from '../tycoon/types';
import { FramedAvatar } from './FramedAvatar';

interface GlobalFeedViewProps {
  state: TycoonState;
  feedItems: GlobalFeedItem[];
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
  onReact,
  onComment,
  onInspectActor,
}: GlobalFeedViewProps) {
  const [filter, setFilter] = useState<'all' | 'sales' | 'auctions'>('all');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});

  const visibleItems = feedItems.filter((item) => {
    if (filter === 'sales') return item.type === 'sale' || item.type === 'buyout' || item.type === 'upgrade';
    if (filter === 'auctions') return item.type === 'auction_win' || item.type === 'auction_list';
    return true;
  });

  const handleSubmitComment = (itemId: string) => {
    const text = (commentDrafts[itemId] || '').trim();
    if (!text) return;
    onComment(itemId, text);
    setCommentDrafts((prev) => ({ ...prev, [itemId]: '' }));
    setOpenComments((prev) => ({ ...prev, [itemId]: true }));
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 pb-24 space-y-3.5">
      {/* Header & Filters */}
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

      {/* Feed Stream */}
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
                {/* Top Actor + Valuation Row */}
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

                {/* Reactions & Comment Toggle Bar */}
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

                {/* Comments Thread & Input */}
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
                          setCommentDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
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
    </div>
  );
}
