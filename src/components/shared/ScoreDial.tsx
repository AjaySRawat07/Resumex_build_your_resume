export function ScoreDial({ score, compact = false }: { score: number; compact?: boolean }) {
  return (
    <div
      className={`relative grid shrink-0 place-items-center tabular-nums ${compact ? "size-[68px] text-[28px] lg:size-20 lg:text-[32px]" : "size-24 text-4xl xl:size-[122px] xl:text-[43px]"}`}
    >
      <svg
        className="absolute inset-0 -rotate-90"
        viewBox="0 0 100 100"
        aria-hidden
        fill="none"
        strokeWidth="9"
      >
        <circle cx="50" cy="50" r="44" stroke="#425785" />
        {score > 0 && (
          <circle
            cx="50"
            cy="50"
            r="44"
            stroke="var(--highlight)"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={score + " 100"}
          />
        )}
      </svg>
      <strong className="tracking-tight">{score}</strong>
    </div>
  );
}
