import { useState, useEffect } from "react";
import { TrendingUp, Eye, Zap, Clock, Heart, BarChart3, Calendar, ChevronUp, ChevronDown, Play, Target, Flame } from "lucide-react";

// ─── TYPES ──────────────────────────────────────────────────────────────────
interface Lever {
  id: string;
  label: string;
  description: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  icon: React.ReactNode;
  color: string;
  multiplier: number; // how much 1 unit increases projected weekly views
}

interface SeriesEntry {
  id: string;
  title: string;
  episodes: number;
  cadence: string;
  status: "planned" | "active" | "completed";
  estimatedViews: number;
}

// ─── VIEW PROJECTOR CALC ────────────────────────────────────────────────────
function calcProjectedViews(levers: Lever[]): { weekly: number; monthly: number; yearly: number } {
  const baseViews = 500;
  const multiplied = levers.reduce((acc, l) => {
    const normalized = (l.value - l.min) / (l.max - l.min); // 0–1
    return acc * (1 + normalized * l.multiplier);
  }, baseViews);
  return {
    weekly: Math.round(multiplied),
    monthly: Math.round(multiplied * 4.33),
    yearly: Math.round(multiplied * 52),
  };
}

function formatNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toString();
}

// ─── LEVER SLIDER ───────────────────────────────────────────────────────────
function LeverSlider({ lever, onChange }: { lever: Lever; onChange: (v: number) => void }) {
  const pct = ((lever.value - lever.min) / (lever.max - lever.min)) * 100;
  return (
    <div className="group relative rounded-2xl border border-white/8 bg-white/4 p-5 transition-all hover:border-white/16 hover:bg-white/6">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: `${lever.color}22`, color: lever.color }}
          >
            {lever.icon}
          </div>
          <div>
            <p className="font-semibold text-white text-sm">{lever.label}</p>
            <p className="text-xs text-white/40 mt-0.5">{lever.description}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold" style={{ color: lever.color }}>
            {lever.value}
          </span>
          <span className="text-white/40 text-xs ml-1">{lever.unit}</span>
        </div>
      </div>

      <div className="relative">
        <div className="h-2 rounded-full bg-white/10 relative overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${lever.color}88, ${lever.color})` }}
          />
        </div>
        <input
          type="range"
          min={lever.min}
          max={lever.max}
          value={lever.value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          style={{ zIndex: 10 }}
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-white shadow-lg transition-all duration-200"
          style={{ left: `calc(${pct}% - 8px)`, background: lever.color }}
        />
      </div>

      <div className="flex justify-between mt-2">
        <span className="text-xs text-white/25">{lever.min}{lever.unit}</span>
        <span className="text-xs text-white/25">{lever.max}{lever.unit}</span>
      </div>
    </div>
  );
}

