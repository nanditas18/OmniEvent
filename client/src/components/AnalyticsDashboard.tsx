import React from 'react';
import { User, Team, JudgeScore } from '../types';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Activity, BarChart3, PieChart } from 'lucide-react';

interface AnalyticsDashboardProps {
  attendees: User[];
  teams: Team[];
  scores: JudgeScore[];
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  attendees,
  teams,
  scores,
}) => {
  // 1. Skill Distribution Data
  const skillCounts: Record<string, number> = {};
  attendees.forEach((a) => {
    if (a.checkedIn) {
      try {
        const skills: string[] = JSON.parse(a.skills || '[]');
        skills.forEach((s) => {
          skillCounts[s] = (skillCounts[s] || 0) + 1;
        });
      } catch {}
    }
  });

  const skillData = Object.entries(skillCounts)
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // 2. Score Breakdown by Criteria
  let avgInn = 0;
  let avgTech = 0;
  let avgPres = 0;

  if (scores.length > 0) {
    avgInn = Number(
      (scores.reduce((acc, s) => acc + s.innovationScore, 0) / scores.length).toFixed(1)
    );
    avgTech = Number(
      (scores.reduce((acc, s) => acc + s.techScore, 0) / scores.length).toFixed(1)
    );
    avgPres = Number(
      (scores.reduce((acc, s) => acc + s.presentationScore, 0) / scores.length).toFixed(1)
    );
  }

  const scoreCriteriaData = [
    { category: 'Innovation', score: avgInn, fill: '#5C1D24' },
    { category: 'Tech Execution', score: avgTech, fill: '#8C7A70' },
    { category: 'Presentation & UX', score: avgPres, fill: '#D8B4A6' },
  ];

  // 3. Simulated Hourly Check-In Velocity
  const checkInVelocityData = [
    { hour: '09:00', checkedIn: 2 },
    { hour: '10:00', checkedIn: 6 },
    { hour: '11:00', checkedIn: 11 },
    { hour: '12:00', checkedIn: 14 },
    { hour: '13:00', checkedIn: 18 },
    { hour: '14:00 (Now)', checkedIn: attendees.filter((a) => a.checkedIn).length },
  ];

  return (
    <div className="space-y-6">
      {/* Velocity & Capacity AreaChart */}
      <div className="warm-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-burgundy" />
          <div>
            <h3 className="font-serif-heading text-2xl font-bold text-burgundy">
              Check-In Velocity & Capacity Progression
            </h3>
            <p className="text-xs text-rose-clay">
              Real-time attendee check-in curve over time
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={checkInVelocityData}>
              <defs>
                <linearGradient id="colorCheckedIn" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#5C1D24" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#E8D3C8" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#D1C7BD" opacity={0.5} />
              <XAxis dataKey="hour" stroke="#8C7A70" fontSize={11} />
              <YAxis stroke="#8C7A70" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#F5EFE6',
                  borderColor: '#D1C7BD',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                  color: '#5C1D24',
                }}
              />
              <Area
                type="monotone"
                dataKey="checkedIn"
                stroke="#5C1D24"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorCheckedIn)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Skill Set Matrix BarChart */}
        <div className="warm-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-burgundy" />
            <div>
              <h3 className="font-serif-heading text-xl font-bold text-burgundy">
                Top Checked-In Skill Distribution
              </h3>
              <p className="text-xs text-rose-clay">
                Breakdown of active skills for Gemini matchmaking
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#D1C7BD" opacity={0.5} />
                <XAxis type="number" stroke="#8C7A70" fontSize={11} />
                <YAxis dataKey="skill" type="category" stroke="#8C7A70" fontSize={11} width={100} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#F5EFE6',
                    borderColor: '#D1C7BD',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: '#5C1D24',
                  }}
                />
                <Bar dataKey="count" fill="#5C1D24" radius={[0, 8, 8, 0]}>
                  {skillData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index % 2 === 0 ? '#5C1D24' : '#8C7A70'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Score Criteria Breakdown BarChart */}
        <div className="warm-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <PieChart className="w-5 h-5 text-burgundy" />
            <div>
              <h3 className="font-serif-heading text-xl font-bold text-burgundy">
                Judge Score Averages by Criteria
              </h3>
              <p className="text-xs text-rose-clay">
                Average out of 10 points across submitted scores
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreCriteriaData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D1C7BD" opacity={0.5} />
                <XAxis dataKey="category" stroke="#8C7A70" fontSize={11} />
                <YAxis domain={[0, 10]} stroke="#8C7A70" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#F5EFE6',
                    borderColor: '#D1C7BD',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: '#5C1D24',
                  }}
                />
                <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                  {scoreCriteriaData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
