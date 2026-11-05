import type { HTMLAttributes } from "react";
import { cn } from "./cn";
export function Card({ className, interactive, ...p }: HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return <div className={cn("rounded-lg border border-border bg-surface p-5 shadow-sm",
    interactive && "transition duration-base ease-out hover:-translate-y-0.5 hover:shadow-md focus-within:shadow-md", className)} {...p} />;
}
