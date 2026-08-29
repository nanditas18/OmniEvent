export interface Event {
  id: string;
  name: string;
  date: string;
  status: 'ACTIVE' | 'UPCOMING' | 'COMPLETED';
  location: string;
  createdAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  skills: string; // JSON array string
  checkedIn: boolean;
  checkedInAt?: string | null;
  avatar?: string | null;
  role: string;
  eventId: string;
  teamId?: string | null;
  team?: Team | null;
}

export interface Team {
  id: string;
  name: string;
  description: string;
  techStack: string; // JSON array string
  leaderboardRank: number;
  totalScore: number;
  eventId: string;
  members?: User[];
  judgeScores?: JudgeScore[];
}

export interface JudgeScore {
  id: string;
  teamId: string;
  judgeName: string;
  innovationScore: number;
  techScore: number;
  presentationScore: number;
  comments: string;
  totalScore: number;
  createdAt: string;
  team?: Team;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: 'NORMAL' | 'CRITICAL';
  timestamp: string;
  eventId: string;
}

export interface KPIMetrics {
  totalAttendees: number;
  checkedInCount: number;
  checkInRate: number;
  totalTeams: number;
  topScore: number;
  topTeamName: string;
}

export interface AIMatchTeamRecommendation {
  name: string;
  rationale: string;
  techStack: string[];
  memberIds: string[];
  memberNames?: string[];
}

export interface AISynthesizeResult {
  summary: string;
  keyStrengths: string[];
  growthAreas: string[];
  nextSteps: string;
}
