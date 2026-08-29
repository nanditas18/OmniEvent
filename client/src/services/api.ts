import { Event, User, Team, JudgeScore, Announcement, KPIMetrics } from '../types';

const API_BASE = '/api';

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(errorData.error || `HTTP ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Events
  getEvents: (): Promise<Event[]> => fetchJSON(`${API_BASE}/events`),
  createEvent: (data: { name: string; date?: string; location?: string }): Promise<Event> =>
    fetchJSON(`${API_BASE}/events`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteEvent: (eventId: string): Promise<{ success: boolean; deletedId: string }> =>
    fetchJSON(`${API_BASE}/events/${eventId}`, {
      method: 'DELETE',
    }),
  getEventSummary: (eventId: string): Promise<KPIMetrics> =>
    fetchJSON(`${API_BASE}/events/${eventId}/summary`),

  // Attendees
  getAttendees: (eventId: string, search?: string, status?: string): Promise<User[]> => {
    const params = new URLSearchParams({ eventId });
    if (search) params.append('search', search);
    if (status) params.append('status', status);
    return fetchJSON(`${API_BASE}/attendees?${params.toString()}`);
  },
  registerAttendee: (data: { name: string; email: string; skills: string[]; eventId: string; role?: string }): Promise<User> =>
    fetchJSON(`${API_BASE}/attendees`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  registerTeam: (data: {
    teamName: string;
    members: Array<{ name: string; email: string; skills: string[] }>;
    eventId: string;
  }): Promise<{ team: Team; members: User[] }> =>
    fetchJSON(`${API_BASE}/attendees/register-team`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteAttendee: (attendeeId: string): Promise<{ success: boolean; deletedId: string }> =>
    fetchJSON(`${API_BASE}/attendees/${attendeeId}`, {
      method: 'DELETE',
    }),
  updateAttendee: (
    attendeeId: string,
    data: { name?: string; email?: string; skills?: string[] }
  ): Promise<User> =>
    fetchJSON(`${API_BASE}/attendees/${attendeeId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  bulkSeedAttendees: (eventId: string): Promise<User[]> =>
    fetchJSON(`${API_BASE}/attendees/bulk-seed`, {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    }),
  toggleCheckIn: (attendeeId: string, checkedIn: boolean): Promise<User> =>
    fetchJSON(`${API_BASE}/attendees/${attendeeId}/checkin`, {
      method: 'PATCH',
      body: JSON.stringify({ checkedIn }),
    }),

  // Teams
  getTeams: (eventId: string): Promise<Team[]> =>
    fetchJSON(`${API_BASE}/teams?eventId=${eventId}`),
  createTeam: (data: { name: string; description?: string; techStack?: string[]; eventId: string; memberIds?: string[] }): Promise<Team> =>
    fetchJSON(`${API_BASE}/teams`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  batchCreateTeams: (data: { teams: any[]; eventId: string }): Promise<Team[]> =>
    fetchJSON(`${API_BASE}/teams/batch`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Scores
  getScores: (teamId?: string): Promise<JudgeScore[]> => {
    const url = teamId ? `${API_BASE}/scores?teamId=${teamId}` : `${API_BASE}/scores`;
    return fetchJSON(url);
  },
  submitScore: (data: {
    teamId: string;
    judgeName: string;
    innovationScore: number;
    techScore: number;
    presentationScore: number;
    comments: string;
  }): Promise<JudgeScore> =>
    fetchJSON(`${API_BASE}/scores`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Announcements
  getAnnouncements: (eventId: string): Promise<Announcement[]> =>
    fetchJSON(`${API_BASE}/announcements?eventId=${eventId}`),
  createAnnouncement: (data: {
    title: string;
    content: string;
    priority: 'NORMAL' | 'CRITICAL';
    eventId: string;
  }): Promise<Announcement> =>
    fetchJSON(`${API_BASE}/announcements`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // AI Server Endpoints
  matchmakeAI: (attendees: User[], apiKey?: string) =>
    fetchJSON<{ teams: any[] }>(`${API_BASE}/ai/matchmake`, {
      method: 'POST',
      body: JSON.stringify({ attendees, apiKey }),
    }),
  polishAnnouncementAI: (rawContent: string, priority: string, apiKey?: string) =>
    fetchJSON<{ title: string; content: string }>(`${API_BASE}/ai/polish-announcement`, {
      method: 'POST',
      body: JSON.stringify({ rawContent, priority, apiKey }),
    }),
  synthesizeFeedbackAI: (teamName: string, judgeScores: JudgeScore[], apiKey?: string) =>
    fetchJSON<any>(`${API_BASE}/ai/synthesize-feedback`, {
      method: 'POST',
      body: JSON.stringify({ teamName, judgeScores, apiKey }),
    }),
};
