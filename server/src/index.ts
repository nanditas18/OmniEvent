import path from 'path';
import { fileURLToPath } from 'url';

// Re-create __dirname for ES module scope
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

import express, { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  },
});

const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Helper function to recalculate team leaderboard ranks
async function updateLeaderboardRanks(eventId: string) {
  const teams = await prisma.team.findMany({
    where: { eventId },
    include: { judgeScores: true, members: true },
  });

  // Calculate updated total scores for each team
  const teamsWithScores = teams.map((team) => {
    let avgTotal = 0;
    if (team.judgeScores.length > 0) {
      const sum = team.judgeScores.reduce((acc, s) => acc + s.totalScore, 0);
      avgTotal = Number((sum / team.judgeScores.length).toFixed(2));
    } else {
      avgTotal = team.totalScore;
    }
    return { ...team, calculatedScore: avgTotal };
  });

  // Sort descending by calculated score
  teamsWithScores.sort((a, b) => b.calculatedScore - a.calculatedScore);

  // Batch update ranks
  for (let i = 0; i < teamsWithScores.length; i++) {
    const rank = i + 1;
    await prisma.team.update({
      where: { id: teamsWithScores[i].id },
      data: {
        leaderboardRank: rank,
        totalScore: teamsWithScores[i].calculatedScore,
      },
    });
  }

  const updatedTeams = await prisma.team.findMany({
    where: { eventId },
    include: { judgeScores: true, members: true },
    orderBy: { leaderboardRank: 'asc' },
  });

  io.emit('leaderboard:updated', updatedTeams);
  return updatedTeams;
}

