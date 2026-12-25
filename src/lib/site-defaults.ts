import {
  certs,
  education,
  experience,
  faq,
  me,
  process,
  projects,
  services,
  skills,
  stats,
  type Project,
  type RoleGroup,
  type Service,
} from "../studio/data";

export interface SiteContent {
  me: {
    name: string;
    logoText: string;
    handle: string;
    email: string;
    location: string;
    call: string;
    resume: string;
    portraitUrl: string;
    socials: { label: string; href: string }[];
  };
  hero: {
    headlineLine1: string;
    headlineLine2: string;
    pills: [string, string, string, string];
    cardLeft: string;
    cardRight: string;
    terminalTitle: string;
    terminalBadge: string;
    terminalWhoamiName: string;
    terminalWhoamiRole: string;
    terminalFocusItems: [string, string, string];
  };
  ribbonText: string;
  about: {
    eyebrow: string;
    statement: string;
    pills: [string, string, string];
    subtext: string;
  };
  stats: { value: number; suffix: string; label: string; note: string }[];
  services: Service[];
  projects: Project[];
  process: { n: string; title: string; body: string }[];
  experience: RoleGroup[];
  education: { school: string; deg: string; when: string; logo: string }[];
  certs: { title: string; org: string; when: string; logo: string; tone: string }[];
  skills: string[];
  skillBars: { label: string; percent: number; color: string }[];
  faq: { q: string; a: string }[];
  cloak: {
    title: string;
    caption: string;
  };
  footer: {
    eyebrow: string;
    title: string;
    portfolioUrl: string;
    madeByHeading: string;
    madeBySub: string;
    visitorBadge: string;
    copyright: string;
    bigWord: string;
  };
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  me: {
    name: me.name,
    logoText: "NITISH.S",
    handle: me.handle,
    email: me.email,
    location: me.location,
    call: me.call,
    resume: me.resume,
    portraitUrl: "/me-cut.webp",
    socials: me.socials.map((s) => ({ ...s })),
  },
  hero: {
    headlineLine1: "STUDENT DEVELOPER",
    headlineLine2: "CURIOUS LEARNER",
    pills: [
      "Tagore Engg College",
      "Open for projects",
      "Chennai, India",
      "AI, Web & Embedded",
    ],
    cardLeft: "CODE",
    cardRight: "BUILD",
    terminalTitle: "nitish@dev-terminal:~ (bash)",
    terminalBadge: "B.E. CSE 2025-29",
    terminalWhoamiName: "Nitish S.",
    terminalWhoamiRole: "Engineering Student Exploring Computer Science & AI",
    terminalFocusItems: [
      "AI-Driven Education (NeuroEdu)",
      "Wearable Assist Devices (IoT)",
      "Full-Stack Web",
    ],
  },
  ribbonText:
    "STUDENT DEVELOPER  •  REACT.JS  •  NODE.JS  •  PYTHON  •  AI & EDTECH  •  IOT & EMBEDDED  •  HACKATHONS  •  ",
  about: {
    eyebrow: "A BIT ABOUT ME",
    statement:
      "I’m an engineering student exploring artificial intelligence, software systems, and embedded technology. I build projects, compete in hackathons, and turn ideas into working code.",
    pills: ["Open for freelance", "Problem Solver", "Builds & Ships"],
    subtext:
      "Exploring core Computer Science concepts, scalable web systems, data structures, and hardware-software interaction at Tagore Engineering College, Chennai.",
  },
  stats: stats.map((s) => ({ ...s })),
  services: services.map((s) => ({ ...s, words: [...s.words] as [string, string], tags: [...s.tags] })),
  projects: projects.map((p) => ({ ...p, stack: [...p.stack] })),
  process: process.map((p) => ({ ...p })),
  experience: experience.map((g) => ({
    ...g,
    roles: g.roles.map((r) => ({ ...r })),
  })),
  education: education.map((e) => ({ ...e })),
  certs: certs.map((c) => ({ ...c })),
  skills: [...skills],
  skillBars: [
    { label: "Python & AI Systems", percent: 85, color: "var(--neo-pink)" },
    { label: "React.js & Tailwind CSS", percent: 85, color: "var(--neo-cyan)" },
    { label: "Node.js, Express & MongoDB", percent: 80, color: "var(--neo-green)" },
    { label: "Hardware & Embedded IoT", percent: 75, color: "var(--neo-purple)" },
    { label: "C++ / C & Java", percent: 80, color: "var(--neo-yellow)" },
    { label: "Cloud Computing & Git", percent: 75, color: "var(--neo-orange)" },
  ],
  faq: faq.map((f) => ({ ...f })),
  cloak: {
    title: "BUILT TO STAND OUT",
    caption: "// hover to part the cloak — Nitish S • Chennai",
  },
  footer: {
    eyebrow: "Open for freelance & opportunities",
    title: "That’s enough scrolling. Let’s build something.",
    portfolioUrl: "http://nitishportfolio.xo.je/",
    madeByHeading: "Handmade by one human.",
    madeBySub: "Hand-coded with modern tech.",
    visitorBadge: "VISITOR #12,421 // SYSTEM ALL OK",
    copyright: "Nitish S",
    bigWord: "NITISH",
  },
};
