import React, { useState } from 'react';
import { Team, JudgeScore, AISynthesizeResult } from '../types';
import { Trophy, Award, Star, Sparkles, MessageSquare, Plus, Loader2, CheckCircle2, ChevronRight, X } from 'lucide-react';
import { api } from '../services/api';
import { geminiService } from '../services/geminiService';

interface JudgingMatrixProps {
  teams: Team[];
  scores: JudgeScore[];
  onScoreSubmitted: () => void;
}

export const JudgingMatrix: React.FC<JudgingMatrixProps> = ({
  teams,
  scores,
  onScoreSubmitted,
}) => {
  const [selectedTeamId, setSelectedTeamId] = useState<string>(teams[0]?.id || '');
  const [judgeName, setJudgeName] = useState('');
  const [innScore, setInnScore] = useState(8.5);
  const [techScore, setTechScore] = useState(8.5);
  const [presScore, setPresScore] = useState(8.5);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // AI Feedback Synthesis modal state
  const [synthesizingTeam, setSynthesizingTeam] = useState<Team | null>(null);
  const [synthesisLoading, setSynthesisLoading] = useState(false);
  const [synthesisResult, setSynthesisResult] = useState<AISynthesizeResult | null>(null);
  const [synthesisError, setSynthesisError] = useState('');

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId) return;

    setSubmitting(true);
    setSuccessMsg('');
    try {
      await api.submitScore({
        teamId: selectedTeamId,
        judgeName: judgeName.trim() || 'Anonymous Judge',
        innovationScore: Number(innScore),
        techScore: Number(techScore),
        presentationScore: Number(presScore),
        comments: comments.trim(),
      });

      setSuccessMsg('Judge score submitted successfully! Leaderboard updated in real-time.');
      setComments('');
      onScoreSubmitted();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to submit score.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSynthesizeFeedback = async (team: Team) => {
    setSynthesizingTeam(team);
    setSynthesisLoading(true);
    setSynthesisResult(null);
    setSynthesisError('');

    const teamScores = scores.filter((s) => s.teamId === team.id);

    try {
      const res = await geminiService.synthesizeFeedback(team.name, teamScores);
      setSynthesisResult(res);
    } catch (err: any) {
      setSynthesisError(err.message || 'Failed to synthesize feedback.');
    } finally {
      setSynthesisLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Banner & Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Score Submission Form */}
        <div className="lg:col-span-5 warm-card p-6 border-dusty-dark">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-6 h-6 text-burgundy" />
            <h2 className="font-serif-heading text-2xl font-bold text-burgundy">
              Submit Judge Scoring
            </h2>
          </div>

          {successMsg && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmitScore} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                Select Project Team
              </label>
              <select
                value={selectedTeamId}
                onChange={(e) => setSelectedTeamId(e.target.value)}
                className="w-full bg-canvas border border-rose-border rounded-xl px-3 py-2 text-xs font-semibold text-burgundy focus:outline-none focus:border-burgundy"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    #{t.leaderboardRank} - {t.name} (Current: {t.totalScore.toFixed(1)} pts)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                Judge Name / Title
              </label>
              <input
                type="text"
                value={judgeName}
                onChange={(e) => setJudgeName(e.target.value)}
                placeholder="e.g. Dr. Sarah Jenkins (Venture Lead)"
                className="w-full bg-canvas border border-rose-border rounded-xl px-3 py-2 text-xs text-burgundy focus:outline-none focus:border-burgundy"
              />
            </div>

            {/* Score Sliders */}
            <div className="space-y-3 bg-creme-light p-3.5 rounded-xl border border-rose-border">
              <div>
                <div className="flex justify-between text-xs font-semibold text-burgundy mb-1">
                  <span>Innovation & Originality (1-10)</span>
                  <span className="font-mono text-burgundy font-bold">{innScore}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="0.5"
                  value={innScore}
                  onChange={(e) => setInnScore(parseFloat(e.target.value))}
                  className="w-full accent-burgundy cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-burgundy mb-1">
                  <span>Technical Execution & Depth (1-10)</span>
                  <span className="font-mono text-burgundy font-bold">{techScore}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="0.5"
                  value={techScore}
                  onChange={(e) => setTechScore(parseFloat(e.target.value))}
                  className="w-full accent-burgundy cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-burgundy mb-1">
                  <span>Presentation & UX Polishing (1-10)</span>
                  <span className="font-mono text-burgundy font-bold">{presScore}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="0.5"
                  value={presScore}
                  onChange={(e) => setPresScore(parseFloat(e.target.value))}
                  className="w-full accent-burgundy cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                Judge Comments & Constructive Critique
              </label>
              <textarea
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Outstanding architectural layout, excellent Gemini API integration..."
                rows={3}
                className="w-full bg-canvas border border-rose-border rounded-xl p-3 text-xs text-burgundy focus:outline-none focus:border-burgundy resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-burgundy hover:bg-burgundy-hover text-canvas font-semibold text-xs rounded-xl shadow-warm flex items-center justify-center gap-2 transition-all"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin text-dusty" />
              ) : (
                <Plus className="w-4 h-4 text-dusty" />
              )}
              <span>Submit Score & Recalculate Leaderboard</span>
            </button>
          </form>
        </div>

        {/* Live Leaderboard Matrix */}
        <div className="lg:col-span-7 warm-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-6 h-6 text-burgundy" />
                <h2 className="font-serif-heading text-2xl font-bold text-burgundy">
                  Dynamic Project Leaderboard
                </h2>
              </div>
              <span className="text-xs font-mono font-semibold px-2.5 py-1 bg-dusty text-burgundy rounded-lg border border-dusty-dark">
                Live Auto-Sorting
              </span>
            </div>

            <div className="space-y-3">
              {teams.map((team, index) => {
                const teamScoreList = scores.filter((s) => s.teamId === team.id);
                const techList: string[] = (() => {
                  try {
                    return JSON.parse(team.techStack || '[]');
                  } catch {
                    return [];
                  }
                })();

                return (
                  <div
                    key={team.id}
                    className="p-4 bg-canvas border border-rose-border rounded-xl hover:border-dusty-dark transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      {/* Rank Badge */}
                      <div
                        className={`w-9 h-9 rounded-xl font-mono-stats font-bold text-sm flex items-center justify-center flex-shrink-0 shadow-warm-sm ${
                          index === 0
                            ? 'bg-amber-400 text-amber-950 border border-amber-500'
                            : index === 1
                            ? 'bg-slate-300 text-slate-900 border border-slate-400'
                            : index === 2
                            ? 'bg-amber-700 text-canvas border border-amber-800'
                            : 'bg-creme text-burgundy border border-rose-border'
                        }`}
                      >
                        #{index + 1}
                      </div>

                      <div>
                        <div className="font-serif-heading text-xl font-bold text-burgundy flex items-center gap-2">
                          {team.name}
                          {index === 0 && (
                            <Star className="w-4 h-4 fill-amber-400 text-amber-600 inline" />
                          )}
                        </div>
                        <p className="text-xs text-rose-clay line-clamp-1 mt-0.5">
                          {team.description}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {techList.map((t) => (
                            <span
                              key={t}
                              className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-dusty-soft text-burgundy border border-rose-border"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-auto">
                      <div className="text-right">
                        <div className="font-mono-stats text-2xl font-bold text-burgundy">
                          {team.totalScore.toFixed(1)}
                        </div>
                        <div className="text-[10px] text-rose-clay font-medium">
                          {teamScoreList.length} Judge Review{teamScoreList.length !== 1 ? 's' : ''}
                        </div>
                      </div>

                      <button
                        onClick={() => handleSynthesizeFeedback(team)}
                        title="Synthesize AI Judge Feedback Report"
                        className="p-2.5 bg-dusty hover:bg-dusty-dark text-burgundy rounded-xl border border-rose-border transition-all flex items-center gap-1.5"
                      >
                        <Sparkles className="w-4 h-4 text-burgundy" />
                        <span className="text-xs font-semibold hidden sm:inline">
                          AI Report
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* AI Synthesis Modal / Drawer */}
      {synthesizingTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-creme-light border border-rose-border rounded-2xl p-6 max-w-xl w-full shadow-warm-lg relative">
            <button
              onClick={() => setSynthesizingTeam(null)}
              className="absolute top-4 right-4 text-rose-clay hover:text-burgundy"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-dusty text-burgundy rounded-xl">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-serif-heading text-2xl font-bold text-burgundy">
                  Gemini Feedback Synthesis
                </h3>
                <p className="text-xs text-rose-clay">
                  Synthesized report for <strong>{synthesizingTeam.name}</strong>
                </p>
              </div>
            </div>

            {synthesisLoading ? (
              <div className="py-12 text-center text-burgundy flex flex-col items-center gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
                <p className="text-xs font-semibold">
                  Gemini AI consolidating raw judge scores & comments...
                </p>
              </div>
            ) : synthesisError ? (
              <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl">
                {synthesisError}
              </div>
            ) : synthesisResult ? (
              <div className="space-y-4">
                <div className="p-4 bg-canvas border border-rose-border rounded-xl text-xs text-burgundy leading-relaxed">
                  <span className="text-[10px] font-semibold text-rose-clay uppercase tracking-wider block mb-1">
                    Overall Summary Narrative
                  </span>
                  {synthesisResult.summary}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-950 text-xs">
                    <span className="font-bold text-[11px] text-emerald-900 block mb-1.5">
                      Key Strengths
                    </span>
                    <ul className="list-disc list-inside space-y-1">
                      {synthesisResult.keyStrengths?.map((str, i) => (
                        <li key={i}>{str}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-950 text-xs">
                    <span className="font-bold text-[11px] text-amber-900 block mb-1.5">
                      Growth Opportunities
                    </span>
                    <ul className="list-disc list-inside space-y-1">
                      {synthesisResult.growthAreas?.map((g, i) => (
                        <li key={i}>{g}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="p-3.5 bg-dusty-soft border border-rose-border rounded-xl text-burgundy text-xs">
                  <span className="font-bold text-[11px] text-burgundy block mb-1">
                    Recommended Next Steps
                  </span>
                  {synthesisResult.nextSteps}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
