export async function requestJson<Result>(
    url: string,
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET",
    body?: unknown,
): Promise<Result> {
    const response = await fetch(url, {
        method,
        headers: body === undefined ? {} : { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
    });
    const data = await response.json().catch(() => {
        throw new Error("Unexpected server response. Please reload and try again.");
    });
    if (!response.ok) throw new Error(data?.error || "The request failed. Please try again.");
    return data;
}