// ─── SERIES PLANNER ROW ─────────────────────────────────────────────────────
function SeriesRow({
  entry,
  onUpdate,
  onRemove,
}: {
  entry: SeriesEntry;
  onUpdate: (id: string, field: keyof SeriesEntry, value: any) => void;
  onRemove: (id: string) => void;
}) {
  const statusColors = {
    planned: "#6b7280",
    active: "#f97316",
    completed: "#22c55e",
  };
  return (
    <div className="flex items-center gap-3 p-4 rounded-xl bg-white/4 border border-white/8 hover:border-white/16 transition-all group">
      <div
        className="w-2 h-2 rounded-full flex-shrink-0"
        style={{ background: statusColors[entry.status] }}
      />
      <input
        value={entry.title}
        onChange={(e) => onUpdate(entry.id, "title", e.target.value)}
        className="flex-1 bg-transparent text-sm text-white placeholder-white/30 outline-none min-w-0"
        placeholder="Series title..."
      />
      <select
        value={entry.cadence}
        onChange={(e) => onUpdate(entry.id, "cadence", e.target.value)}
        className="bg-white/8 text-white/60 text-xs rounded-lg px-2 py-1.5 outline-none border border-white/10 cursor-pointer"
      >
        <option value="daily">Daily</option>
        <option value="3x/week">3x/week</option>
        <option value="weekly">Weekly</option>
        <option value="biweekly">Biweekly</option>
      </select>
      <div className="flex items-center gap-1.5 bg-white/8 rounded-lg px-2 py-1.5 border border-white/10">
        <button onClick={() => onUpdate(entry.id, "episodes", Math.max(1, entry.episodes - 1))} className="text-white/40 hover:text-white transition-colors">
          <ChevronDown size={12} />
        </button>
        <span className="text-xs text-white/60 w-4 text-center">{entry.episodes}</span>
        <button onClick={() => onUpdate(entry.id, "episodes", entry.episodes + 1)} className="text-white/40 hover:text-white transition-colors">
          <ChevronUp size={12} />
        </button>
      </div>
      <select
        value={entry.status}
        onChange={(e) => onUpdate(entry.id, "status", e.target.value)}
        className="text-xs rounded-lg px-2 py-1.5 outline-none border cursor-pointer"
        style={{
          background: `${statusColors[entry.status]}22`,
          color: statusColors[entry.status],
          borderColor: `${statusColors[entry.status]}44`,
        }}
      >
        <option value="planned">Planned</option>
        <option value="active">Active</option>
        <option value="completed">Done</option>
      </select>
      <span className="text-xs text-orange-400 font-mono w-12 text-right">
        {formatNum(entry.estimatedViews)}
      </span>
      <button
        onClick={() => onRemove(entry.id)}
        className="opacity-0 group-hover:opacity-100 text-white/30 hover:text-red-400 transition-all text-xs"
      >
        ✕
      </button>
    </div>
  );
}

