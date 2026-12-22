export type Project = {
  name: string; url: string; href: string; year: string; tag: string;
  description: string; tech: string[]; image: string; video?: string;
};

export const projects: Project[] = [
  {
    name: 'Amria', url: 'amria.org', href: 'https://amria.org', year: '2024', tag: 'AI, medical', image: '/scene/amria.jpg',
    description: 'Processes CT scans into 3D diagnostic models at 92.35% accuracy using computer vision. Built at the Cascadia JS AI Hackathon. Top 10 out of 300+ attendees.',
    tech: ['Python', 'Computer Vision', '3D Modeling', 'AI/ML'],
  },
  {
    name: 'Quantaify', url: 'quantaify.org', href: 'https://quantaify.org', year: '2024', tag: 'Fintech', image: '/scene/quantaify.jpg',
    description: 'Full-stack paper trading platform with real market data, portfolio tracking, and a live leaderboard. iOS app coming soon.',
    tech: ['Next.js', 'Supabase', 'SwiftUI', 'Finnhub API'],
  },
  {
    name: 'Fling', url: 'fling.vedanshanand.com', href: 'https://fling.vedanshanand.com', year: '2025', tag: 'Open source, ML', image: '/scene/fling.jpg',
    description: 'Open-source Python library that wraps scikit-learn behind a beginner-first API. Handles data splitting, preprocessing, missing values, and encoding automatically, and explains every decision in plain English. Train a model in 3 lines.',
    tech: ['Python', 'scikit-learn', 'Open Source'],
  },
  {
    name: 'Block Buddy', url: 'blockbuddy.theincredibots.com', href: 'https://blockbuddy.theincredibots.com', year: '2026', tag: 'Education, Incredibots',
    image: '/scene/blockbuddy.jpg', video: '/scene/blockbuddy.mp4',
    description: 'A free drag-and-drop coding playground for kids aged seven and up, built with FTC 26336 The Incredibots. Children snap blocks together and press Go to make a character move, talk and play. No typing, no accounts.',
    tech: ['Next.js', 'Block Editor', 'Open Source'],
  },
  {
    name: 'Incredibots Academy', url: 'learn.theincredibots.com', href: 'https://learn.theincredibots.com', year: '2026', tag: 'Education, FTC',
    image: '/scene/academy.jpg', video: '/scene/academy.mp4',
    description: 'A free, self-paced FIRST Tech Challenge curriculum built with FTC 26336 The Incredibots. 77 lessons across CAD, programming, electronics, mechanical, business and FIRST, with a Java playground and wiring simulator in the browser.',
    tech: ['Next.js', 'Java Playground', 'Wiring Simulator'],
  },
  {
    name: 'FTC TeamForge', url: 'ftcteamforge.com', href: 'https://ftcteamforge.com', year: '2025', tag: 'Team tool, FTC',
    image: '/scene/teamforge.jpg', video: '/scene/teamforge.mp4',
    description: 'A free season management app for FTC teams, built with FTC 26336 The Incredibots. Tasks, calendar, notes, goals and a daily log in one place, with each team’s work kept to itself.',
    tech: ['Web App', 'Team Dashboard', 'Google Sign-in'],
  },
];

export const nowItems = [
  { lead: 'Building with FTC 26336', rest: 'Block Buddy and Incredibots Academy' },
  { lead: 'Co-founder', rest: 'of the Investing Club' },
  { lead: 'Team Captain', rest: 'JV Tennis, 2025–2026' },
  { lead: 'Competing in DECA', rest: 'business and entrepreneurship events' },
  { lead: 'National Honor Society', rest: 'service and academic mentorship' },
  { lead: 'Shipping', rest: 'Amria, Quantaify and Fling' },
];

export type Activity = { name: string; category: string; description: string; role?: string; url?: string; href?: string };

export const activities: Activity[] = [
  { name: 'Incredibots FTC', category: 'Robotics', url: 'theincredibots.com', href: 'https://theincredibots.com', description: 'Member of Incredibots, doing outreach and build.' },
  { name: 'DECA', category: 'Business', description: 'Compete in business and entrepreneurship events, developing skills in marketing, finance, and management through case-based competitions.' },
  { name: 'Investing Club', category: 'Finance', url: 'theinvestingclub.org', href: 'https://theinvestingclub.org', description: 'Co-founder of the Investing Club. Analyze publicly traded companies, pitch stock ideas to the group, and manage a simulated portfolio.' },
  { name: 'National Honor Society', category: 'Academic', description: 'Inducted based on scholarship, leadership, service, and character. Participate in community service initiatives and academic mentorship.' },
  { name: 'JV Tennis', category: 'Athletics', role: 'Team Captain, 2025–2026', description: 'Compete for Eastside Catholic on the JV Tennis team. Earned MVP for the 2026 season and the Scholar Athlete Award for the 2025 season, balancing academics and athletics.' },
];

export type Honor = { award: string; issuer: string; date: string; desc: string; image: string; ratio: number };

// Three per stop on the awards wall; ratio is width / height of the photo.
export const honors: Honor[] = [
  { award: 'Most Valuable Player', issuer: 'JV Tennis', date: 'May 2026', desc: '2025-26 season', image: '/scene/award-0.jpg', ratio: 800 / 587 },
  { award: 'National Honor Society Membership', issuer: 'Eastside Catholic HS', date: 'May 2026', desc: 'Scholarship, leadership, service & character', image: '/scene/award-1.jpg', ratio: 900 / 700 },
  { award: 'Village Builder Award', issuer: 'JV Tennis', date: 'May 2026', desc: 'Team community & culture', image: '/scene/award-2.jpg', ratio: 628 / 800 },
  { award: 'Varsity Letter of Community Service', issuer: 'Eastside Catholic', date: 'Jun 2025', desc: '100 verified hours', image: '/scene/award-3.jpg', ratio: 900 / 695 },
  { award: 'Athletic Participation Award', issuer: 'JV Tennis', date: 'Jun 2026', desc: '2025-26 season', image: '/scene/award-4.jpg', ratio: 900 / 793 },
  { award: 'Athletic Participation Award', issuer: 'JV Tennis', date: 'Jun 2025', desc: '2025 season', image: '/scene/award-5.jpg', ratio: 900 / 796 },
  { award: 'Scholar Athlete Award', issuer: 'JV Tennis', date: 'Apr 2025', desc: '2024-25 season', image: '/scene/award-6.jpg', ratio: 800 / 597 },
  { award: 'Outstanding Service Award', issuer: 'Eastside Catholic MS', date: 'Jun 2024', desc: '2023-24 school year', image: '/scene/award-7.jpg', ratio: 900 / 756 },
  { award: 'Touchstone Award', issuer: 'Eastside Catholic MS', date: 'Jun 2024', desc: 'Quarter 4, 2023-24, work ethic & growth', image: '/scene/award-8.jpg', ratio: 900 / 714 },
];

export const EMAIL = 'vedansh.always@gmail.com';
