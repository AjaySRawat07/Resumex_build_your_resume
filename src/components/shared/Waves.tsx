export function Waves({ sparkle = true }: { sparkle?: boolean }) {
  return (
    <svg
      preserveAspectRatio="none"
      aria-hidden
      viewBox="0 0 608 524"
      className="absolute inset-0 size-full"
      fill="none"
    >
      <path fill="#102fcb" opacity=".55" d="M0 400Q458 390 608 50V524H0Z" />
      {Array.from({ length: 39 }, (_, i) => (
        <path
          key={i}
          stroke="#fff"
          opacity=".22"
          d={`M0 ${126 + i * 10.3} C130 ${160 + i * 10.7} 290 ${565 - i * 6} 608 ${78 + i * 9.6}`}
        />
      ))}
      {sparkle && (
        <path
          fill="var(--highlight)"
          d="M514 336q26 0 31-23-1 25 23 29-27 0-31 24 0-25-23-30M558 319q13 0 15-12 0 13 12 15-13 0-15 12 0-13-12-15"
        />
      )}
    </svg>
  );
}
