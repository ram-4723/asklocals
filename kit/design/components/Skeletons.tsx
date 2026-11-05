export function QuestionCardSkeleton() {
  return (
    <div className="rounded-lg border border-border bg-surface p-5" aria-hidden>
      <div className="skeleton h-3 w-40" />
      <div className="skeleton mt-3 h-5 w-4/5" />
      <div className="skeleton mt-2 h-4 w-full" />
      <div className="skeleton mt-1 h-4 w-2/3" />
      <div className="mt-4 flex gap-2"><div className="skeleton h-5 w-14 rounded-full" /><div className="skeleton h-5 w-16 rounded-full" /></div>
    </div>
  );
}
export function FeedSkeleton({ count = 4 }: { count?: number }) {
  return <div role="status" aria-label="Loading questions" className="space-y-4">{Array.from({ length: count }, (_, i) => <QuestionCardSkeleton key={i} />)}</div>;
}
