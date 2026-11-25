import "server-only";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z, ZodError } from "zod";
import { connectDB } from "./db";
import { getSessionUser, isStaff, type SessionUser } from "./auth";
import { RateLimit, AuditLog } from "@/models/users";

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export const ok = (data: unknown = {}, init?: ResponseInit) => NextResponse.json({ success: true, ...((data as object) ?? {}) }, init);

/** Same-origin check for state-changing requests (CSRF defence alongside SameSite=Lax). */
async function assertSameOrigin(method: string) {
  if (["GET", "HEAD", "OPTIONS"].includes(method)) return;
  const h = await headers();
  const origin = h.get("origin");
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!origin) throw new HttpError(403, "Missing origin");
  if (new URL(origin).host !== host) throw new HttpError(403, "Cross-origin request blocked");
}

type Opts = { auth?: "user" | "staff" | "admin"; csrf?: boolean };

/** Wrap a route handler with DB connection, auth, CSRF and consistent safe errors. */
export function route<C = unknown>(
  opts: Opts,
  fn: (req: Request, ctx: C, user: SessionUser | null) => Promise<Response>,
) {
  return async (req: Request, ctx: C) => {
    try {
      if (opts.csrf !== false) await assertSameOrigin(req.method);
      await connectDB();
      const user = await getSessionUser();
      if (opts.auth === "user" && !user) throw new HttpError(401, "Unauthorized");
      if (opts.auth === "staff" && !isStaff(user)) throw new HttpError(401, "Unauthorized");
      if (opts.auth === "admin" && user?.role !== "admin") throw new HttpError(403, "Forbidden");
      return await fn(req, ctx, user);
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ success: false, error: e.message, details: e.details }, { status: e.status });
      if (e instanceof ZodError) return NextResponse.json({ success: false, error: "Validation failed", details: e.flatten().fieldErrors }, { status: 400 });
      if ((e as { code?: number }).code === 11000) return NextResponse.json({ success: false, error: "Duplicate value" }, { status: 409 });
      console.error("[api]", req.method, new URL(req.url).pathname, (e as Error).message);
      return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
    }
  };
}

export async function parseJson<T extends z.ZodTypeAny>(req: Request, schema: T): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, "Invalid JSON");
  }
  return schema.parse(body);
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}

/** Fixed-window rate limit; throws 429 when exceeded. */
export async function rateLimit(name: string, limit: number, windowSec: number, id?: string) {
  const key = `${name}:${id ?? (await clientIp())}`;
  const now = new Date();
  const doc = await RateLimit.findOneAndUpdate(
    { key, resetAt: { $gt: now } },
    { $inc: { count: 1 } },
    { returnDocument: "after" },
  );
  if (doc) {
    if (doc.count > limit) throw new HttpError(429, "Too many requests, try again later");
    return;
  }
  await RateLimit.findOneAndUpdate(
    { key },
    { count: 1, resetAt: new Date(now.getTime() + windowSec * 1000) },
    { upsert: true },
  );
}

export async function audit(actor: SessionUser | null, action: string, entity: string, entityId = "", meta: object = {}) {
  await AuditLog.create({ actor: actor?.id ?? null, action, entity, entityId, meta }).catch(() => {});
}

export const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
