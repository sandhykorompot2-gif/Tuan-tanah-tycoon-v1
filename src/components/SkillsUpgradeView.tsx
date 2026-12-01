import { Award, Coins, Sparkles, UserCheck } from 'lucide-react';
import {
  AGENT_SKILLS_CATALOG,
  getAgentXpNeeded,
  SKILLS_CATALOG,
} from '../tycoon/economy';
import { AgentSkillId, SkillId, TycoonState } from '../tycoon/types';
import { FramedAvatar } from './FramedAvatar';

interface SkillsUpgradeViewProps {
  state: TycoonState;
  onUpgradeSkill: (skillId: SkillId) => void;
  onUpgradeAgentSkill: (skillId: AgentSkillId) => void;
}

export function SkillsUpgradeView({
  state,
  onUpgradeSkill,
  onUpgradeAgentSkill,
}: SkillsUpgradeViewProps) {
  const xpNeeded = getAgentXpNeeded(state.agentLevel);
  const xpPct = Math.min(100, Math.round((state.agentXp / Math.max(1, xpNeeded)) * 100));

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 pb-24 space-y-4">
      <div className="card-3d rounded-2xl border-cyan-400/35 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <FramedAvatar
              avatarId={state.avatarId}
              frameId={state.frameId}
              alt={state.playerName}
              size="md"
            />
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-white">
                Keahlian Agen · Level {state.agentLevel}
              </h2>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="w-28 h-1.5 bg-[#162C6E] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-[width] duration-300"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] text-cyan-300 tabular-nums">
                  {state.agentXp}/{xpNeeded} XP
                </span>
              </div>
            </div>
          </div>

          <div className="px-2.5 py-1.5 rounded-xl bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 font-mono text-[10px] font-bold flex items-center gap-1 tabular-nums">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>{state.agentSkillPoints} Poin Agen</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {AGENT_SKILLS_CATALOG.map((ask) => {
            const curLvl = state.agentSkills[ask.id] ?? 0;
            const maxed = curLvl >= ask.maxLevel;
            const canUpgrade = !maxed && state.agentSkillPoints >= 1;
            return (
              <div
                key={ask.id}
                className="card-3d-sub rounded-xl p-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-[10px] mb-0.5">
                    <span className="font-semibold text-cyan-300">{ask.subtitle}</span>
                    <span className="font-mono font-bold text-blue-200 tabular-nums">
                      Lv.{curLvl}/{ask.maxLevel}
                    </span>
                  </div>
                  <h3 className="font-display text-xs font-bold text-white">{ask.name}</h3>
                  <p className="text-[10px] text-blue-200 mt-0.5 leading-snug">{ask.description}</p>
                  <div className="font-mono text-[10px] text-emerald-300 mt-1.5 mb-2">
                    {ask.effectPerLevel}
                  </div>
                </div>
                {maxed ? (
                  <div className="min-h-[32px] rounded-lg bg-emerald-400/20 text-emerald-300 text-[10px] font-bold flex items-center justify-center">
                    Level Maksimal
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canUpgrade}
                    onClick={() => onUpgradeAgentSkill(ask.id)}
                    className={`min-h-[32px] rounded-lg text-[10px] font-extrabold cursor-pointer inline-flex items-center justify-center gap-1 ${
                      canUpgrade
                        ? 'btn-3d bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                        : 'bg-[#0D1E54] text-blue-300/50 cursor-not-allowed'
                    }`}
                  >
                    <UserCheck className="w-3 h-3" />
                    <span>Tingkatkan (1 Poin Agen)</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <div className="card-3d rounded-2xl p-3.5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-white flex items-center gap-1.5">
              <Award className="w-4 h-4 text-cyan-400" />
              <span>Keahlian Tuan Tanah (Kompleks)</span>
            </h2>
            <p className="text-[10px] text-blue-200 mt-0.5">
              Gunakan Koin Emas untuk memperluas kerajaan, mempercepat dokumen pengacara, menekan pajak & menarik tamu VIP.
            </p>
          </div>
          <div className="font-mono text-xs font-bold text-amber-300 flex items-center gap-1 tabular-nums shrink-0">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>{state.coins}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SKILLS_CATALOG.map((skill) => {
            const currentLvl = state.skills[skill.id] ?? 0;
            const maxed = currentLvl >= skill.maxLevel;
            const coinCost = skill.coinCostBase * (currentLvl + 1);
            const canAfford = !maxed && state.coins >= coinCost;

            return (
              <div
                key={skill.id}
                className="card-3d rounded-2xl p-3.5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-[10px] font-semibold text-cyan-300">
                      {skill.subtitle}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-blue-200 tabular-nums">
                      Lv.{currentLvl}/{skill.maxLevel}
                    </span>
                  </div>
                  <h3 className="font-display text-xs sm:text-sm font-bold text-white">
                    {skill.name}
                  </h3>
                  <p className="text-[10px] text-blue-200 mt-0.5 leading-snug">
                    {skill.description}
                  </p>

                  <div className="flex items-center gap-1 mt-2 mb-2">
                    {Array.from({ length: skill.maxLevel }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full ${
                          i < currentLvl ? 'bg-emerald-400' : 'bg-[#162C6E]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="font-mono text-[10px] text-cyan-200 mb-2">
                    {skill.effectPerLevel}
                  </div>
                  {maxed ? (
                    <div className="w-full min-h-[34px] rounded-lg bg-emerald-400/20 text-emerald-300 font-bold text-[10px] flex items-center justify-center">
                      Level Maksimal
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUpgradeSkill(skill.id)}
                      className={`w-full min-h-[34px] rounded-lg font-mono text-[10px] font-extrabold cursor-pointer inline-flex items-center justify-center gap-1 ${
                        canAfford
                          ? 'btn-3d bg-amber-400 text-slate-950 hover:bg-amber-300'
                          : 'bg-[#162C6E] text-blue-300/50 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3 h-3" />
                      <span>Tingkatkan ({coinCost} Koin)</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
