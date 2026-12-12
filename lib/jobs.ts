// Open roles shown on the Careers page (/careers).
//
// To add a job: post it on LinkedIn first, copy the post's link, then add one
// entry to the `jobs` list below. To close a job, delete its entry.
// When the list is empty, the page shows a friendly "no open roles" message.
//
// Example entry (copy it inside the brackets and change the details):
//   {
//     title: "Frontend Developer (Next.js)",
//     location: "New Delhi / Remote",
//     type: "Full-time",
//     description: "Build fast, modern websites for our clients with Next.js and Tailwind.",
//     linkedinUrl: "https://www.linkedin.com/jobs/view/1234567890/",
//   },

export type Job = {
  /** Role name, e.g. "Frontend Developer" */
  title: string;
  /** Where the person works, e.g. "New Delhi", "Remote", "New Delhi / Remote" */
  location: string;
  /** e.g. "Full-time", "Part-time", "Internship", "Contract" */
  type: string;
  /** One or two sentences about the role */
  description: string;
  /** Link to the job's LinkedIn post; the Apply button opens it */
  linkedinUrl: string;
};

export const jobs: Job[] = [];