// -------------------------------------------------------------
// EVENT ENDPOINTS
// -------------------------------------------------------------
app.get('/api/events', async (req: Request, res: Response) => {
  try {
    const events = await prisma.event.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(events);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/events', async (req: Request, res: Response) => {
  const { name, date, location, status } = req.body;
  try {
    const event = await prisma.event.create({
      data: {
        name,
        date: date || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        location: location || 'Main Auditorium',
        status: status || 'ACTIVE',
      },
    });

    io.emit('event:created', event);
    res.status(201).json(event);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/events/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    await prisma.event.delete({ where: { id } });
    io.emit('event:deleted', id);
    res.json({ success: true, deletedId: id });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/events/:id/summary', async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const totalAttendees = await prisma.user.count({ where: { eventId: id } });
    const checkedInCount = await prisma.user.count({
      where: { eventId: id, checkedIn: true },
    });
    const totalTeams = await prisma.team.count({ where: { eventId: id } });
    const topTeam = await prisma.team.findFirst({
      where: { eventId: id },
      orderBy: { totalScore: 'desc' },
    });

    const checkInRate = totalAttendees > 0 ? Math.round((checkedInCount / totalAttendees) * 100) : 0;

    res.json({
      totalAttendees,
      checkedInCount,
      checkInRate,
      totalTeams,
      topScore: topTeam ? topTeam.totalScore : 0,
      topTeamName: topTeam ? topTeam.name : 'N/A',
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// -------------------------------------------------------------
// ATTENDEE ENDPOINTS
// -------------------------------------------------------------
app.get('/api/attendees', async (req: Request, res: Response) => {
  const { eventId, search, status } = req.query;
  try {
    const where: any = {};
    if (eventId) where.eventId = String(eventId);
    if (status === 'checkedIn') where.checkedIn = true;
    if (status === 'unassigned') where.teamId = null;
    if (search) {
      where.OR = [
        { name: { contains: String(search) } },
        { email: { contains: String(search) } },
        { skills: { contains: String(search) } },
      ];
    }

    const attendees = await prisma.user.findMany({
      where,
      include: { team: true },
      orderBy: { name: 'asc' },
    });

    res.json(attendees);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/attendees', async (req: Request, res: Response) => {
  const { name, email, skills, eventId, role } = req.body;
  try {
    const skillsJson = Array.isArray(skills) ? JSON.stringify(skills) : String(skills || '[]');
    const newAttendee = await prisma.user.create({
      data: {
        name,
        email,
        skills: skillsJson,
        eventId,
        role: role || 'ATTENDEE',
        checkedIn: false,
      },
    });

    io.emit('attendee:registered', newAttendee);

    // Update KPI metrics
    const totalAttendees = await prisma.user.count({ where: { eventId } });
    const checkedInCount = await prisma.user.count({ where: { eventId, checkedIn: true } });
    io.emit('kpi:updated', { eventId, totalAttendees, checkedInCount });

    res.status(201).json(newAttendee);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Register Team Together Endpoint (Multi-Member Registration)
app.post('/api/attendees/register-team', async (req: Request, res: Response) => {
  const { teamName, members, eventId } = req.body;
  if (!teamName || !Array.isArray(members) || members.length === 0 || !eventId) {
    return res.status(400).json({ error: 'teamName, members array, and eventId are required' });
  }

  try {
    // 1. Create the Team
    const team = await prisma.team.create({
      data: {
        name: teamName,
        description: 'Pre-Formed Team Registered Together',
        techStack: JSON.stringify([]),
        eventId,
      },
    });

    // 2. Register all Team Members linked to team.id
    const registeredMembers = [];
    for (const mem of members) {
      const skillsJson = Array.isArray(mem.skills) ? JSON.stringify(mem.skills) : String(mem.skills || '[]');
      const user = await prisma.user.create({
        data: {
          name: mem.name,
          email: mem.email,
          skills: skillsJson,
          eventId,
          teamId: team.id,
          checkedIn: false,
        },
      });
      registeredMembers.push(user);
      io.emit('attendee:registered', user);
    }

    // 3. Fetch full team with members
    const fullTeam = await prisma.team.findUnique({
      where: { id: team.id },
      include: { members: true, judgeScores: true },
    });

    io.emit('team:created', fullTeam);

    // Update KPI metrics
    const totalAttendees = await prisma.user.count({ where: { eventId } });
    const checkedInCount = await prisma.user.count({ where: { eventId, checkedIn: true } });
    const totalTeams = await prisma.team.count({ where: { eventId } });
    io.emit('kpi:updated', { eventId, totalAttendees, checkedInCount, totalTeams });

    res.status(201).json({ team: fullTeam, members: registeredMembers });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete Participant Endpoint
app.delete('/api/attendees/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const attendee = await prisma.user.findUnique({ where: { id } });
    if (!attendee) {
      return res.status(404).json({ error: 'Participant not found' });
    }

    const eventId = attendee.eventId;
    await prisma.user.delete({ where: { id } });

    io.emit('attendee:deleted', { id, eventId });

    // Broadcast updated summary metrics
    const totalAttendees = await prisma.user.count({ where: { eventId } });
    const checkedInCount = await prisma.user.count({ where: { eventId, checkedIn: true } });
    io.emit('kpi:updated', { eventId, totalAttendees, checkedInCount });

    res.json({ success: true, deletedId: id });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// On-demand bulk import 10 sample test attendees
app.post('/api/attendees/bulk-seed', async (req: Request, res: Response) => {
  const { eventId } = req.body;
  if (!eventId) {
    return res.status(400).json({ error: 'eventId is required' });
  }

  const sampleAttendees = [
    { name: 'Alex Morgan', email: `alex.${Date.now()}@example.com`, skills: JSON.stringify(['UI/UX', 'Figma', 'React']) },
    { name: 'Devon Vance', email: `devon.${Date.now()}@example.com`, skills: JSON.stringify(['AI/ML', 'Python', 'Gemini SDK']) },
    { name: 'Elena Rostova', email: `elena.${Date.now()}@example.com`, skills: JSON.stringify(['Backend', 'Node.js', 'Prisma']) },
    { name: 'Samira Reddy', email: `samira.${Date.now()}@example.com`, skills: JSON.stringify(['Product', 'Agile', 'User Research']) },
    { name: 'Lucas Dupont', email: `lucas.${Date.now()}@example.com`, skills: JSON.stringify(['Frontend', 'Vue.js', 'Tailwind']) },
    { name: 'Zoe Martinez', email: `zoe.${Date.now()}@example.com`, skills: JSON.stringify(['Cloud', 'AWS', 'Docker']) },
    { name: 'Jonas Lindqvist', email: `jonas.${Date.now()}@example.com`, skills: JSON.stringify(['Full-Stack', 'Next.js', 'PostgreSQL']) },
    { name: 'Aria Takahashi', email: `aria.${Date.now()}@example.com`, skills: JSON.stringify(['Mobile', 'Flutter', 'Firebase']) },
    { name: 'Gabriel Silva', email: `gabriel.${Date.now()}@example.com`, skills: JSON.stringify(['DevOps', 'Kubernetes', 'Terraform']) },
    { name: 'Hannah Abbott', email: `hannah.${Date.now()}@example.com`, skills: JSON.stringify(['Cybersecurity', 'Rust', 'Crypto']) },
  ];

  try {
    const createdList = [];
    for (const item of sampleAttendees) {
      const u = await prisma.user.create({
        data: {
          name: item.name,
          email: item.email,
          skills: item.skills,
          eventId,
          checkedIn: false,
        },
      });
      createdList.push(u);
    }

    io.emit('attendees:bulkCreated', { eventId, count: createdList.length });

    const totalAttendees = await prisma.user.count({ where: { eventId } });
    const checkedInCount = await prisma.user.count({ where: { eventId, checkedIn: true } });
    io.emit('kpi:updated', { eventId, totalAttendees, checkedInCount });

    res.status(201).json(createdList);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update Participant Details Endpoint (Edit Name, Email, Skills)
app.patch('/api/attendees/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, email, skills } = req.body;
  try {
    const dataToUpdate: any = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (email !== undefined) dataToUpdate.email = email;
    if (skills !== undefined) {
      dataToUpdate.skills = Array.isArray(skills) ? JSON.stringify(skills) : String(skills);
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
      include: { team: true },
    });

    io.emit('attendee:updated', updatedUser);
    res.json(updatedUser);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle Check-In Endpoint
app.patch('/api/attendees/:id/checkin', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { checkedIn } = req.body;
  try {
    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        checkedIn: Boolean(checkedIn),
        checkedInAt: checkedIn ? new Date() : null,
      },
      include: { team: true },
    });

    // Broadcast WebSocket update
    io.emit('attendee:updated', updatedUser);

    // Broadcast updated summary metrics
    const summaryData = await prisma.user.aggregate({
      where: { eventId: updatedUser.eventId },
      _count: { id: true },
    });
    const checkedInCount = await prisma.user.count({
      where: { eventId: updatedUser.eventId, checkedIn: true },
    });

    io.emit('kpi:updated', {
      eventId: updatedUser.eventId,
      totalAttendees: summaryData._count.id,
      checkedInCount,
    });

    res.json(updatedUser);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// -------------------------------------------------------------
// TEAM ENDPOINTS
// -------------------------------------------------------------
app.get('/api/teams', async (req: Request, res: Response) => {
  const { eventId } = req.query;
  try {
    const where: any = {};
    if (eventId) where.eventId = String(eventId);

    const teams = await prisma.team.findMany({
      where,
      include: {
        members: true,
        judgeScores: true,
      },
      orderBy: { leaderboardRank: 'asc' },
    });

    res.json(teams);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/teams', async (req: Request, res: Response) => {
  const { name, description, techStack, eventId, memberIds } = req.body;
  try {
    const team = await prisma.team.create({
      data: {
        name,
        description: description || 'AI Matchmade Team',
        techStack: JSON.stringify(techStack || []),
        eventId,
      },
    });

    if (Array.isArray(memberIds) && memberIds.length > 0) {
      await prisma.user.updateMany({
        where: { id: { in: memberIds } },
        data: { teamId: team.id },
      });
    }

    await updateLeaderboardRanks(eventId);

    const fullTeam = await prisma.team.findUnique({
      where: { id: team.id },
      include: { members: true, judgeScores: true },
    });

    io.emit('team:created', fullTeam);
    res.status(201).json(fullTeam);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Batch Create Teams endpoint for AI Matchmaker
app.post('/api/teams/batch', async (req: Request, res: Response) => {
  const { teams, eventId } = req.body;
  try {
    const createdTeams = [];
    for (const teamData of teams) {
      const team = await prisma.team.create({
        data: {
          name: teamData.name,
          description: teamData.rationale || 'AI Matchmade Team',
          techStack: JSON.stringify(teamData.techStack || []),
          eventId,
        },
      });

      if (Array.isArray(teamData.memberIds) && teamData.memberIds.length > 0) {
        await prisma.user.updateMany({
          where: { id: { in: teamData.memberIds } },
          data: { teamId: team.id },
        });
      }
      createdTeams.push(team);
    }

    await updateLeaderboardRanks(eventId);
    io.emit('teams:batchCreated', createdTeams);
    res.status(201).json(createdTeams);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// -------------------------------------------------------------
// JUDGE SCORES ENDPOINTS
// -------------------------------------------------------------
app.get('/api/scores', async (req: Request, res: Response) => {
  const { teamId } = req.query;
  try {
    const where: any = {};
    if (teamId) where.teamId = String(teamId);

    const scores = await prisma.judgeScore.findMany({
      where,
      include: { team: true },
      orderBy: { createdAt: 'desc' },
    });

    res.json(scores);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/scores', async (req: Request, res: Response) => {
  const { teamId, judgeName, innovationScore, techScore, presentationScore, comments } = req.body;
  try {
    const inn = Number(innovationScore);
    const tech = Number(techScore);
    const pres = Number(presentationScore);
    const totalScore = Number((inn + tech + pres).toFixed(2));

    const judgeScore = await prisma.judgeScore.create({
      data: {
        teamId,
        judgeName: judgeName || 'Anonymous Judge',
        innovationScore: inn,
        techScore: tech,
        presentationScore: pres,
        comments: comments || '',
        totalScore,
      },
      include: { team: true },
    });

    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (team) {
      await updateLeaderboardRanks(team.eventId);
    }

    io.emit('score:submitted', judgeScore);
    res.status(201).json(judgeScore);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// -------------------------------------------------------------
// ANNOUNCEMENT ENDPOINTS
// -------------------------------------------------------------
app.get('/api/announcements', async (req: Request, res: Response) => {
  const { eventId } = req.query;
  try {
    const where: any = {};
    if (eventId) where.eventId = String(eventId);

    const announcements = await prisma.announcement.findMany({
      where,
      orderBy: { timestamp: 'desc' },
    });

    res.json(announcements);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/announcements', async (req: Request, res: Response) => {
  const { title, content, priority, eventId } = req.body;
  try {
    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        priority: priority || 'NORMAL',
        eventId,
      },
    });

    io.emit('announcement:created', announcement);
    res.status(201).json(announcement);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// -------------------------------------------------------------
// GEMINI AI INTEGRATION ENDPOINTS
// -------------------------------------------------------------
app.post('/api/ai/matchmake', async (req: Request, res: Response) => {
  const { attendees, apiKey } = req.body;
  const keyToUse = apiKey || process.env.GEMINI_API_KEY;

  if (!keyToUse) {
    return res.status(400).json({
      error: 'GEMINI_API_KEY is required. Please set it in the UI or environment variable.',
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: keyToUse });
    const prompt = `
You are an expert technical event organizer and hackathon team builder.
Given the following list of checked-in attendees and their skills, group them into balanced 4-person (or up to 4-person) teams with complementary skills (e.g., 1 UI/UX, 1 Frontend, 1 Backend/Cloud, 1 AI/ML or Data Science).

Attendee List:
${JSON.stringify(attendees, null, 2)}

Return ONLY a strict valid JSON object with the following schema, with no markdown code fences:
{
  "teams": [
    {
      "name": "Creative Evocative Team Name",
      "rationale": "Clear explanation why these skills complement each other",
      "techStack": ["Primary Tech 1", "Primary Tech 2", "Primary Tech 3"],
      "memberIds": ["attendee-id-1", "attendee-id-2", "attendee-id-3", "attendee-id-4"]
    }
  ]
}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const text = response.text?.trim() || '';
    const cleanText = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const result = JSON.parse(cleanText);

    res.json(result);
  } catch (error: any) {
    console.error('Gemini Matchmake Error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate AI team matching' });
  }
});

app.post('/api/ai/polish-announcement', async (req: Request, res: Response) => {
  const { rawContent, priority, apiKey } = req.body;
  const keyToUse = apiKey || process.env.GEMINI_API_KEY;

  if (!keyToUse) {
    return res.status(400).json({
      error: 'GEMINI_API_KEY is required.',
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: keyToUse });
    const prompt = `
You are a head event director for an elite technology summit.
Polish the following rough announcement draft into a professional, engaging, clear broadcast announcement.

Priority level: ${priority || 'NORMAL'}
Raw Notes: "${rawContent}"

Return ONLY a JSON object:
{
  "title": "Short Attention-Grabbing Headline",
  "content": "Polished, clear broadcast message formatted concisely."
}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const text = response.text?.trim() || '';
    const cleanText = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const result = JSON.parse(cleanText);

    res.json(result);
  } catch (error: any) {
    console.error('Gemini Polish Announcement Error:', error);
    res.status(500).json({ error: error.message || 'Failed to polish announcement' });
  }
});

app.post('/api/ai/synthesize-feedback', async (req: Request, res: Response) => {
  const { teamName, judgeScores, apiKey } = req.body;
  const keyToUse = apiKey || process.env.GEMINI_API_KEY;

  if (!keyToUse) {
    return res.status(400).json({
      error: 'GEMINI_API_KEY is required.',
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: keyToUse });
    const prompt = `
Synthesize the following raw judge scores and feedback comments for Team "${teamName}" into a polite, constructive, and actionable summary report.

Scores & Comments:
${JSON.stringify(judgeScores, null, 2)}

Return ONLY a JSON object:
{
  "summary": "Overall evaluation narrative",
  "keyStrengths": ["Strength 1", "Strength 2"],
  "growthAreas": ["Growth area 1", "Growth area 2"],
  "nextSteps": "Actionable advice for further iteration"
}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const text = response.text?.trim() || '';
    const cleanText = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const result = JSON.parse(cleanText);

    res.json(result);
  } catch (error: any) {
    console.error('Gemini Synthesize Feedback Error:', error);
    res.status(500).json({ error: error.message || 'Failed to synthesize judge feedback' });
  }
});

// Health monitoring API endpoint (MUST BE BEFORE STATIC SERVING)
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'OmniEvent Server', timestamp: new Date() });
});

// -------------------------------------------------------------
// FRONTEND STATIC SERVING & WILDCARD FALLBACK
// -------------------------------------------------------------

// Resolve candidate dist folder locations
const candidatePaths = [
  path.resolve(process.cwd(), 'client/dist'),
  path.resolve(process.cwd(), 'dist'),
  path.join(__dirname, '../../client/dist'),
  path.join(__dirname, '../../dist'),
];

let distPath = candidatePaths.find((p) => fs.existsSync(p));

if (distPath) {
  console.log(`[Static Assets] Serving compiled frontend from: ${distPath}`);
  app.use(express.static(distPath));

  // Single Page App wildcard route (MUST BE LAST)
  app.get('*', (req: Request, res: Response) => {
    res.sendFile(path.join(distPath!, 'index.html'));
  });
} else {
  console.warn(`[Warning] Dist folder not found. Tested paths:`, candidatePaths);
}

// Socket.io Connection Event
io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);
  socket.on('disconnect', () => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}`);
  });
});

server.listen(PORT, () => {
  console.log(`=================================================`);
  console.log(`🚀 OmniEvent Backend Server running on port ${PORT}`);
  console.log(`=================================================`);
});


// -------------------------------------------------------------
// FRONTEND STATIC SERVING & WILDCARD FALLBACK
// -------------------------------------------------------------

// Path points to client/dist relative to server/src
const frontendDist = path.join(__dirname, '../../client/dist');

// Serve compiled static assets from client/dist directory
app.use(express.static(frontendDist));

// Server health monitoring endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'OmniEvent Server', timestamp: new Date() });
});

// Wildcard route serving index.html for client-side routing
app.get('*', (req: Request, res: Response) => {
  res.sendFile(path.join(frontendDist, 'index.html'));
});

// -------------------------------------------------------------
// FRONTEND STATIC SERVING & WILDCARD FALLBACK
// -------------------------------------------------------------

// Path points to client/dist relative to server/src
const frontendDist = path.join(__dirname, '../../client/dist');

// Serve compiled static assets from client/dist directory
app.use(express.static(frontendDist));

// Server health monitoring endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'OmniEvent Server', timestamp: new Date() });
});

// Wildcard route serving index.html for client-side routing (MUST BE AFTER API ROUTES)
app.get('*', (req: Request, res: Response) => {
  res.sendFile(path.join(frontendDist, 'index.html'));
});

// Socket.io Connection Event
io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);
  socket.on('disconnect', () => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}`);
  });
});

server.listen(PORT, () => {
  console.log(`=================================================`);
  console.log(`🚀 OmniEvent Backend Server running on port ${PORT}`);
  console.log(`=================================================`);
});