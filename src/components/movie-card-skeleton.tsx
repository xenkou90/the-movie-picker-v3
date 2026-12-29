/** Grey shapes in the card's layout, shown while a slow pick is on its way. */
export function MovieCardSkeleton() {
  const block = "rounded-lg bg-line";
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-2xl border border-line bg-surface p-5 motion-reduce:animate-none md:grid md:grid-cols-[18rem_1fr] md:gap-8 md:p-6"
    >
      <div className={`mx-auto aspect-2/3 w-60 md:w-full ${block}`} />
      <div className="mt-5 md:mt-0">
        <div className={`h-8 w-2/3 ${block}`} />
        <div className="mt-4 space-y-2.5">
          <div className={`h-4 ${block}`} />
          <div className={`h-4 ${block}`} />
          <div className={`h-4 ${block}`} />
          <div className={`h-4 w-4/5 ${block}`} />
        </div>
        <div className="mt-6 space-y-2.5">
          <div className={`h-4 w-1/2 ${block}`} />
          <div className={`h-4 w-2/5 ${block}`} />
          <div className={`h-4 w-1/3 ${block}`} />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className={`h-12 ${block}`} />
          <div className={`h-12 ${block}`} />
          <div className={`h-12 ${block}`} />
          <div className={`h-12 ${block}`} />
        </div>
      </div>
    </div>
  );
}
