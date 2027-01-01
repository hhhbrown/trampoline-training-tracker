import Link from "next/link";
import type { ComponentProps } from "react";

const variants = {
    primary: "border-transparent bg-red-700 text-white hover:bg-red-800",
    dark: "border-transparent bg-black text-white hover:bg-zinc-800",
    outline: "border-red-200 bg-white text-red-800 hover:bg-red-50",
    neutral: "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100",
    tinted: "border-red-200 bg-red-50 text-red-900 hover:bg-red-100",
};

type StyleProps = { variant?: keyof typeof variants; className?: string };

function buttonClass({ variant = "primary", className = "" }: StyleProps) {
    return [
        "inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-lg border px-2.5 py-2 text-center text-sm font-semibold transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        className,
    ].join(" ");
}

export function Button({ variant, className, type = "button", ...props }: ComponentProps<"button"> & StyleProps) {
    return <button {...props} type={type} className={buttonClass({ variant, className })} />;
}

export function ButtonLink({ variant, className, ...props }: ComponentProps<typeof Link> & StyleProps) {
    return <Link {...props} className={buttonClass({ variant, className })} />;
}
