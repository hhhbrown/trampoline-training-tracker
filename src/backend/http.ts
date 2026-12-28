import type { SupabaseClient } from "@supabase/supabase-js";
import type { ZodType } from "zod";
import { createClient } from "@/backend/supabase";
import { ServiceError } from "./errors";
import { hasCoachSession } from "./auth";

export class ApiError extends Error {
    constructor(readonly status: number, message: string) {
        super(message);
    }
}

export function routeId(value: string) {
    const id = Number(value);
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(id)) {
        throw new ApiError(400, "Invalid record ID.");
    }
    return id;
}

export async function readBody<T>(request: Request, schema: ZodType<T>) {
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
        throw new ApiError(415, "Expected a JSON request.");
    }
    const json: unknown = await request.json().catch(() => {
        throw new ApiError(400, "Malformed JSON.");
    });
    const parsed = schema.safeParse(json);
    if (!parsed.success) throw new ApiError(400, parsed.error.issues[0].message);
    return parsed.data;
}

// Next can use an internal hostname in request.url. The browser sends the public host.
function sameOrigin(request: Request) {
    const origin = request.headers.get("origin");
    const site = request.headers.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") return false;
    if (!origin) return true;
    const url = new URL(request.url);
    const host = request.headers.get("host") ?? url.host;
    const protocol = request.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1);
    return origin === `${protocol}://${host}`;
}

export async function respond(request: Request, action: () => Promise<unknown>) {
    try {
        if (request.method !== "GET" && !sameOrigin(request)) {
            throw new ApiError(403, "Cross-origin writes are not allowed.");
        }
        const result = await action();
        return Response.json(result ?? null, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        if (error instanceof ServiceError) {
            const status = { invalid: 400, missing: 404, conflict: 409 }[error.code];
            return Response.json({ error: error.message }, { status });
        }
        if (error instanceof ApiError) {
            return Response.json({ error: error.message }, { status: error.status });
        }
        console.error("Request failed", request.method, new URL(request.url).pathname, error);
        return Response.json({ error: "The request failed. Please try again." }, { status: 500 });
    }
}

export function coachEndpoint<Key extends string, Body>(
    key: Key,
    schema: ZodType<Body> | null,
    action: (client: SupabaseClient, id: number, body: Body) => Promise<unknown>,
) {
    return (request: Request, context: { params: Promise<Record<Key, string>> }) =>
        respond(request, async () => {
            const id = routeId((await context.params)[key]);
            const client = await createClient("write");
            if (!await hasCoachSession(client)) throw new ApiError(401, "Please sign in as a coach.");
            const body = schema ? await readBody(request, schema) : undefined;
            return action(client, id, body as Body);
        });
}
