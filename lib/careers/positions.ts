// Internship roles shown on the Careers page (/careers) and their own pages
// (/careers/<slug>). To change a role's text, edit it here. To close a role,
// move its deadline into the past: the page then shows "Applications closed"
// and the server stops accepting applications for it.
//
// Keep the slugs stable once people have applied: the database stores them,
// and the admin dashboard uses them to filter applications.

export const POSITION_SLUGS = [
  "sales-intern",
  "web-developer-intern",
  "app-developer-intern",
] as const;

export type PositionSlug = (typeof POSITION_SLUGS)[number];

export type Position = {
  slug: PositionSlug;
  title: string;
  /** e.g. "Remote", "New Delhi / Remote" */
  location: string;
  /** e.g. "3 months" */
  duration: string;
  /** e.g. "Internship" */
  type: string;
  /** One or two sentences shown on the card */
  summary: string;
  /** A longer paragraph shown on the role's own page */
  description: string;
  skills: string[];
  responsibilities: string[];
  eligibility: string[];
  /** Last day to apply, as YYYY-MM-DD. Applications close at the end of this day, India time. */
  deadline: string;
  /** Optional link to the same role's LinkedIn post */
  linkedinUrl?: string;
};

export const positions: Position[] = [
  {
    slug: "sales-intern",
    title: "Sales Intern",
    location: "New Delhi / Remote",
    duration: "3 months",
    type: "Internship",
    summary:
      "Help businesses discover TechsBridge. Find leads, start conversations and learn how a tech studio wins clients.",
    description:
      "You'll work directly with the founder on how TechsBridge finds and wins clients: researching businesses that need a better website or app, reaching out, following up, and keeping our pipeline organised. It's a hands-on role for someone who enjoys talking to people and wants to learn sales in a real company.",
    skills: ["Communication", "Lead research", "Email & LinkedIn outreach", "Google Sheets / Excel", "CRM basics"],
    responsibilities: [
      "Research businesses, colleges and startups that could use our services",
      "Reach out by email, LinkedIn and phone, and follow up with interested leads",
      "Keep the lead list and CRM up to date",
      "Help prepare simple proposals and pitch material",
      "Share weekly updates on what's working",
    ],
    eligibility: [
      "Students in any year of a bachelor's or master's programme, or recent graduates",
      "Good spoken and written English and Hindi",
      "Comfortable talking to new people",
      "Able to give at least 15 hours a week",
    ],
    deadline: "2027-01-31",
  },
  {
    slug: "web-developer-intern",
    title: "Web Developer Intern",
    location: "New Delhi / Remote",
    duration: "3 months",
    type: "Internship",
    summary:
      "Build fast, modern websites and web apps for real clients with Next.js, React and Tailwind CSS.",
    description:
      "You'll join our development team on live client projects: landing pages, business websites, dashboards and web apps. You'll write production code in Next.js and TypeScript, get your work reviewed, and ship features that real people use.",
    skills: ["HTML & CSS", "JavaScript / TypeScript", "React", "Next.js", "Tailwind CSS", "Git & GitHub"],
    responsibilities: [
      "Build responsive pages and components from designs",
      "Connect pages to APIs and databases",
      "Fix bugs and improve page speed and SEO",
      "Write clean code and open pull requests for review",
      "Test your work on mobile and desktop before it ships",
    ],
    eligibility: [
      "Students in any year of B.Tech, BCA, MCA, B.Sc (CS/IT) or similar, or recent graduates",
      "At least one project you've built with HTML, CSS and JavaScript",
      "Familiar with React (Next.js is a plus)",
      "Able to give at least 20 hours a week",
    ],
    deadline: "2027-01-31",
  },
  {
    slug: "app-developer-intern",
    title: "App Developer Intern",
    location: "New Delhi / Remote",
    duration: "3 months",
    type: "Internship",
    summary:
      "Build mobile apps for Android and iOS with React Native or Flutter, from screens to API integration.",
    description:
      "You'll help build mobile apps for our clients and our own products. You'll turn designs into working screens, connect them to APIs, handle device features like notifications, and learn how apps get tested and published to the stores.",
    skills: ["React Native or Flutter", "JavaScript / TypeScript or Dart", "REST APIs", "Firebase or Supabase", "Git & GitHub"],
    responsibilities: [
      "Build app screens and navigation from designs",
      "Integrate APIs, authentication and push notifications",
      "Test on Android and iOS devices and fix issues",
      "Help prepare builds for the Play Store and App Store",
      "Write clean code and open pull requests for review",
    ],
    eligibility: [
      "Students in any year of B.Tech, BCA, MCA, B.Sc (CS/IT) or similar, or recent graduates",
      "At least one app or project built with React Native, Flutter or native Android/iOS",
      "Basic understanding of APIs and JSON",
      "Able to give at least 20 hours a week",
    ],
    deadline: "2027-01-31",
  },
];

export function getPosition(slug: string): Position | undefined {
  return positions.find((p) => p.slug === slug);
}

export function isPositionSlug(value: unknown): value is PositionSlug {
  return typeof value === "string" && (POSITION_SLUGS as readonly string[]).includes(value);
}

/** Applications close at 23:59:59 India time (UTC+05:30) on the deadline day. */
export function deadlineEndsAt(position: Position): Date {
  return new Date(`${position.deadline}T23:59:59.999+05:30`);
}

export function isPositionOpen(position: Position, now: Date = new Date()): boolean {
  return now.getTime() <= deadlineEndsAt(position).getTime();
}

export function formatDeadline(position: Position): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(deadlineEndsAt(position));
}
