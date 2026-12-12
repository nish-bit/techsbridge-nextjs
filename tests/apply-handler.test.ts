import { beforeEach, describe, expect, it, vi } from "vitest";
import { handleApply, type ApplyDeps, type ApplicationRow } from "@/lib/careers/apply-handler";
import { buildConfirmationEmail, escapeHtml } from "@/lib/careers/email";
import { MAX_RESUME_BYTES } from "@/lib/careers/validation";

const PDF = new TextEncoder().encode("%PDF-1.7\n% test resume\n");

function fields(overrides: Record<string, string> = {}) {
  return {
    fullName: "Riya Sharma",
    email: "riya@example.com",
    phone: "+91 98765 43210",
    college: "Delhi University",
    degree: "BCA",
    currentYear: "2nd year",
    position: "app-developer-intern",
    skills: "Flutter, Dart, Firebase",
    linkedinUrl: "",
    githubUrl: "github.com/riya",
    portfolioUrl: "",
    motivation: "I have built two Flutter apps and want to learn how to ship apps for real clients at a studio.",
    consent: "on",
    ...overrides,
  };
}

function makeRequest(
  values: Record<string, string> = fields(),
  resume: Uint8Array | null = PDF,
  { name = "resume.pdf", type = "application/pdf", headers = {} as Record<string, string> } = {}
) {
  const form = new FormData();
  for (const [k, v] of Object.entries(values)) form.set(k, v);
  if (resume) form.set("resume", new File([resume as Uint8Array<ArrayBuffer>], name, { type }));
  return new Request("https://techsbridge.in/api/careers/apply", {
    method: "POST",
    body: form,
    headers: { host: "techsbridge.in", origin: "https://techsbridge.in", "x-forwarded-for": "203.0.113.9", ...headers },
  });
}

