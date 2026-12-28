// Only these expected failures are safe to surface to the user.
export class ServiceError extends Error {
    constructor(readonly code: "invalid" | "missing" | "conflict", message: string) {
        super(message);
    }
}
