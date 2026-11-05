import type { ReactNode } from "react";
export function EmptyState({ image, title, body, action }: { image: string; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <img src={image} alt="" aria-hidden className="h-40 w-40" />
      <h2 className="mt-6 font-display text-xl font-bold text-fg">{title}</h2>
      <p className="mt-2 max-w-sm text-muted">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
