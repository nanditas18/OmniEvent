import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding OmniEvent database...');

  // Clean existing database
  await prisma.judgeScore.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.team.deleteMany({});
  await prisma.announcement.deleteMany({});
  await prisma.event.deleteMany({});

  // 1. Create Events
  const event1 = await prisma.event.create({
    data: {
      id: 'evt-omnihack-2026',
      name: 'OmniHack 2026: AI & Sustainability',
      date: 'Aug 29-31, 2026',
      location: 'Grand Pavilion & Virtual',
      status: 'ACTIVE',
    },
  });

  const event2 = await prisma.event.create({
    data: {
      id: 'evt-design-jam',
      name: 'Global Design Jam & UX Summit',
      date: 'Sept 15, 2026',
      location: 'Design Center Studio',
      status: 'UPCOMING',
    },
  });

  const event3 = await prisma.event.create({
    data: {
      id: 'evt-web3-future',
      name: 'Web3 & Decentralized Future Summit',
      date: 'Oct 02, 2026',
      location: 'Innovation Hub',
      status: 'UPCOMING',
    },
  });

  console.log('Created 3 events.');

  // 2. Create Teams for Event 1
  const teamsData = [
    {
      id: 'team-ecovision',
      name: 'EcoVision AI',
      description: 'Real-time satellite and IoT carbon footprint monitoring platform with Gemini insights.',
      techStack: JSON.stringify(['React', 'TypeScript', 'Gemini AI', 'Python', 'Tailwind CSS']),
      leaderboardRank: 1,
      totalScore: 28.5,
      eventId: event1.id,
    },
    {
      id: 'team-neuralgrid',
      name: 'NeuralGrid Energy',
      description: 'Peer-to-peer renewable energy trading powered by micro-smart contracts and predictive AI.',
      techStack: JSON.stringify(['Next.js', 'Solidity', 'PyTorch', 'Node.js']),
      leaderboardRank: 2,
      totalScore: 27.0,
      eventId: event1.id,
    },
    {
      id: 'team-breathe-safe',
      name: 'BreatheSafe Urban',
      description: 'Hyper-local air quality crowd-sensing network with automated alert systems.',
      techStack: JSON.stringify(['Vue.js', 'Express', 'C++', 'Raspberry Pi']),
      leaderboardRank: 3,
      totalScore: 25.8,
      eventId: event1.id,
    },
    {
      id: 'team-agrisense',
      name: 'AgriSense Harvest',
      description: 'Computer vision precision agriculture system for soil optimization and water savings.',
      techStack: JSON.stringify(['React Native', 'TensorFlow', 'FastAPI']),
      leaderboardRank: 4,
      totalScore: 24.2,
      eventId: event1.id,
    },
    {
      id: 'team-circularity',
      name: 'Circularity Index',
      description: 'Supply chain transparency dashboard rating industrial waste reuse capabilities.',
      techStack: JSON.stringify(['SvelteKit', 'PostgreSQL', 'GraphQL']),
      leaderboardRank: 5,
      totalScore: 22.9,
      eventId: event1.id,
    },
    {
      id: 'team-oceania',
      name: 'Oceania Plastics Guard',
      description: 'Autonomous marine cleanup drone fleet routing with satellite AI imagery.',
      techStack: JSON.stringify(['Rust', 'OpenCV', 'ROS2', 'WebAssembly']),
      leaderboardRank: 6,
      totalScore: 21.4,
      eventId: event1.id,
    },
  ];

  for (const team of teamsData) {
    await prisma.team.create({ data: team });
  }

  console.log('Created 6 teams.');

  // 3. Create Attendees (20 attendees with diverse skills)
  const attendeesData = [
    {
      name: 'Sophia Vance',
      email: 'sophia.vance@example.com',
      skills: JSON.stringify(['UI/UX Design', 'Figma', 'Frontend', 'React']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 4),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: 'team-ecovision',
    },
    {
      name: 'Marcus Chen',
      email: 'marcus.chen@example.com',
      skills: JSON.stringify(['AI/ML', 'Gemini SDK', 'Python', 'PyTorch']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 3.5),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: 'team-ecovision',
    },
    {
      name: 'Elena Rostova',
      email: 'elena.rostova@example.com',
      skills: JSON.stringify(['Backend', 'Node.js', 'GraphQL', 'Prisma']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 3),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: 'team-ecovision',
    },
    {
      name: 'David Kalu',
      email: 'david.kalu@example.com',
      skills: JSON.stringify(['Cloud', 'AWS', 'Docker', 'DevOps']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 2.8),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: 'team-ecovision',
    },

    // NeuralGrid Team Members
    {
      name: 'Aria Takahashi',
      email: 'aria.t@example.com',
      skills: JSON.stringify(['Smart Contracts', 'Solidity', 'Web3', 'Frontend']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 5),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: 'team-neuralgrid',
    },
    {
      name: 'Liam O\'Connor',
      email: 'liam.oc@example.com',
      skills: JSON.stringify(['Full-Stack', 'Next.js', 'Node.js', 'PostgreSQL']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 4.2),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: 'team-neuralgrid',
    },
    {
      name: 'Zoe Martinez',
      email: 'zoe.m@example.com',
      skills: JSON.stringify(['Data Science', 'Python', 'Predictive Modeling']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 2),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: 'team-neuralgrid',
    },

    // BreatheSafe Team Members
    {
      name: 'Tariq Al-Mansoor',
      email: 'tariq.m@example.com',
      skills: JSON.stringify(['Embedded C++', 'Raspberry Pi', 'IoT', 'Sensors']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 1.5),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: 'team-breathe-safe',
    },
    {
      name: 'Chloe Bennett',
      email: 'chloe.b@example.com',
      skills: JSON.stringify(['Vue.js', 'Tailwind CSS', 'Mobile UI']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 1.2),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: 'team-breathe-safe',
    },

    // Unassigned Checked-In Attendees (Ready for Gemini Matchmaker)
    {
      name: 'Vikram Patel',
      email: 'vikram.p@example.com',
      skills: JSON.stringify(['AI/ML', 'Computer Vision', 'PyTorch', 'FastAPI']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 0.8),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: null,
    },
    {
      name: 'Maya Lin',
      email: 'maya.l@example.com',
      skills: JSON.stringify(['UI/UX Design', 'Brand Identity', 'Figma', 'Prototyping']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 0.6),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: null,
    },
    {
      name: 'Jonas Lindqvist',
      email: 'jonas.l@example.com',
      skills: JSON.stringify(['Backend', 'Go', 'Kubernetes', 'Microservices']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 0.5),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: null,
    },
    {
      name: 'Aaliyah Washington',
      email: 'aaliyah.w@example.com',
      skills: JSON.stringify(['Frontend', 'React', 'Three.js', 'WebGL']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 0.4),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: null,
    },
    {
      name: 'Gabriel Silva',
      email: 'gabriel.s@example.com',
      skills: JSON.stringify(['Mobile Dev', 'Flutter', 'Firebase', 'Dart']),
      checkedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 0.3),
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: null,
    },

    // Not Yet Checked-In Attendees
    {
      name: 'Hannah Abbott',
      email: 'hannah.a@example.com',
      skills: JSON.stringify(['Cybersecurity', 'Ethical Hacking', 'Rust']),
      checkedIn: false,
      checkedInAt: null,
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: null,
    },
    {
      name: 'Oliver Thorne',
      email: 'oliver.t@example.com',
      skills: JSON.stringify(['Game Dev', 'Unity', 'C#', '3D Modeling']),
      checkedIn: false,
      checkedInAt: null,
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: null,
    },
    {
      name: 'Nadia Ibrahim',
      email: 'nadia.i@example.com',
      skills: JSON.stringify(['NLP', 'Gemini API', 'LLM Fine-tuning', 'Python']),
      checkedIn: false,
      checkedInAt: null,
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: null,
    },
    {
      name: 'Lucas Dupont',
      email: 'lucas.d@example.com',
      skills: JSON.stringify(['Fintech', 'Stripe API', 'PostgreSQL', 'Express']),
      checkedIn: false,
      checkedInAt: null,
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: null,
    },
    {
      name: 'Samira Reddy',
      email: 'samira.r@example.com',
      skills: JSON.stringify(['Product Management', 'User Research', 'Agile']),
      checkedIn: false,
      checkedInAt: null,
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: null,
    },
    {
      name: 'Benjamin Ross',
      email: 'ben.ross@example.com',
      skills: JSON.stringify(['DevOps', 'Terraform', 'CI/CD', 'Docker']),
      checkedIn: false,
      checkedInAt: null,
      role: 'ATTENDEE',
      eventId: event1.id,
      teamId: null,
    },
  ];

  for (const attendee of attendeesData) {
    await prisma.user.create({ data: attendee });
  }

  console.log('Created 20 attendees.');

  // 4. Judge Scores
  const judgeScoresData = [
    {
      teamId: 'team-ecovision',
      judgeName: 'Dr. Sarah Jenkins (AI Director)',
      innovationScore: 9.8,
      techScore: 9.5,
      presentationScore: 9.2,
      comments: 'Outstanding integration of satellite telemetry with Gemini AI. Visual dashboard is exceptionally polished.',
      totalScore: 28.5,
    },
    {
      teamId: 'team-neuralgrid',
      judgeName: 'Alex Rivera (Venture Partner)',
      innovationScore: 9.2,
      techScore: 9.1,
      presentationScore: 8.7,
      comments: 'Solid technical implementation of micro-grid energy contracts. Great live demo.',
      totalScore: 27.0,
    },
    {
      teamId: 'team-breathe-safe',
      judgeName: 'Priya Mehta (CleanTech Lead)',
      innovationScore: 8.5,
      techScore: 8.8,
      presentationScore: 8.5,
      comments: 'Impressive hardware-software integration with custom sensor hardware. Highly scalable.',
      totalScore: 25.8,
    },
  ];

  for (const score of judgeScoresData) {
    await prisma.judgeScore.create({ data: score });
  }

  console.log('Created judge scores.');

  // 5. Announcements
  const announcementsData = [
    {
      title: 'Welcome to OmniHack 2026!',
      content: 'Hackathon hacking has officially commenced! Mentor desks are open in Hall B and online via discord channel #mentors.',
      priority: 'NORMAL',
      eventId: event1.id,
      timestamp: new Date(Date.now() - 3600000 * 5),
    },
    {
      title: 'CRITICAL: Midnight Snack & Catering Station Open',
      content: 'Fresh artisanal wood-fired pizza and espresso are served in the Grand Pavilion. Please bring your QR attendee badge.',
      priority: 'CRITICAL',
      eventId: event1.id,
      timestamp: new Date(Date.now() - 3600000 * 1),
    },
    {
      title: 'Upcoming AI Matchmaking Workshop',
      content: 'Unassigned participants are invited to Room 204 for the Gemini-powered skill matching session starting in 15 minutes.',
      priority: 'NORMAL',
      eventId: event1.id,
      timestamp: new Date(Date.now() - 3600000 * 0.3),
    },
  ];

  for (const ann of announcementsData) {
    await prisma.announcement.create({ data: ann });
  }

  console.log('Created initial announcements.');
  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
