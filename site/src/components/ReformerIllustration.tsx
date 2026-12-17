/**
 * Side view of a pilates reformer, drawn as a quiet line illustration.
 * Uses currentColor, so it takes the text color of wherever it is placed.
 */
export function ReformerIllustration({ className = "", title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 240 120"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {/* floor */}
      <path d="M8 100h224" opacity={0.35} />
      {/* frame and feet */}
      <rect x={20} y={72} width={200} height={10} rx={3} />
      <path d="M28 82v14h10V82M202 82v14h10V82" />
      {/* rails under the carriage */}
      <path d="M24 77h192" opacity={0.4} />
      {/* back risers with pulleys and ropes */}
      <path d="M26 72V30M36 72V30" />
      <circle cx={31} cy={28} r={5} />
      <path d="M31 33c6 10 14 18 26 24" />
      <path d="M57 57c3 1 5 4 4 7-1 2-4 3-6 1" />
      {/* carriage with headrest and shoulder rests */}
      <rect x={66} y={60} width={78} height={12} rx={4} />
      <path d="M66 62l-8-6h-6" />
      <rect x={92} y={48} width={6} height={12} rx={2} />
      <rect x={104} y={48} width={6} height={12} rx={2} />
      {/* springs */}
      <path d="M144 66l4-3 4 6 4-6 4 6 4-6 4 6 4-6 4 6 4-3" />
      {/* footbar */}
      <path d="M190 72l-6-34" />
      <path d="M184 38h10" strokeWidth={3} />
    </svg>
  );
}
