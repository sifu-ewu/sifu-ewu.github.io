import { TONES } from "./tones.mjs";
import { COCOON } from "./lessons/cocoon.mjs";
import { IELTSBD } from "./lessons/ieltsbd.mjs";
import { PROJECT_LESSONS } from "./lessons/projects.mjs";
import { PAPER } from "./paper.mjs";
export { TONES, PAPER };

// Single source of truth for the site: every fact, number and caption comes from Sifat's CV.
// Pages, structured data, the sitemap and the share images are all generated from this file.

export const SITE = {
  url: "https://sifu.com.bd",
  name: "Sifat Ullah Sharkar",
  // Google Search Console tokens: must stay on the home page. The first verified sifu-ewu.github.io, the second sifu.com.bd.
  verification: ["BWTCiTJXKr5HWGZr7cr-CnDrZIptjftoW8ldb4W5130", "Q0swl8SjQqCYdNRBcPycXZhkg-wrtXfmkcxG7SeADwg"],
};

export const LINKS = {
  github: "https://github.com/sifu-ewu",
  linkedin: "https://www.linkedin.com/in/sifu-ewu",
  scholar: "https://scholar.google.com/citations?user=4t32OBEAAAAJ",
  researchgate: "https://www.researchgate.net/profile/Sifat-Ullah-Sharkar",
  kaggle: "https://www.kaggle.com/sifatullahsharkar",
  email: "ullahsifu@gmail.com",
  cocoon: "https://cocoon.agency",
  ieltsbd: "https://ieltsbd.co",
};

// Every public profile, in one list. Structured data (sameAs) and the rel="me" links read all of them,
// so Google ties each one to this site. `main` ones are also shown as buttons in the footer and contact card.
export const PROFILES = [
  { label: "LinkedIn", url: LINKS.linkedin, icon: "linkedin", main: true },
  { label: "GitHub", url: LINKS.github, icon: "github", main: true },
  { label: "Google Scholar", url: LINKS.scholar, icon: "scholar", main: true },
  { label: "ResearchGate", url: LINKS.researchgate },
  { label: "Kaggle", url: LINKS.kaggle },
];
export const MAIN_PROFILES = PROFILES.filter((p) => p.main);

export const PERSON = {
  name: "Sifat Ullah Sharkar",
  // What friends and colleagues call me; shown next to the full name so a search for it finds this site.
  nickname: "Sifu",
  // Other names people search for: the short form, the nickname and the handle used on every profile.
  get alternateNames() { return ["Sifat Ullah", this.nickname, "sifu-ewu"]; },
  jobTitle: "Backend & AI Engineer",
  employer: "Created by Cocoon",
  // No tool names: the stack changes from project to project; what I build doesn't.
  lead: "I build scalable backend APIs and the AI features that run on them, in whatever stack the problem needs.",
  // The line under the name on the share image: what I build, not which tools (those change; the image shouldn't).
  shareStack: "Scalable APIs · AI-powered products",
  description: "Backend & AI engineer building scalable APIs and LLM features: tool calling, AI agents and retrieval-augmented generation (RAG).",
  avatar: "https://avatars.githubusercontent.com/u/59747535?v=4",
  knowsAbout: ["Node.js", "Express.js", "TypeScript", "JavaScript", "MongoDB", "PostgreSQL", "GraphQL", "REST APIs", "WebSocket", "React", "Next.js", "LLM integration", "AI agents", "Tool calling", "Model Context Protocol", "Retrieval-augmented generation", "Docker", "GitHub Actions", "AWS", "Azure", "Python", "YOLO", "Solidity"],
};


