import { describe, expect, it } from "vitest";
import {
  MAX_RESUME_BYTES,
  hasPdfSignature,
  normaliseUrl,
  parseSkills,
  validateApplication,
  validateResumeMeta,
} from "@/lib/careers/validation";

const valid = {
  fullName: "  Riya   Sharma ",
  email: "Riya.Sharma@Example.com",
  phone: "+91 98765 43210",
  college: "Delhi University",
  degree: "B.Tech Computer Science",
  currentYear: "3rd year",
  position: "web-developer-intern",
  skills: "React, Next.js, react, Tailwind CSS,  ",
  linkedinUrl: "linkedin.com/in/riya",
  githubUrl: "https://github.com/riya",
  portfolioUrl: "",
  motivation: "I want to build real products for real clients and learn how a studio ships work every week.",
  consent: "on",
};

describe("validateApplication", () => {
  it("accepts a complete application and normalises it", () => {
    const { data, errors } = validateApplication(valid);
    expect(errors).toEqual({});
    expect(data).toMatchObject({
      fullName: "Riya Sharma",
      email: "riya.sharma@example.com",
      position: "web-developer-intern",
      skills: ["React", "Next.js", "Tailwind CSS"],
      linkedinUrl: "https://linkedin.com/in/riya",
      githubUrl: "https://github.com/riya",
      portfolioUrl: null,
    });
  });

  it("reports every missing required field", () => {
    const { data, errors } = validateApplication({});
    expect(data).toBeUndefined();
    expect(Object.keys(errors).sort()).toEqual(
      ["college", "consent", "currentYear", "degree", "email", "fullName", "motivation", "phone", "position", "skills"].sort()
    );
  });

  it("rejects bad email, phone, position and year", () => {
    const { errors } = validateApplication({
      ...valid,
      email: "not-an-email",
      phone: "12",
      position: "ceo",
      currentYear: "10th year",
    });
    expect(errors.email).toBeDefined();
    expect(errors.phone).toBeDefined();
    expect(errors.position).toBeDefined();
    expect(errors.currentYear).toBeDefined();
  });

  it("requires LinkedIn and GitHub links to be on those sites", () => {
    const { errors } = validateApplication({
      ...valid,
      linkedinUrl: "https://evil.example.com/in/riya",
      githubUrl: "https://gitlab.com/riya",
    });
    expect(errors.linkedinUrl).toBeDefined();
    expect(errors.githubUrl).toBeDefined();
  });

  it("requires a motivation of at least 50 characters", () => {
    expect(validateApplication({ ...valid, motivation: "Too short." }).errors.motivation).toBeDefined();
  });

  it("strips angle brackets from text fields", () => {
    const { data } = validateApplication({ ...valid, fullName: "<script>Riya</script>" });
    expect(data?.fullName).toBe("scriptRiya/script");
  });

  it("requires consent", () => {
    expect(validateApplication({ ...valid, consent: undefined }).errors.consent).toBeDefined();
  });
});

describe("normaliseUrl", () => {
  it("adds https and refuses other schemes", () => {
    expect(normaliseUrl("example.com/me")).toBe("https://example.com/me");
    expect(normaliseUrl("http://example.com")).toBe("https://example.com/");
    expect(normaliseUrl("javascript:alert(1)")).toBe("invalid");
    expect(normaliseUrl("ftp://example.com")).toBe("invalid");
    expect(normaliseUrl("https://user:pass@example.com")).toBe("invalid");
    expect(normaliseUrl("localhost")).toBe("invalid");
    expect(normaliseUrl("   ")).toBeNull();
  });

  it("checks allowed hosts including subdomains", () => {
    expect(normaliseUrl("https://in.linkedin.com/in/x", ["linkedin.com"])).toBe("https://in.linkedin.com/in/x");
    expect(normaliseUrl("https://linkedin.com.evil.io/x", ["linkedin.com"])).toBe("invalid");
  });
});

describe("parseSkills", () => {
  it("splits, trims and removes duplicates", () => {
    expect(parseSkills("SQL,\nPython , sql,,")).toEqual(["SQL", "Python"]);
  });
});

describe("resume checks", () => {
  it("accepts a small PDF", () => {
    expect(validateResumeMeta({ name: "cv.PDF", size: 1000, type: "application/pdf" })).toBeNull();
  });
  it("rejects missing, non-PDF and oversized files", () => {
    expect(validateResumeMeta(null)).toMatch(/attach/);
    expect(validateResumeMeta({ name: "cv.docx", size: 1000, type: "application/msword" })).toMatch(/PDF/);
    expect(validateResumeMeta({ name: "cv.pdf", size: 1000, type: "image/png" })).toMatch(/PDF/);
    expect(validateResumeMeta({ name: "cv.pdf", size: MAX_RESUME_BYTES + 1, type: "application/pdf" })).toMatch(/smaller/);
  });
  it("checks the PDF signature bytes", () => {
    expect(hasPdfSignature(new TextEncoder().encode("%PDF-1.7\n..."))).toBe(true);
    expect(hasPdfSignature(new TextEncoder().encode("PK\u0003\u0004"))).toBe(false);
    expect(hasPdfSignature(new Uint8Array())).toBe(false);
  });
});
