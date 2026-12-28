export function trainingDateKey(timestamp: string | Date) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Vancouver", year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(new Date(timestamp));
    return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type)?.value).join("-");
}

export function dateLabel(key: string, options: Intl.DateTimeFormatOptions) {
    return new Intl.DateTimeFormat("en-CA", { ...options, timeZone: "UTC" }).format(new Date(`${key}T12:00:00Z`));
}
