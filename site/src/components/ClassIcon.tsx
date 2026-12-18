import type { ClassType } from "@/lib/types";

// Line icons (24×24, 1.5 stroke) for each class type. Drawn for Pilatesspot, except
// "hot", "jumpboard" and "power", which use lucide shapes (ISC licence) like Icon.tsx.
const PATHS: Record<ClassType, React.ReactNode> = {
  // Reformer from the side: rail with legs, sliding carriage, springs, footbar
  reformer: (
    <g transform="translate(0 -2.75)">
      <path d="M2.5 16.5h19M4.5 16.5V20M19.5 16.5V20" />
      <rect x="9" y="12.5" width="6.5" height="4" rx="1" />
      <path d="M2.5 14.5h1l.75-1.25 1.25 2.5 1.25-2.5 1.25 2.5.75-1.25H9" />
      <path d="M19.5 16.5V9.5M18 9.5h3" />
    </g>
  ),
  // Mat, half rolled up
  mat: (
    <g transform="translate(0 -2.75)">
      <path d="M2.5 17.5H17" />
      <path d="M2.5 17.5V16h12.25" />
      <circle cx="17.5" cy="14.5" r="3" />
      <circle cx="17.5" cy="14.5" r="1" />
    </g>
  ),
  // Wall unit: wall, floor, two springs with handles
  wall: (
    <>
      <path d="M19.5 3.5v17M3.5 20.5h16" />
      <path d="M19.5 8h-1.5l-.75-1.25-1.5 2.5-1.5-2.5-1.5 2.5L12 8h-1" />
      <path d="M19.5 14h-1.5l-.75-1.25-1.5 2.5-1.5-2.5-1.5 2.5L12 14h-1" />
      <path d="M11 6.5v3M11 12.5v3" />
    </>
  ),
  // Wunda chair: box with a sprung pedal
  chair: (
    <>
      <rect x="4" y="8.5" width="10" height="12" rx="1" />
      <path d="M14 18.5l5.5-3.5M18.5 13.5l2 3" />
      <path d="M14 15h1.5" />
    </>
  ),
  // Cadillac: table with a canopy frame and a hanging trapeze bar
  cadillac: (
    <>
      <path d="M2.5 13h19M5 13v7.5M19 13v7.5" />
      <path d="M5 13V4h14v9" />
      <path d="M10 4v3.5M14 4v3.5M9 7.5h6" />
    </>
  ),
  // Ballet barre on two posts
  barre: (
    <>
      <path d="M3 9h18" />
      <path d="M6.5 9v11.5M17.5 9v11.5" />
      <path d="M4.5 20.5h4M15.5 20.5h4" />
      <circle cx="3" cy="9" r=".5" fill="currentColor" />
      <circle cx="21" cy="9" r=".5" fill="currentColor" />
    </>
  ),
  // Flame (lucide)
  hot: (
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  ),
  // Pulse line (lucide "activity"): cardio
  jumpboard: <path d="M22 12h-4l-3 9L9 3l-3 9H2" />,
  // Dumbbell (lucide)
  power: (
    <>
      <path d="M14.4 14.4 9.6 9.6" />
      <path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z" />
      <path d="m21.5 21.5-1.4-1.4M3.9 3.9 2.5 2.5" />
      <path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z" />
    </>
  ),
  // Classical: a column with a pediment
  classical: (
    <>
      <path d="M3.5 8.5 12 3.5l8.5 5z" />
      <path d="M6 11v6.5M10 11v6.5M14 11v6.5M18 11v6.5" />
      <path d="M4 20.5h16M5 17.5h14" />
    </>
  ),
  // Medical: vertebrae of the spine
  clinical: (
    <>
      <rect x="9" y="2.5" width="6" height="3.5" rx="1.25" />
      <rect x="9" y="8" width="6" height="3.5" rx="1.25" />
      <rect x="9" y="13.5" width="6" height="3.5" rx="1.25" />
      <rect x="9.75" y="19" width="4.5" height="2.5" rx="1.25" />
      <path d="M6.5 4.25H9M15 4.25h2.5M6.5 9.75H9M15 9.75h2.5M6.5 15.25H9M15 15.25h2.5" />
    </>
  ),
  // Stretch: arrows pulling outwards
  stretch: (
    <>
      <path d="M2.5 12h19" />
      <path d="m6 8.5-3.5 3.5L6 15.5M18 8.5l3.5 3.5-3.5 3.5" />
      <circle cx="12" cy="12" r="1.5" />
    </>
  ),
  // Yoga: lotus
  yoga: (
    <>
      <path d="M12 19.5c-2.75-2.75-2.75-8 0-12 2.75 4 2.75 9.25 0 12z" />
      <path d="M12 19.5c-4 0-7.25-2-8.5-6 3 0 5.75 1.25 7.5 3.25" />
      <path d="M12 19.5c4 0 7.25-2 8.5-6-3 0-5.75 1.25-7.5 3.25" />
    </>
  ),
};

export function ClassIcon({ type, className = "" }: { type: ClassType; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {PATHS[type]}
    </svg>
  );
}