// ─── MAIN PAGE ───────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [levers, setLevers] = useState<Lever[]>([
    {
      id: "upload_freq",
      label: "Upload Frequency",
      description: "Videos posted per week",
      value: 3,
      min: 1,
      max: 14,
      unit: "/wk",
      icon: <Upload size={18} />,
      color: "#f97316",
      multiplier: 2.5,
    },
    {
      id: "ctr",
      label: "Title CTR",
      description: "Click-through rate on impressions",
      value: 6,
      min: 1,
      max: 20,
      unit: "%",
      icon: <Target size={18} />,
      color: "#a78bfa",
      multiplier: 3,
    },
    {
      id: "watch_time",
      label: "Avg Watch Time",
      description: "Seconds watched per view",
      value: 35,
      min: 5,
      max: 60,
      unit: "s",
      icon: <Clock size={18} />,
      color: "#38bdf8",
      multiplier: 2,
    },
    {
      id: "engagement",
      label: "Engagement Rate",
      description: "Likes + comments / views",
      value: 8,
      min: 1,
      max: 30,
      unit: "%",
      icon: <Heart size={18} />,
      color: "#f43f5e",
      multiplier: 1.5,
    },
    {
      id: "consistency",
      label: "Consistency Score",
      description: "Weeks posting without gaps",
      value: 4,
      min: 1,
      max: 52,
      unit: "wks",
      icon: <Flame size={18} />,
      color: "#fbbf24",
      multiplier: 1.8,
    },
  ]);

  const [series, setSeries] = useState<SeriesEntry[]>([
    {
      id: "s1",
      title: "Top 10 NBA Moments",
      episodes: 12,
      cadence: "3x/week",
      status: "active",
      estimatedViews: 45000,
    },
    {
      id: "s2",
      title: "Player Spotlight Series",
      episodes: 8,
      cadence: "weekly",
      status: "planned",
      estimatedViews: 22000,
    },
    {
      id: "s3",
      title: "Game Highlights Daily",
      episodes: 30,
      cadence: "daily",
      status: "planned",
      estimatedViews: 68000,
    },
  ]);

  const projected = calcProjectedViews(levers);

  const updateLever = (id: string, value: number) => {
    setLevers((prev) => prev.map((l) => (l.id === id ? { ...l, value } : l)));
  };

  const updateSeries = (id: string, field: keyof SeriesEntry, value: any) => {
    setSeries((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const removeSeries = (id: string) => {
    setSeries((prev) => prev.filter((s) => s.id !== id));
  };

  const addSeries = () => {
    const newId = `s${Date.now()}`;
    setSeries((prev) => [
      ...prev,
      {
        id: newId,
        title: "",
        episodes: 5,
        cadence: "weekly",
        status: "planned",
        estimatedViews: Math.round(projected.weekly * 0.3),
      },
    ]);
  };

  // Recalculate series estimated views when levers change
  useEffect(() => {
    setSeries((prev) =>
      prev.map((s, i) => ({
        ...s,
        estimatedViews: Math.round(projected.weekly * (0.2 + i * 0.15 + s.episodes * 0.02) * (s.cadence === "daily" ? 1.8 : s.cadence === "3x/week" ? 1.3 : 1)),
      }))
    );
  }, [projected.weekly]);

  const activeSeries = series.filter((s) => s.status === "active").length;
  const totalPlannedEps = series.reduce((a, s) => a + s.episodes, 0);

  return (
    <div
      className="min-h-screen text-white"
      style={{
        background: "linear-gradient(135deg, #0a0a0f 0%, #0f0f1a 50%, #0a0f0a 100%)",
        fontFamily: "'DM Sans', system-ui, sans-serif",
      }}
    >
      {/* Ambient glow */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 800px 400px at 20% 20%, #f9731610 0%, transparent 70%), radial-gradient(ellipse 600px 300px at 80% 80%, #a78bfa08 0%, transparent 70%)",
        }}
      />

      <div className="relative max-w-6xl mx-auto px-6 py-10">

        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
              <BarChart3 size={16} className="text-orange-400" />
            </div>
            <span className="text-orange-400 text-sm font-medium tracking-wide uppercase">Growth Analytics</span>
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight">Channel Intelligence</h1>
          <p className="text-white/40 mt-2 text-base">Tune your 5 growth levers and project your channel's trajectory.</p>
        </div>

        {/* Top stats bar */}
        <div className="grid grid-cols-3 gap-4 mb-10">
          {[
            { label: "Projected Weekly", value: formatNum(projected.weekly), sub: "views/week", color: "#f97316", icon: <TrendingUp size={16} /> },
            { label: "Projected Monthly", value: formatNum(projected.monthly), sub: "views/month", color: "#a78bfa", icon: <Eye size={16} /> },
            { label: "Projected Yearly", value: formatNum(projected.yearly), sub: "views/year", color: "#22c55e", icon: <Zap size={16} /> },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/8 p-6 relative overflow-hidden"
              style={{ background: `linear-gradient(135deg, ${stat.color}0a 0%, transparent 60%)` }}
            >
              <div className="flex items-center gap-2 mb-3" style={{ color: stat.color }}>
                {stat.icon}
                <span className="text-xs font-medium uppercase tracking-wider opacity-70">{stat.label}</span>
              </div>
              <div className="text-4xl font-black tracking-tight" style={{ color: stat.color }}>
                {stat.value}
              </div>
              <div className="text-xs text-white/30 mt-1">{stat.sub}</div>
              <div
                className="absolute -right-4 -bottom-4 w-24 h-24 rounded-full opacity-5"
                style={{ background: stat.color }}
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">

          {/* 5 Levers */}
          <div>
            <div className="flex items-center gap-2 mb-5">
              <div className="w-1 h-5 rounded-full bg-orange-500" />
              <h2 className="text-lg font-bold text-white">5 Growth Levers</h2>
              <span className="text-xs text-white/30 ml-1">Drag to adjust</span>
            </div>
            <div className="flex flex-col gap-3">
              {levers.map((lever) => (
                <LeverSlider key={lever.id} lever={lever} onChange={(v) => updateLever(lever.id, v)} />
              ))}
            </div>
          </div>

          {/* View Projector visual */}
          <div>
            <div className="flex items-center gap-2 mb-5">
              <div className="w-1 h-5 rounded-full bg-purple-500" />
              <h2 className="text-lg font-bold text-white">View Projector</h2>
            </div>

            {/* Growth curve visual */}
            <div className="rounded-2xl border border-white/8 bg-white/3 p-6 mb-4">
              <p className="text-xs text-white/40 uppercase tracking-wider mb-4">12-Week Growth Curve</p>
              <div className="flex items-end gap-1.5 h-32">
                {Array.from({ length: 12 }, (_, i) => {
                  const growth = projected.weekly * Math.pow(1.08, i);
                  const maxH = projected.weekly * Math.pow(1.08, 11);
                  const heightPct = (growth / maxH) * 100;
                  const isLast = i === 11;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className="w-full rounded-t-sm transition-all duration-500"
                        style={{
                          height: `${heightPct}%`,
                          background: isLast
                            ? "linear-gradient(180deg, #f97316, #f97316aa)"
                            : i > 8
                            ? "linear-gradient(180deg, #f9731688, #f9731644)"
                            : "linear-gradient(180deg, #f9731644, #f9731622)",
                        }}
                      />
                      {(i === 0 || i === 5 || i === 11) && (
                        <span className="text-[9px] text-white/25">W{i + 1}</span>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between mt-3">
                <div>
                  <p className="text-xs text-white/30">Week 1</p>
                  <p className="text-sm font-bold text-white">{formatNum(projected.weekly)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-white/30">Week 12</p>
                  <p className="text-sm font-bold text-orange-400">
                    {formatNum(Math.round(projected.weekly * Math.pow(1.08, 11)))}
                  </p>
                </div>
              </div>
            </div>

            {/* Lever impact breakdown */}
            <div className="rounded-2xl border border-white/8 bg-white/3 p-5">
              <p className="text-xs text-white/40 uppercase tracking-wider mb-4">Lever Impact</p>
              <div className="flex flex-col gap-2.5">
                {levers.map((lever) => {
                  const normalized = (lever.value - lever.min) / (lever.max - lever.min);
                  const impact = Math.round(normalized * lever.multiplier * 100);
                  return (
                    <div key={lever.id} className="flex items-center gap-3">
                      <span className="text-xs text-white/40 w-24 truncate">{lever.label}</span>
                      <div className="flex-1 h-1.5 rounded-full bg-white/8 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${normalized * 100}%`, background: lever.color }}
                        />
                      </div>
                      <span className="text-xs font-mono w-10 text-right" style={{ color: lever.color }}>
                        +{impact}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Series Planner */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-1 h-5 rounded-full bg-sky-400" />
              <h2 className="text-lg font-bold text-white">Series Planner</h2>
              <span className="text-xs text-white/30 ml-1">{series.length} series · {totalPlannedEps} total episodes</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-white/40">
                <div className="w-2 h-2 rounded-full bg-orange-500" />
                <span>{activeSeries} active</span>
              </div>
              <button
                onClick={addSeries}
                className="flex items-center gap-2 text-xs font-medium text-white bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/30 px-3 py-2 rounded-lg transition-all"
              >
                <Play size={11} />
                Add Series
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/8 bg-white/3 overflow-hidden">
            <div className="grid grid-cols-[16px_1fr_90px_60px_80px_60px_16px] gap-3 px-4 py-2.5 border-b border-white/6">
              {["", "Title", "Cadence", "Eps", "Status", "Est. Views", ""].map((h, i) => (
                <span key={i} className="text-[10px] text-white/25 uppercase tracking-wider font-medium">
                  {h}
                </span>
              ))}
            </div>
            <div className="p-3 flex flex-col gap-2">
              {series.length === 0 ? (
                <div className="text-center py-10 text-white/25 text-sm">
                  No series yet — click Add Series to start planning
                </div>
              ) : (
                series.map((entry) => (
                  <SeriesRow
                    key={entry.id}
                    entry={entry}
                    onUpdate={updateSeries}
                    onRemove={removeSeries}
                  />
                ))
              )}
            </div>

            {/* Totals footer */}
            {series.length > 0 && (
              <div className="flex justify-between items-center px-7 py-3 border-t border-white/6 bg-white/2">
                <span className="text-xs text-white/30">Total projected views across all series</span>
                <span className="text-sm font-bold text-orange-400 font-mono">
                  {formatNum(series.reduce((a, s) => a + s.estimatedViews, 0))}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom spacing */}
        <div className="h-16" />
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap');
        input[type='range'] { -webkit-appearance: none; appearance: none; }
        select option { background: #1a1a2e; color: white; }
      `}</style>
    </div>
  );
}

// Fix missing Upload icon ref
function Upload({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/>
      <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  );
}
