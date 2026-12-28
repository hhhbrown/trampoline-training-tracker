import { z } from "zod";
import { coachEmail } from "@/backend/auth";
import { ApiError, readBody, respond } from "@/backend/http";
import { createClient } from "@/backend/supabase";

const credentials = z.strictObject({ password: z.string().min(1, "Enter your password.") });

export function login(request: Request) {
    return respond(request, async () => {
        const { password } = await readBody(request, credentials);
        const client = await createClient("write");
        const { error } = await client.auth.signInWithPassword({ email: coachEmail, password });
        if (error) throw new ApiError(401, "Could not sign in. Check your password and try again.");
        return { signedIn: true };
    });
}
