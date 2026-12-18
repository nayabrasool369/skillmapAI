import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Compass, Lock } from 'lucide-react';
import { SKILL_WORLDS } from '../data/curriculum.ts';
import type { SkillProgress, WorldId } from '../types/skillmap.ts';
import { InteractiveMicroLab } from './InteractiveMicroLab.tsx';

interface SkillWorldsViewProps {
  activeWorldId: WorldId;
  onSelectWorld: (worldId: WorldId) => void;
  skillProgress: SkillProgress[];
  onMasterNode: (worldId: WorldId, nodeId: string, quizScore: number, xpReward: number) => Promise<void>;
  onSkyCue: (message: string) => void;
}

export function SkillWorldsView({
  activeWorldId,
  onSelectWorld,
  skillProgress,
  onMasterNode,
  onSkyCue,
}: SkillWorldsViewProps) {
  const activeWorld = useMemo(
    () => SKILL_WORLDS.find((w) => w.id === activeWorldId) || SKILL_WORLDS[0],
    [activeWorldId],
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string>(activeWorld.nodes[0].id);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const masteredSet = useMemo(
    () => new Set(skillProgress.filter((p) => p.status === 'mastered').map((p) => p.nodeId)),
    [skillProgress],
  );

  const activeNode =
    activeWorld.nodes.find((n) => n.id === selectedNodeId) || activeWorld.nodes[0];

  const handleWorldSwitch = (worldId: WorldId) => {
    onSelectWorld(worldId);
    const nextWorld = SKILL_WORLDS.find((w) => w.id === worldId);
    if (nextWorld) {
      setSelectedNodeId(nextWorld.nodes[0].id);
      onSkyCue(`Let's explore ${nextWorld.name}. Pick any unlocked node on the map to begin!`);
    }
  };

  return (
    <div className="space-y-8 animate-view-enter">
      {/* World Selector Strip */}
      <section aria-labelledby="worlds-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1
              id="worlds-heading"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101B35] dark:text-[#F5F8FF]"
            >
              Interactive Skill Worlds
            </h1>
            <p className="text-sm text-[#4E5D7C] dark:text-[#9DB0D4] mt-1">
              Navigate structured learning journeys, experiment with live models, and unlock mastery nodes.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SKILL_WORLDS.map((world) => {
            const isSelected = world.id === activeWorld.id;
            const masteredInWorld = world.nodes.filter((n) => masteredSet.has(n.id)).length;
            const imgBroken = Boolean(failedImages[world.id]);

            return (
              <button
                key={world.id}
                type="button"
                onClick={() => handleWorldSwitch(world.id)}
                className={`text-left rounded-2xl overflow-hidden border transition-all active:scale-[0.99] ${
                  isSelected
                    ? 'border-[#3978F6] bg-white dark:bg-[#101B35] ring-2 ring-[#3978F6]/20'
                    : 'border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] hover:border-[#3978F6]/50'
                }`}
              >
                <div className="aspect-[16/9] w-full bg-[#101B35] relative overflow-hidden">
                  {!imgBroken ? (
                    <img
                      src={world.imagePath}
                      alt={world.name}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [world.id]: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-[#101B35] text-[#36D9E8]">
                      <Compass className="w-7 h-7 mb-1.5" />
                      <span className="text-xs font-medium text-[#F5F8FF]">{world.name}</span>
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-1.5">
                  <h2 className="text-base font-semibold text-[#101B35] dark:text-[#F5F8FF] truncate">
                    {world.name}
                  </h2>
                  <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4] line-clamp-2">
                    {world.tagline}
                  </p>
                  <div className="pt-1 flex items-center gap-2 text-xs text-[#4E5D7C] dark:text-[#9DB0D4] font-mono tabular-nums">
                    <span>
                      {masteredInWorld}/{world.nodes.length} nodes
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{world.estimatedHours} hrs</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Journey Map + Active Node Lab */}
      <section className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Constellation Map */}
        <div className="lg:col-span-5 bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#101B35] dark:text-[#F5F8FF]">
                {activeWorld.name} Map
              </h2>
              <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                Select any node to launch its interactive simulation
              </p>
            </div>
          </div>

          <div className="relative h-64 rounded-xl bg-[#0B1224] border border-[#22345E] overflow-hidden">
            {/* SVG edges between prerequisite nodes */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
              {activeWorld.nodes.map((node) =>
                node.prerequisites.map((preId) => {
                  const parent = activeWorld.nodes.find((n) => n.id === preId);
                  if (!parent) return null;
                  const unlocked = masteredSet.has(preId);
                  return (
                    <line
                      key={`${preId}-${node.id}`}
                      x1={parent.position.x}
                      y1={parent.position.y}
                      x2={node.position.x}
                      y2={node.position.y}
                      stroke={unlocked ? '#36D9E8' : '#22345E'}
                      strokeWidth="1.2"
                      strokeDasharray={unlocked ? undefined : '2 2'}
                    />
                  );
                }),
              )}
            </svg>

            {/* Interactive Node Buttons */}
            {activeWorld.nodes.map((node, index) => {
              const isMastered = masteredSet.has(node.id);
              const prereqsMet = node.prerequisites.every((p) => masteredSet.has(p));
              const isActive = node.id === activeNode.id;

              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  style={{
                    left: `${node.position.x}%`,
                    top: `${node.position.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute px-3 py-2 rounded-xl border text-left transition-all max-w-[138px] ${
                    isActive
                      ? 'bg-[#3978F6] text-white border-[#36D9E8] shadow-md z-10'
                      : isMastered
                        ? 'bg-[#162447] text-[#F5F8FF] border-[#25B982]'
                        : prereqsMet
                          ? 'bg-[#101B35] text-[#F5F8FF] border-[#3978F6]/70 hover:border-[#36D9E8]'
                          : 'bg-[#101B35]/85 text-[#9DB0D4] border-[#22345E]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums">
                    {isMastered ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#25B982] shrink-0" />
                    ) : !prereqsMet ? (
                      <Lock className="w-3 h-3 shrink-0 opacity-70" />
                    ) : (
                      <span className="font-semibold">0{index + 1}</span>
                    )}
                    <span className="truncate font-sans font-medium">{node.title}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Node List Fallback / Direct Picker */}
          <div className="space-y-2">
            {activeWorld.nodes.map((node) => {
              const isMastered = masteredSet.has(node.id);
              const prereqsMet = node.prerequisites.every((p) => masteredSet.has(p));
              const isSelected = node.id === activeNode.id;

              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-colors ${
                    isSelected
                      ? 'border-[#3978F6] bg-[#EDF2FD] dark:bg-[#162447]'
                      : 'border-[#DCE5F6] dark:border-[#22345E] hover:border-[#3978F6]/40'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#101B35] dark:text-[#F5F8FF] truncate">
                      {node.title}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-[#4E5D7C] dark:text-[#9DB0D4] font-mono tabular-nums mt-0.5">
                      <span>{node.durationMinutes} min</span>
                      <span aria-hidden="true">·</span>
                      <span>+{node.xpReward} XP</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans">
                        {isMastered ? 'Mastered' : prereqsMet ? 'Ready' : 'Preview'}
                      </span>
                    </div>
                  </div>
                  {isMastered ? (
                    <CheckCircle2 className="w-5 h-5 text-[#25B982] shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-[#4E5D7C] dark:text-[#9DB0D4] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Active Micro-Lab & Quiz */}
        <div className="lg:col-span-7 bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCE5F6] dark:border-[#22345E] pb-4">
            <div>
              <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                {activeWorld.name} · {activeNode.durationMinutes} min · +{activeNode.xpReward} XP
              </p>
              <h3 className="text-xl font-bold text-[#101B35] dark:text-[#F5F8FF] mt-1">
                {activeNode.title}
              </h3>
              <p className="text-sm text-[#4E5D7C] dark:text-[#9DB0D4] mt-0.5">
                {activeNode.subtitle}
              </p>
            </div>
          </div>

          <InteractiveMicroLab
            key={activeNode.id}
            node={activeNode}
            alreadyMastered={masteredSet.has(activeNode.id)}
            onMasterNode={(score) =>
              onMasterNode(activeWorld.id, activeNode.id, score, activeNode.xpReward)
            }
          />
        </div>
      </section>
    </div>
  );
}