function makeDeps(now = new Date("2026-12-20T10:00:00Z")) {
  const rows: ApplicationRow[] = [];
  const files = new Map<string, Uint8Array>();
  const scheduled: Array<() => Promise<unknown>> = [];
  const attempts = new Map<string, number>();
  let n = 0;
  const deps: ApplyDeps & { rows: typeof rows; files: typeof files; scheduled: typeof scheduled } = {
    rows,
    files,
    scheduled,
    allowAttempt: async (ipHash) => {
      const c = (attempts.get(ipHash) ?? 0) + 1;
      attempts.set(ipHash, c);
      return c <= 5;
    },
    hasExistingApplication: async (email, position) => rows.some((r) => r.email === email && r.position === position),
    uploadResume: async (path, bytes) => {
      files.set(path, bytes);
    },
    removeResume: async (path) => {
      files.delete(path);
    },
    insertApplication: async (row) => {
      if (rows.some((r) => r.email === row.email && r.position === row.position)) return { ok: false, duplicate: true };
      rows.push(row);
      return { ok: true };
    },
    schedule: (task) => {
      scheduled.push(task);
    },
    sendConfirmation: vi.fn(async () => true),
    hashIp: async (ip) => `hash:${ip}`,
    newId: () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`,
    now: () => now,
  };
  return deps;
}

async function body(res: Response) {
  return (await res.json()) as { ok: boolean; error?: string; fieldErrors?: Record<string, string> };
}

describe("handleApply", () => {
  let deps: ReturnType<typeof makeDeps>;
  beforeEach(() => {
    deps = makeDeps();
  });

  it("saves a valid application, stores the resume and schedules the email", async () => {
    const res = await handleApply(makeRequest(), deps);
    expect(res.status).toBe(201);
    expect(await body(res)).toEqual({ ok: true });
    expect(deps.rows).toHaveLength(1);
    const row = deps.rows[0];
    expect(row.email).toBe("riya@example.com");
    expect(row.resumePath).toBe(`app-developer-intern/${row.id}.pdf`);
    expect(row.ipHash).toBe("hash:203.0.113.9");
    expect(deps.files.has(row.resumePath)).toBe(true);
    expect(deps.scheduled).toHaveLength(1);
    await deps.scheduled[0]();
    expect(deps.sendConfirmation).toHaveBeenCalledWith({
      to: "riya@example.com",
      fullName: "Riya Sharma",
      positionTitle: "App Developer Intern",
    });
  });

  it("refuses a second application for the same role and email", async () => {
    await handleApply(makeRequest(), deps);
    const res = await handleApply(makeRequest(fields({ email: "RIYA@example.com" })), deps);
    expect(res.status).toBe(409);
    expect((await body(res)).error).toMatch(/already applied/);
    expect(deps.rows).toHaveLength(1);
    expect(deps.files.size).toBe(1);
  });

  it("allows the same person to apply for a different role", async () => {
    await handleApply(makeRequest(), deps);
    const res = await handleApply(makeRequest(fields({ position: "web-developer-intern" })), deps);
    expect(res.status).toBe(201);
    expect(deps.rows).toHaveLength(2);
  });

  it("removes the uploaded resume when the database reports a duplicate", async () => {
    deps.hasExistingApplication = async () => false;
    deps.insertApplication = async () => ({ ok: false, duplicate: true });
    const res = await handleApply(makeRequest(), deps);
    expect(res.status).toBe(409);
    expect(deps.files.size).toBe(0);
  });

  it("returns field errors for invalid input and stores nothing", async () => {
    const res = await handleApply(makeRequest(fields({ email: "nope", motivation: "short" })), deps);
    expect(res.status).toBe(400);
    const b = await body(res);
    expect(b.fieldErrors?.email).toBeDefined();
    expect(b.fieldErrors?.motivation).toBeDefined();
    expect(deps.rows).toHaveLength(0);
  });

  it("requires a resume", async () => {
    const res = await handleApply(makeRequest(fields(), null), deps);
    expect(res.status).toBe(400);
    expect((await body(res)).fieldErrors?.resume).toBeDefined();
  });

  it("rejects a file that is named .pdf but isn't a PDF", async () => {
    const fake = new TextEncoder().encode("MZ\u0090 this is an exe");
    const res = await handleApply(makeRequest(fields(), fake), deps);
    expect(res.status).toBe(400);
    expect((await body(res)).fieldErrors?.resume).toMatch(/PDF/);
    expect(deps.files.size).toBe(0);
  });

  it("rejects a resume over the size limit", async () => {
    const big = new Uint8Array(MAX_RESUME_BYTES + 10);
    big.set(PDF);
    const res = await handleApply(makeRequest(fields(), big), deps);
    expect([400, 413]).toContain(res.status);
    expect(deps.rows).toHaveLength(0);
  });

  it("silently ignores bots that fill the hidden field", async () => {
    const res = await handleApply(makeRequest(fields({ hp_extra: "http://spam.example" })), deps);
    expect(res.status).toBe(200);
    expect(deps.rows).toHaveLength(0);
  });

  it("limits repeated applications from one network", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await handleApply(makeRequest(fields({ email: `person${i}@example.com` })), deps);
      statuses.push(res.status);
    }
    expect(statuses.slice(0, 5)).toEqual([201, 201, 201, 201, 201]);
    expect(statuses[5]).toBe(429);
  });

  it("refuses posts from other websites", async () => {
    const res = await handleApply(makeRequest(fields(), PDF, { headers: { origin: "https://evil.example" } }), deps);
    expect(res.status).toBe(403);
  });

  it("refuses applications after the role's deadline", async () => {
    const late = makeDeps(new Date("2027-02-01T00:00:00Z"));
    const res = await handleApply(makeRequest(), late);
    expect(res.status).toBe(410);
    expect(late.rows).toHaveLength(0);
  });

  it("explains when the service isn't configured", async () => {
    const res = await handleApply(makeRequest(), null);
    expect(res.status).toBe(503);
  });

  it("refuses requests that aren't form uploads", async () => {
    const req = new Request("https://techsbridge.in/api/careers/apply", {
      method: "POST",
      body: JSON.stringify(fields()),
      headers: { "content-type": "application/json", host: "techsbridge.in" },
    });
    expect((await handleApply(req, deps)).status).toBe(415);
  });

  it("hides internal errors from the applicant", async () => {
    deps.uploadResume = async () => {
      throw new Error("storage down: secret detail");
    };
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await handleApply(makeRequest(), deps);
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect((await body(res)).error).not.toMatch(/secret/);
  });
});

describe("confirmation email", () => {
  it("escapes the applicant's name in HTML", () => {
    const { html, text, subject } = buildConfirmationEmail({
      to: "a@example.com",
      fullName: "<b>Riya</b> Sharma",
      positionTitle: "Sales Intern",
    });
    expect(html).toContain("&lt;b&gt;Riya&lt;/b&gt;");
    expect(html).not.toContain("<b>Riya");
    expect(text).toContain("Sales Intern");
    expect(subject).toBe("We received your application for Sales Intern");
  });

  it("escapes quotes and ampersands", () => {
    expect(escapeHtml(`a&b"c'd`)).toBe("a&amp;b&quot;c&#39;d");
  });
});