export const JOBS = [
  {
    role: "Software Engineer (Backend)", org: "Created by Cocoon", url: LINKS.cocoon, when: "Mar 2025 – present", products: [["cocoon.agency", LINKS.cocoon]], years: "2025–now", as: "Backend engineer", stat: "API responses 25% faster", where: "London, UK (remote)",
    lesson: "work/cocoon/catalogue-platform/",
    points: [
      "Developed the Node.js and Express backend for a product catalogue platform with a Next.js and Sanity CMS front end, covering product search, customer accounts and quote requests.",
      "Delivered React and Next.js front ends for client e-commerce sites, including a Shopify storefront.",
      "Integrated LLM APIs into client products, implementing tool calling and retrieval-augmented generation (RAG).",
      "Designed MongoDB schemas and indexing strategies, improving query performance by 30%.",
      "Modelled content with Sanity CMS and GraphQL across 3+ projects, cutting API response times by 25%.",
      "Containerised services with Docker and set up GitHub Actions deployments to Railway and Vercel.",
    ],
  },
  {
    role: "Software Engineer", org: "IELTS Bangladesh", url: LINKS.ieltsbd, when: "Jan 2024 – Feb 2025", years: "2024–25", as: "Software engineer", stat: "99.9% uptime · 1,000+ users", where: "Dhaka, Bangladesh",
    lesson: "work/ielts-bangladesh/elearning-platform/",
    products: [["ieltsbd.co", "https://ieltsbd.co"], ["cd.ieltsbd.co", "https://cd.ieltsbd.co"]],
    points: [
      "Built an LLM-based essay evaluation service for the computer-delivered mock test platform, returning band scores and written feedback for instructor review.",
      "Co-developed the e-learning platform's subscription billing (bKash, Nagad, bank transfer), progress tracking across 226+ video lessons and single-device session control.",
      "Maintained 99.9% uptime for 1,000+ users, resolving 95% of critical incidents within one hour.",
      "Refactored 15,000+ lines of legacy PHP across 3 platforms while keeping them in production.",
    ],
  },
  {
    role: "Graduate Teaching Assistant", org: "East West University", when: "Jan 2024 – Dec 2024", years: "2024", as: "Teaching assistant", stat: "60+ students a semester", where: "Dhaka, Bangladesh",
    points: [
      "Conducted Operating Systems labs on process management, memory allocation and file systems for 60+ students per semester.",
      "Designed lab tutorials and exercises that raised engagement by 35% and reduced dropout by 15%.",
    ],
  },
  {
    role: "Support Engineer (part-time)", org: "Speedster VPN", when: "Apr 2020 – Feb 2021", years: "2020–21", as: "Support engineer", stat: "500+ customers", where: "Dhaka, Bangladesh",
    points: ["Resolved VPN and network connectivity issues for 500+ customers; wrote knowledge-base articles that reduced support tickets by 35%."],
  },
];

// Projects without a lesson of their own (the others are in the tour). `mini` picks the little animated scene
// drawn in scenes/mini.mjs.
export const MORE_PROJECTS = [
  { name: "BONDHU healthcare", url: "https://github.com/sifu-ewu/Project-Bondhu-Final", tech: "Python · Django · PostgreSQL", mini: "calendar",
    text: "Appointment scheduling, patient records and prescription tracking, with role-based access for doctors and patients." },
  { name: "Kidney stone detection", url: "https://colab.research.google.com/drive/1T891Hxk1LxGKYAGAOoJ5KRLNmCLwmR98?usp=sharing", tech: "Python · YOLO", mini: "detect",
    text: "YOLO object detection on medical images. Systematic hyperparameter tuning raised detection precision by 15%." },
  { name: "IELTS Reading mock test", url: "https://github.com/sifu-ewu/ielts-reading-mock-test", tech: "React · TypeScript · Vite · Vitest", mini: "answers",
    text: "A full 60-minute IELTS Academic Reading test: 40 questions, 9 question types and automatic band scoring." },
  { name: "LazyCLI", kind: "open source", url: "https://github.com/iammhador/lazycli", tech: "Bash · Git", mini: "terminal",
    text: "Contributed Git automation, project scaffolding and environment setup to this open-source CLI." },
];

export const SKILLS = [
  ["Backend", "Node.js, Express.js, TypeScript, REST APIs, GraphQL, WebSocket"],
  ["AI and LLMs", "LLM APIs, AI agents, tool calling, MCP, RAG, prompt engineering, YOLO"],
  ["Databases", "MongoDB, PostgreSQL, MySQL"],
  ["DevOps and cloud", "Docker, GitHub Actions (CI/CD), AWS, Azure, Vercel, Railway, Linux"],
  ["Frontend", "React, Next.js"],
  ["Languages", "JavaScript, TypeScript, Python, C++, SQL, PHP"],
];

