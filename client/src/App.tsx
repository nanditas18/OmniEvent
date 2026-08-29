import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ApiKeyModal } from './components/ApiKeyModal';
import { CreateEventWizard } from './components/CreateEventWizard';
import { KPIMetricsBar } from './components/KPIMetricsBar';
import { CheckInTerminal } from './components/CheckInTerminal';
import { AIMatchmaker } from './components/AIMatchmaker';
import { JudgingMatrix } from './components/JudgingMatrix';
import { BroadcastHub } from './components/BroadcastHub';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { api } from './services/api';
import { socketService } from './services/socketService';
import { Event, User, Team, JudgeScore, Announcement, KPIMetrics } from './types';
import {
  UserCheck,
  Sparkles,
  Award,
  Megaphone,
  BarChart2,
  Bell,
  X,
  PlusCircle,
} from 'lucide-react';

export const App: React.FC = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);

  const [metrics, setMetrics] = useState<KPIMetrics | null>(null);
  const [attendees, setAttendees] = useState<User[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [scores, setScores] = useState<JudgeScore[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  const [activeTab, setActiveTab] = useState<
    'checkin' | 'matchmaker' | 'judging' | 'broadcast' | 'analytics'
  >('checkin');

  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [loadingData, setLoadingData] = useState(true);
  const [isWsConnected, setIsWsConnected] = useState(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);

  // Live Toast Notification State
  const [toast, setToast] = useState<{ id: string; message: string; type: 'info' | 'success' | 'alert' } | null>(null);

  const showToast = (message: string, type: 'info' | 'success' | 'alert' = 'info') => {
    setToast({ id: String(Date.now()), message, type });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // Initial load of events
  const loadEvents = () => {
    api
      .getEvents()
      .then((data) => {
        setEvents(data);
        if (data.length > 0) {
          if (!selectedEventId || !data.some((e) => e.id === selectedEventId)) {
            setSelectedEventId(data[0].id);
          }
          setIsCreatingEvent(false);
        } else {
          setIsCreatingEvent(true);
        }
      })
      .catch((err) => console.error('Failed to load events:', err));
  };

  useEffect(() => {
    loadEvents();
  }, []);

  // Fetch event specific data
  const loadEventData = (eventId: string) => {
    if (!eventId) return;
    setLoadingData(true);

    Promise.all([
      api.getEventSummary(eventId),
      api.getAttendees(eventId),
      api.getTeams(eventId),
      api.getScores(),
      api.getAnnouncements(eventId),
    ])
      .then(([summaryRes, attendeesRes, teamsRes, scoresRes, announcementsRes]) => {
        setMetrics(summaryRes);
        setAttendees(attendeesRes);
        setTeams(teamsRes);
        setScores(scoresRes);
        setAnnouncements(announcementsRes);
      })
      .catch((err) => console.error('Error fetching event data:', err))
      .finally(() => {
        setLoadingMetrics(false);
        setLoadingData(false);
      });
  };

  useEffect(() => {
    if (selectedEventId && !isCreatingEvent) {
      loadEventData(selectedEventId);
    }
  }, [selectedEventId, isCreatingEvent]);

  // Connect WebSockets and register live real-time listeners
  useEffect(() => {
    socketService.connect();

    const unsubConn = socketService.on('connection:change', (connected: boolean) => {
      setIsWsConnected(connected);
    });

    const unsubEventCreated = socketService.on('event:created', (newEvent: Event) => {
      setEvents((prev) => [newEvent, ...prev.filter((e) => e.id !== newEvent.id)]);
      setSelectedEventId(newEvent.id);
      setIsCreatingEvent(false);
      showToast(`🎉 New Event Initialized: "${newEvent.name}"`, 'success');
    });

    const unsubAttendee = socketService.on('attendee:updated', (updatedUser: User) => {
      setAttendees((prev) =>
        prev.map((a) => (a.id === updatedUser.id ? updatedUser : a))
      );
      if (selectedEventId) {
        api.getEventSummary(selectedEventId).then(setMetrics).catch(() => {});
      }
    });

    const unsubAttendeeDeleted = socketService.on('attendee:deleted', (data: { id: string; eventId: string }) => {
      setAttendees((prev) => prev.filter((a) => a.id !== data.id));
      showToast('🗑️ Participant removed from roster', 'info');
      if (selectedEventId) {
        api.getEventSummary(selectedEventId).then(setMetrics).catch(() => {});
      }
    });

    const unsubKpi = socketService.on('kpi:updated', (kpiData: any) => {
      if (kpiData.eventId === selectedEventId) {
        setMetrics((prev) => (prev ? { ...prev, ...kpiData } : prev));
      }
    });

    const unsubLeaderboard = socketService.on('leaderboard:updated', (updatedTeams: Team[]) => {
      setTeams(updatedTeams);
      if (selectedEventId) {
        api.getEventSummary(selectedEventId).then(setMetrics).catch(() => {});
      }
    });

    const unsubScore = socketService.on('score:submitted', (newScore: JudgeScore) => {
      setScores((prev) => [newScore, ...prev]);
      showToast(`🏆 New Judge Score submitted: ${newScore.totalScore} pts!`, 'success');
      if (selectedEventId) {
        api.getTeams(selectedEventId).then(setTeams).catch(() => {});
        api.getEventSummary(selectedEventId).then(setMetrics).catch(() => {});
      }
    });

    const unsubTeamCreated = socketService.on('team:created', (newTeam: Team) => {
      setTeams((prev) => [...prev, newTeam]);
      showToast(`🎉 New Team Formed: ${newTeam.name}`, 'info');
      if (selectedEventId) loadEventData(selectedEventId);
    });

    const unsubBatchTeams = socketService.on('teams:batchCreated', (newTeams: Team[]) => {
      showToast(`✨ ${newTeams.length} Gemini AI teams formed and assigned in DB!`, 'success');
      if (selectedEventId) loadEventData(selectedEventId);
    });

    const unsubAnnouncement = socketService.on('announcement:created', (newAnn: Announcement) => {
      setAnnouncements((prev) => [newAnn, ...prev]);
      showToast(
        newAnn.priority === 'CRITICAL'
          ? `🚨 CRITICAL BROADCAST: ${newAnn.title}`
          : `📢 Live Broadcast: ${newAnn.title}`,
        newAnn.priority === 'CRITICAL' ? 'alert' : 'info'
      );
    });

    return () => {
      unsubConn();
      unsubEventCreated();
      unsubAttendee();
      unsubAttendeeDeleted();
      unsubKpi();
      unsubLeaderboard();
      unsubScore();
      unsubTeamCreated();
      unsubBatchTeams();
      unsubAnnouncement();
    };
  }, [selectedEventId]);

  const handleToggleCheckIn = async (attendeeId: string, currentStatus: boolean) => {
    try {
      const updated = await api.toggleCheckIn(attendeeId, !currentStatus);
      setAttendees((prev) =>
        prev.map((a) => (a.id === updated.id ? updated : a))
      );
      if (selectedEventId) {
        const summary = await api.getEventSummary(selectedEventId);
        setMetrics(summary);
      }
    } catch (err) {
      console.error('Failed to toggle check in status:', err);
    }
  };

  const handleEventCreated = (newEvent: Event) => {
    setEvents((prev) => [newEvent, ...prev]);
    setSelectedEventId(newEvent.id);
    setIsCreatingEvent(false);
    showToast(`Fresh event context initialized: "${newEvent.name}"`, 'success');
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-burgundy">
      {/* Header Bar */}
      <Header
        events={events}
        selectedEventId={selectedEventId}
        onSelectEvent={(id) => {
          setSelectedEventId(id);
          setIsCreatingEvent(false);
        }}
        isWsConnected={isWsConnected}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        onCreateEventClick={() => setIsCreatingEvent(true)}
      />

      {/* Main Container */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Live WebSocket Toast Banner */}
        {toast && (
          <div
            className={`mb-6 p-4 rounded-xl border flex items-center justify-between shadow-warm-sm animate-fade-in ${
              toast.type === 'alert'
                ? 'bg-rose-600 text-canvas border-rose-700'
                : toast.type === 'success'
                ? 'bg-emerald-800 text-canvas border-emerald-900'
                : 'bg-burgundy text-dusty border-burgundy-hover'
            }`}
          >
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 animate-bounce" />
              <span className="text-xs font-semibold">{toast.message}</span>
            </div>
            <button
              onClick={() => setToast(null)}
              className="opacity-80 hover:opacity-100 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Blank-Slate Mode: Event Creation Wizard */}
        {isCreatingEvent || events.length === 0 ? (
          <CreateEventWizard
            onEventCreated={handleEventCreated}
            canCancel={events.length > 0}
            onCancel={() => setIsCreatingEvent(false)}
          />
        ) : (
          <>
            {/* KPI Metrics Summary Bar */}
            <KPIMetricsBar metrics={metrics} loading={loadingMetrics} />

            {/* Tabbed Navigation Bar */}
            <div className="border-b border-rose-border mb-6">
              <nav className="flex space-x-2 sm:space-x-4 overflow-x-auto pb-1" aria-label="Tabs">
                <button
                  onClick={() => setActiveTab('checkin')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-semibold text-xs transition-all border-b-2 ${
                    activeTab === 'checkin'
                      ? 'border-burgundy bg-creme text-burgundy shadow-warm-sm'
                      : 'border-transparent text-rose-clay hover:text-burgundy hover:bg-creme/50'
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Check-In Terminal</span>
                  <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-dusty text-burgundy font-mono">
                    {attendees.length}
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('matchmaker')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-semibold text-xs transition-all border-b-2 ${
                    activeTab === 'matchmaker'
                      ? 'border-burgundy bg-creme text-burgundy shadow-warm-sm'
                      : 'border-transparent text-rose-clay hover:text-burgundy hover:bg-creme/50'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-burgundy" />
                  <span>AI Matchmaker</span>
                  <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-burgundy text-dusty font-mono font-bold">
                    Gemini 2.5
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('judging')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-semibold text-xs transition-all border-b-2 ${
                    activeTab === 'judging'
                      ? 'border-burgundy bg-creme text-burgundy shadow-warm-sm'
                      : 'border-transparent text-rose-clay hover:text-burgundy hover:bg-creme/50'
                  }`}
                >
                  <Award className="w-4 h-4" />
                  <span>Judging Matrix</span>
                  <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-dusty text-burgundy font-mono">
                    {teams.length} Teams
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('broadcast')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-semibold text-xs transition-all border-b-2 ${
                    activeTab === 'broadcast'
                      ? 'border-burgundy bg-creme text-burgundy shadow-warm-sm'
                      : 'border-transparent text-rose-clay hover:text-burgundy hover:bg-creme/50'
                  }`}
                >
                  <Megaphone className="w-4 h-4" />
                  <span>Broadcast Hub</span>
                  <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-dusty text-burgundy font-mono">
                    {announcements.length}
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('analytics')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-semibold text-xs transition-all border-b-2 ${
                    activeTab === 'analytics'
                      ? 'border-burgundy bg-creme text-burgundy shadow-warm-sm'
                      : 'border-transparent text-rose-clay hover:text-burgundy hover:bg-creme/50'
                  }`}
                >
                  <BarChart2 className="w-4 h-4" />
                  <span>Analytics</span>
                </button>
              </nav>
            </div>

            {/* Tab Content Views */}
            {activeTab === 'checkin' && (
              <CheckInTerminal
                attendees={attendees}
                selectedEventId={selectedEventId}
                onToggleCheckIn={handleToggleCheckIn}
                onAttendeeRegistered={() => loadEventData(selectedEventId)}
                onAttendeeDeleted={() => loadEventData(selectedEventId)}
                loading={loadingData}
              />
            )}

            {activeTab === 'matchmaker' && (
              <AIMatchmaker
                attendees={attendees}
                selectedEventId={selectedEventId}
                onTeamsCreated={() => loadEventData(selectedEventId)}
              />
            )}

            {activeTab === 'judging' && (
              <JudgingMatrix
                teams={teams}
                scores={scores}
                onScoreSubmitted={() => loadEventData(selectedEventId)}
              />
            )}

            {activeTab === 'broadcast' && (
              <BroadcastHub
                announcements={announcements}
                selectedEventId={selectedEventId}
                onAnnouncementCreated={() => loadEventData(selectedEventId)}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsDashboard
                attendees={attendees}
                teams={teams}
                scores={scores}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-rose-border bg-creme py-4 mt-12 text-center text-xs text-rose-clay">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>OmniEvent — User-Driven Smart Event Management Platform</span>
          <span className="font-mono text-[11px]">
            Node.js + Socket.io + Prisma + Google Gemini 2.5 Flash
          </span>
        </div>
      </footer>

      {/* Gemini API Key Modal */}
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        onKeySaved={() => {
          showToast('Gemini API Key saved for active SDK session.', 'success');
        }}
      />
    </div>
  );
};
