import nodemailer from "nodemailer";

/** An error whose message is safe to show to the visitor. */
export class FormError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

export function errorResponse(err: unknown): Response {
  const known = err instanceof FormError;
  if (!known) console.error("Form submission error:", err);
  const message = known ? err.message : "Failed to send. Please try again.";
  // The forms read either `error` or `message`.
  return Response.json(
    { success: false, error: message, message },
    { status: known ? err.status : 500 }
  );
}

// ----- Rate limiting -----
// In memory, so limits are per server process and reset on restart.

const hits = new Map<string, { count: number; resetAt: number }>();

function consume(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (hits.size > 10_000) {
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (++entry.count > limit) {
    throw new FormError(429, "Too many requests. Please try again later.");
  }
}

const LOCAL_IP =
  /^(::1$|(::ffff:)?(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|f[cd][0-9a-f]{2}:)/i;

export function clientIp(req: Request): string | null {
  // The proxy appends the address it saw, so only the last entry is trustworthy.
  const candidates = [
    req.headers.get("x-real-ip"),
    req.headers.get("x-forwarded-for")?.split(",").pop(),
  ];
  for (const value of candidates) {
    const ip = value?.trim();
    if (ip && !LOCAL_IP.test(ip)) return ip;
  }
  return null;
}

export function limitRequests(req: Request) {
  const ip = clientIp(req);
  // If the proxy hides visitor IPs, everyone shares one, larger allowance.
  if (ip) consume(`ip:${ip}`, 10, 10 * 60_000);
  else consume("ip:unknown", 100, 10 * 60_000);
}

// ----- Reading the request -----

/** Buffer the body, stopping as soon as it exceeds maxBytes. */
async function readBody(req: Request, maxBytes: number): Promise<Response> {
  const tooLarge = () => new FormError(413, "The submission is too large.");
  if (Number(req.headers.get("content-length")) > maxBytes) throw tooLarge();
  if (!req.body) throw new FormError(400, "Invalid submission.");

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(value);
  }
  return new Response(Buffer.concat(chunks), {
    headers: { "content-type": req.headers.get("content-type") ?? "" },
  });
}

export async function readFormData(req: Request): Promise<FormData> {
  const body = await readBody(req, MAX_FILE_BYTES + 256 * 1024);
  try {
    return await body.formData();
  } catch {
    throw new FormError(400, "Invalid submission.");
  }
}

export async function readJsonObject(
  req: Request
): Promise<Record<string, unknown>> {
  const body = await readBody(req, 100 * 1024);
  const json = await body.json().catch(() => null);
  if (!json || typeof json !== "object" || Array.isArray(json)) {
    throw new FormError(400, "Invalid submission.");
  }
  return json;
}

// ----- Field validation -----

/** Single-line text: control characters and line breaks become spaces. */
export function line(value: unknown, label: string, max = 200): string {
  return text(value, label, max).replace(/\s+/g, " ");
}

/** Multi-line text. */
export function text(value: unknown, label: string, max = 5000): string {
  if (value === null || value === undefined) return "";
  if (typeof value !== "string") throw new FormError(400, `${label} is invalid.`);
  const clean = value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ")
    .trim();
  if (clean.length > max) {
    throw new FormError(400, `${label} is too long (max ${max} characters).`);
  }
  return clean;
}

export function required(value: string, label: string): string {
  if (!value) throw new FormError(400, `${label} is required.`);
  return value;
}

export function emailAddress(value: unknown): string {
  const email = required(line(value, "Email", 254), "Email");
  if (!/^[^\s@<>()",;:\\[\]]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(email)) {
    throw new FormError(400, "Please enter a valid email address.");
  }
  return email;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ----- Attachments -----

const MAX_FILE_BYTES = 5 * 1024 * 1024;

const FILE_TYPES: Record<string, { mime: string; matches: (b: Buffer) => boolean }> = {
  pdf: {
    mime: "application/pdf",
    matches: (b) => b.subarray(0, 1024).includes("%PDF-"),
  },
  doc: {
    mime: "application/msword",
    matches: (b) => b.subarray(0, 4).toString("hex") === "d0cf11e0",
  },
  docx: {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    matches: (b) =>
      b.subarray(0, 4).toString("hex") === "504b0304" && b.includes("word/"),
  },
};

export async function readAttachment(value: FormDataEntryValue | null) {
  // Browsers send an empty file when none was chosen.
  if (!value || typeof value === "string" || value.size === 0) return null;
  if (value.size > MAX_FILE_BYTES) {
    throw new FormError(413, "File too large. Max 5MB allowed.");
  }
  const ext = value.name.split(".").pop()?.toLowerCase() ?? "";
  const type = Object.hasOwn(FILE_TYPES, ext) ? FILE_TYPES[ext] : null;
  const content = Buffer.from(await value.arrayBuffer());
  if (!type || !type.matches(content)) {
    throw new FormError(400, "Please attach a valid PDF, DOC or DOCX file.");
  }
  const base = value.name
    .slice(0, -(ext.length + 1))
    .replace(/[^\p{L}\p{M}\p{N} _-]+/gu, "_")
    .slice(0, 100);
  return {
    filename: `${base || "attachment"}.${ext}`,
    content,
    contentType: type.mime,
  };
}

// ----- reCAPTCHA -----

const RECAPTCHA_HOSTS = (
  process.env.RECAPTCHA_ALLOWED_HOSTS ?? "www.griffitystudios.com,griffitystudios.com"
)
  .split(",")
  .map((host) => host.trim());

export async function verifyRecaptcha(token: unknown) {
  if (typeof token !== "string" || !token || token.length > 8192) {
    throw new FormError(400, "Please complete the reCAPTCHA challenge.");
  }
  const secret = process.env.RECAPTCHA_SECRET;
  if (!secret) throw new Error("RECAPTCHA_SECRET is not configured");

  const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(10_000),
  });
  const result: { success?: boolean; hostname?: string; "error-codes"?: string[] } =
    await res.json();

  const hostOk =
    process.env.NODE_ENV !== "production" ||
    RECAPTCHA_HOSTS.includes(result.hostname ?? "");
  if (!result.success || !hostOk) {
    console.warn("reCAPTCHA rejected:", result["error-codes"], result.hostname);
    throw new FormError(400, "reCAPTCHA failed. Please try the challenge again.");
  }
}

// ----- Sending -----

export type FormMail = {
  fromName: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  attachments?: NonNullable<Awaited<ReturnType<typeof readAttachment>>>[];
};

export async function sendFormMail(
  mail: FormMail,
  account = process.env.SENDER_MAIL,
  recipient = process.env.CONTACT_RECEIVER || account
) {
  if (!account || !recipient || !process.env.EMAIL_PASS) {
    throw new Error("Mail environment variables are not configured");
  }
  // Protects the Gmail sending quota across all forms.
  consume("mail:all", 60, 60 * 60_000);

  const { fromName, replyTo, ...rest } = mail;
  await nodemailer
    .createTransport({
      service: "gmail",
      auth: { user: account, pass: process.env.EMAIL_PASS },
    })
    .sendMail({
      ...rest,
      // Mail from the test site is easy to tell apart
      subject: process.env.NEXT_PUBLIC_SITE_ENV === "test" ? `[TEST] ${rest.subject}` : rest.subject,
      from: { name: fromName, address: account },
      to: recipient,
      replyTo: replyTo ? { name: "", address: replyTo } : undefined,
    });
}