// Degree, research and awards as one timeline.
export const MILESTONES = [
  { when: "2020", title: "Started a B.Sc. in Computer Science", text: "East West University, Dhaka" },
  { when: "2021–23", title: "ICPC regional preliminaries", text: "Competitive programming, three seasons" },
  { when: "2023", title: "Graduated · CGPA 3.60/4.00", text: "Thesis: a blockchain-based land management system" },
  { when: "2024", title: "1st Runner-Up, CSE Fest", text: "Project competition at East West University, 50+ teams" },
  { when: PAPER.year, title: `Paper in ${PAPER.journal}`, text: PAPER.title, href: PAPER.url },
];

// Volunteering. Club facts are from thepenguins.club; the role lines are what Sifat does there.
// Each spot is a clickable object in the pixel meetup room (x, y, w, h in % of the scene).
export const VOLUNTEER = {
  org: "The Penguins Club",
  url: "https://thepenguins.club",
  github: "https://github.com/the-penguins-club",
  lead: "A volunteer-run Linux and FOSS charity in Dhaka, since 2017. I help build its website, run its meetups and keep its infrastructure up.",
  spots: [
    { id: "you", x: 19, y: 44, w: 12, h: 34, title: "Web development", tag: "my role",
      text: "I'm on the club's web-devs team, working on thepenguins.club and the club's other web projects.", link: ["thepenguins.club", "https://thepenguins.club"] },
    { id: "screen", x: 30, y: 6, w: 40, h: 40, title: "Meetups and workshops", tag: "my role",
      text: "Monthly meetups since 2017, 34+ so far: install-fests on campus, security and privacy in plain language, and workshops like Live Systems, eBPF and SRE CLI. I help organise them." },
    { id: "rack", x: 2, y: 31, w: 11, h: 47, title: "Local Linux mirror and infra", tag: "my role",
      text: "The club runs mirror.thepenguins.club, caching Debian, Arch Linux and Ubuntu packages for fast downloads across Bangladesh. I help with the infrastructure: the mirror, servers and bots." },
    { id: "booklets", x: 80, y: 56, w: 18, h: 22, title: "Free booklets and stickers", tag: "the club",
      text: "Command-line cheat sheets, Linux install guides and Tux stickers, printed and handed out free at meetups and universities." },
    { id: "crowd", x: 33, y: 54, w: 44, h: 30, title: "Free for every student", tag: "the club",
      text: "No sponsors, no registration fees, every organiser a volunteer. 30+ open repositories on GitHub, from the bd-startups index to a hartal tracker.", link: ["github.com/the-penguins-club", "https://github.com/the-penguins-club"] },
  ],
};

// The hero's pixel scenes: id (drawn in assets/hero.js) and button label.
export const HERO_SCENES = [["dhaka", "Dhaka"], ["desk", "Desk"], ["servers", "Server hall"]];

// Preset questions for the hero's POST /v1/ask tab. Every answer comes from the CV; no model is called.
export const ASK = [
  { q: "What do you build?", a: "Backend APIs and the LLM features on top of them: Node.js, Express and Python services on PostgreSQL, MySQL and MongoDB, shipped in Docker through GitHub Actions." },
  { q: "What AI work have you shipped?", a: "LLM integrations with tool calling and retrieval-augmented generation (RAG) in client products at Cocoon, a Bengali–English RAG system over PDFs, and YOLO object detection on medical images." },
  { q: "Biggest wins?", a: "API responses 25% faster with Sanity CMS and GraphQL, MongoDB queries 30% faster from schema and index design, and 99.9% uptime for 1,000+ users at IELTS Bangladesh." },
  { q: "How do I reach you?", a: `Email ${LINKS.email}, or find me as sifu-ewu on LinkedIn and GitHub.` },
];

// The tour. Each chapter lists its lessons in order; "links" are extra entries that point elsewhere.
export const CHAPTERS = [
  { id: "overview", title: "Overview", links: [{ title: "Everything I've built", href: "/#built" }] },
  { id: "cocoon", title: "Created by Cocoon", job: 0, diagram: "work-cocoon.svg", lessons: COCOON, },
  { id: "ieltsbd", title: "IELTS Bangladesh", job: 1, diagram: "work-ieltsbd.svg", lessons: IELTSBD, },
  { id: "projects", title: "Projects", line: "My own projects, from a published thesis to a market tracker. Each one is public on GitHub.", lessons: PROJECT_LESSONS },
];
export const LESSONS = CHAPTERS.flatMap((c) => (c.lessons || []).map((l) => ({ ...l, chapter: c.id })));
