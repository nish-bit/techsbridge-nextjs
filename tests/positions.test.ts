import { describe, expect, it } from "vitest";
import { POSITION_SLUGS, deadlineEndsAt, isPositionOpen, positions } from "@/lib/careers/positions";
import { readFileSync } from "node:fs";

describe("positions", () => {
  it("has the three internships with unique slugs", () => {
    expect(positions.map((p) => p.slug).sort()).toEqual([...POSITION_SLUGS].sort());
  });

  it("gives every role the details the careers page shows", () => {
    for (const p of positions) {
      expect(p.title).toBeTruthy();
      expect(p.summary.length).toBeGreaterThan(20);
      expect(p.skills.length).toBeGreaterThan(0);
      expect(p.responsibilities.length).toBeGreaterThan(0);
      expect(p.eligibility.length).toBeGreaterThan(0);
      expect(p.deadline).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(deadlineEndsAt(p).getTime())).toBe(false);
    }
  });

  it("closes a role at the end of its deadline day, India time", () => {
    const p = { ...positions[0], deadline: "2027-01-31" };
    expect(isPositionOpen(p, new Date("2027-01-31T18:29:59Z"))).toBe(true);
    expect(isPositionOpen(p, new Date("2027-01-31T18:30:01Z"))).toBe(false);
  });

  it("matches the slugs allowed by the database", () => {
    const sql = readFileSync("supabase/migrations/20261212000000_internship_applications.sql", "utf8");
    for (const slug of POSITION_SLUGS) expect(sql).toContain(`'${slug}'`);
  });
});
