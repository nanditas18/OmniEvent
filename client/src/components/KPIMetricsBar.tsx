import React from 'react';
import { KPIMetrics } from '../types';
import { Users, UserCheck, ShieldCheck, Trophy, TrendingUp } from 'lucide-react';

interface KPIMetricsBarProps {
  metrics: KPIMetrics | null;
  loading: boolean;
}

export const KPIMetricsBar: React.FC<KPIMetricsBarProps> = ({ metrics, loading }) => {
  if (loading || !metrics) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="warm-card p-5 animate-pulse h-28 flex flex-col justify-between">
            <div className="h-4 bg-rose-border/40 rounded w-1/2"></div>
            <div className="h-8 bg-rose-border/60 rounded w-3/4"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* 1. Total Registered */}
      <div className="warm-card warm-card-hover p-5 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-clay">
            Total Registered
          </span>
          <div className="p-2.5 bg-dusty-soft text-burgundy rounded-xl border border-rose-border/50">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between">
          <span className="font-mono-stats text-3xl font-bold text-burgundy">
            {metrics.totalAttendees}
          </span>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            +100% capacity
          </span>
        </div>
      </div>

      {/* 2. Checked-In Capacity */}
      <div className="warm-card warm-card-hover p-5 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-clay">
            Checked-In Attendees
          </span>
          <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl border border-emerald-200">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between">
          <span className="font-mono-stats text-3xl font-bold text-burgundy">
            {metrics.checkedInCount}
          </span>
          <span className="text-xs font-mono font-bold text-burgundy">
            {metrics.checkInRate}% Rate
          </span>
        </div>
        {/* Progress bar */}
        <div className="w-full bg-creme-dark rounded-full h-1.5 mt-2.5 overflow-hidden">
          <div
            className="bg-burgundy h-1.5 rounded-full transition-all duration-500"
            style={{ width: `${Math.min(metrics.checkInRate, 100)}%` }}
          />
        </div>
      </div>

      {/* 3. Teams Formed */}
      <div className="warm-card warm-card-hover p-5 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-clay">
            Active Projects / Teams
          </span>
          <div className="p-2.5 bg-dusty text-burgundy rounded-xl border border-dusty-dark">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between">
          <span className="font-mono-stats text-3xl font-bold text-burgundy">
            {metrics.totalTeams}
          </span>
          <span className="text-xs text-rose-clay font-medium">
            Balanced Squads
          </span>
        </div>
      </div>

      {/* 4. Top Leaderboard Score */}
      <div className="warm-card warm-card-hover p-5 relative overflow-hidden border-dusty-dark">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-clay">
            Top Project Score
          </span>
          <div className="p-2.5 bg-burgundy text-dusty rounded-xl shadow-warm-sm">
            <Trophy className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between">
          <span className="font-mono-stats text-3xl font-bold text-burgundy">
            {metrics.topScore > 0 ? `${metrics.topScore.toFixed(1)}/30` : '0.0'}
          </span>
          <span className="text-xs font-semibold text-burgundy bg-dusty/60 px-2 py-0.5 rounded-full max-w-[120px] truncate">
            {metrics.topTeamName}
          </span>
        </div>
      </div>
    </div>
  );
};
