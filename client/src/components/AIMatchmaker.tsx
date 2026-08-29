import React, { useState } from 'react';
import { User, AIMatchTeamRecommendation } from '../types';
import { Sparkles, Users, Layers, CheckCircle, ArrowRight, Loader2, Info } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { api } from '../services/api';

interface AIMatchmakerProps {
  attendees: User[];
  selectedEventId: string;
  onTeamsCreated: () => void;
}

export const AIMatchmaker: React.FC<AIMatchmakerProps> = ({
  attendees,
  selectedEventId,
  onTeamsCreated,
}) => {
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [recommendations, setRecommendations] = useState<AIMatchTeamRecommendation[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Unassigned attendees who are checked in
  const unassignedCheckedIn = attendees.filter((a) => a.checkedIn && !a.teamId);

  const handleGenerateTeams = async () => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const results = await geminiService.matchmakeAttendees(unassignedCheckedIn);
      setRecommendations(results);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate AI team matchmaking recommendations.');
    } finally {
      setLoading(false);
    }
  };

  const handleCommitTeams = async () => {
    if (recommendations.length === 0) return;
    setCommitting(true);
    setErrorMsg('');
    try {
      await api.batchCreateTeams({
        teams: recommendations,
        eventId: selectedEventId,
      });
      setSuccessMsg(`Successfully created ${recommendations.length} new teams in the database!`);
      setRecommendations([]);
      onTeamsCreated();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to commit teams to database.');
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="warm-card p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-dusty text-burgundy text-xs font-semibold mb-3 border border-dusty-dark">
              <Sparkles className="w-3.5 h-3.5" />
              Powered by Google Gemini 2.5 Flash SDK
            </div>
            <h2 className="font-serif-heading text-3xl font-bold text-burgundy">
              AI Smart Matchmaker
            </h2>
            <p className="text-xs text-rose-clay mt-1.5 leading-relaxed">
              Gemini AI analyzes skill set matrix of checked-in participants and clusters them into balanced, cross-functional 4-person squads with optimal tech synergy.
            </p>
          </div>

          <div className="bg-canvas border border-rose-border p-4 rounded-xl text-center min-w-[200px]">
            <div className="text-2xl font-mono-stats font-bold text-burgundy">
              {unassignedCheckedIn.length}
            </div>
            <div className="text-[11px] font-semibold text-rose-clay uppercase tracking-wider mt-1">
              Unassigned Checked-In Attendees
            </div>
          </div>
        </div>

        {/* Trigger Button */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            onClick={handleGenerateTeams}
            disabled={loading || unassignedCheckedIn.length === 0}
            className={`px-6 py-3 rounded-xl font-semibold text-xs shadow-warm transition-all flex items-center gap-2 ${
              loading || unassignedCheckedIn.length === 0
                ? 'bg-rose-border/50 text-rose-clay cursor-not-allowed'
                : 'bg-burgundy text-canvas hover:bg-burgundy-hover'
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-dusty" />
                <span>Gemini Analyzing Skill Matrix...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-dusty" />
                <span>Generate Balanced Teams with Gemini AI</span>
              </>
            )}
          </button>

          {recommendations.length > 0 && (
            <button
              onClick={handleCommitTeams}
              disabled={committing}
              className="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-canvas font-semibold text-xs rounded-xl shadow-warm flex items-center gap-2 transition-all"
            >
              {committing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle className="w-4 h-4" />
              )}
              <span>Commit & Form {recommendations.length} Teams in DB</span>
            </button>
          )}
        </div>
      </div>

      {/* Error & Success Messages */}
      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
          <Info className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold rounded-xl flex items-center gap-2 shadow-warm-sm">
          <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Available Candidates Preview */}
      {recommendations.length === 0 && (
        <div className="warm-card p-6">
          <h3 className="font-serif-heading text-xl font-bold text-burgundy mb-4">
            Checked-In Unassigned Candidates ({unassignedCheckedIn.length})
          </h3>
          {unassignedCheckedIn.length === 0 ? (
            <p className="text-xs text-rose-clay italic py-4">
              All checked-in attendees have already been assigned to teams! Check in more attendees in the Check-In Terminal.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {unassignedCheckedIn.map((cand) => {
                const skills: string[] = (() => {
                  try {
                    return JSON.parse(cand.skills || '[]');
                  } catch {
                    return [];
                  }
                })();

                return (
                  <div
                    key={cand.id}
                    className="p-3.5 bg-canvas border border-rose-border rounded-xl flex items-start gap-3"
                  >
                    <div className="w-8 h-8 rounded-full bg-dusty text-burgundy font-bold flex items-center justify-center text-xs border border-dusty-dark flex-shrink-0">
                      {cand.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-semibold text-xs text-burgundy">
                        {cand.name}
                      </div>
                      <div className="text-[10px] text-rose-clay font-mono">
                        {cand.email}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {skills.map((sk) => (
                          <span
                            key={sk}
                            className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-dusty-soft text-burgundy border border-rose-border"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* AI Recommendations View */}
      {recommendations.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-heading text-2xl font-bold text-burgundy">
              Gemini AI Squad Recommendations ({recommendations.length})
            </h3>
            <span className="text-xs text-rose-clay">
              Review rationale before committing to database
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {recommendations.map((teamRec, idx) => (
              <div
                key={idx}
                className="warm-card p-5 border-dusty-dark flex flex-col justify-between"
              >
                <div>
                  {/* Editable Team Name Header */}
                  <div className="mb-3">
                    <label className="text-[10px] font-semibold text-rose-clay uppercase tracking-wider block mb-1 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-burgundy" />
                      Team Name (Editable)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={teamRec.name}
                        onChange={(e) => {
                          const updated = [...recommendations];
                          updated[idx] = { ...updated[idx], name: e.target.value };
                          setRecommendations(updated);
                        }}
                        placeholder="Enter custom team name..."
                        className="font-serif-heading text-2xl font-bold text-burgundy bg-canvas border border-rose-border rounded-xl px-3 py-1.5 w-full focus:outline-none focus:border-burgundy"
                      />
                      <span className="px-2.5 py-1.5 bg-dusty text-burgundy text-[11px] font-bold rounded-lg border border-dusty-dark whitespace-nowrap">
                        {teamRec.memberIds.length} Members
                      </span>
                    </div>
                  </div>

                  {/* AI Rationale */}
                  <div className="p-3 bg-canvas border border-rose-border rounded-xl text-xs text-burgundy mb-4 leading-relaxed">
                    <div className="font-semibold text-[10px] uppercase tracking-wider text-rose-clay mb-1 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-burgundy" />
                      Gemini Match Rationale
                    </div>
                    {teamRec.rationale}
                  </div>

                  {/* Recommended Tech Stack */}
                  <div className="mb-4">
                    <span className="text-[10px] font-semibold text-rose-clay uppercase tracking-wider block mb-1.5">
                      Suggested Tech Stack
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {teamRec.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-0.5 bg-burgundy/10 text-burgundy font-mono text-[10px] font-semibold rounded-md border border-burgundy/20"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Team Members */}
                  <div>
                    <span className="text-[10px] font-semibold text-rose-clay uppercase tracking-wider block mb-1.5">
                      Assigned Squad Members
                    </span>
                    <div className="space-y-1.5">
                      {teamRec.memberIds.map((mId, mIdx) => {
                        const memberObj = attendees.find((a) => a.id === mId);
                        const name = memberObj ? memberObj.name : teamRec.memberNames?.[mIdx] || mId;
                        const skills = memberObj
                          ? (() => {
                              try {
                                return JSON.parse(memberObj.skills || '[]');
                              } catch {
                                return [];
                              }
                            })()
                          : [];

                        return (
                          <div
                            key={mId}
                            className="flex items-center justify-between p-2 rounded-lg bg-canvas border border-rose-border text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <Users className="w-3.5 h-3.5 text-rose-clay" />
                              <span className="font-semibold text-burgundy">{name}</span>
                            </div>
                            <div className="flex gap-1">
                              {skills.slice(0, 2).map((s: string) => (
                                <span
                                  key={s}
                                  className="text-[9px] font-medium text-rose-clay bg-creme px-1.5 py-0.5 rounded"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
