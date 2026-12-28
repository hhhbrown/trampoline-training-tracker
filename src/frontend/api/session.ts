import { requestJson } from "./http";

export function signIn(password: string) {
    return requestJson<{ signedIn: true }>("/api/coach/session", "POST", { password });
}
