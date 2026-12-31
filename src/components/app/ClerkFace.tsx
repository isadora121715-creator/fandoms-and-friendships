import { useId } from "react";
import { HAIR_COLORS, SKINS, type ClerkProfile } from "@/lib/clerk";

const MOUTH = {
  animado: <path d="M41 56 Q50 67 59 56 Z" fill="#7a2230" />,
  calmo: <path d="M43 58 Q50 63 57 58" fill="none" stroke="#5c2a2a" strokeWidth="2" />,
  ironico: <path d="M43 60 Q52 61 58 55" fill="none" stroke="#5c2a2a" strokeWidth="2" />,
};
const FRINGE = "M28 46 C24 18 76 18 72 46 C69 36 61 33 50 33 C39 33 31 36 28 46 Z";
const CURLS = [
  [31, 36, 8],
  [37, 27, 8],
  [47, 22, 9],
  [58, 24, 8],
  [66, 31, 8],
  [70, 40, 6],
  [29, 44, 6],
] as const;

/** The clerk's portrait, drawn from the choices made in the editor. */
export function ClerkFace({ c, size = 64 }: { c: ClerkProfile; size?: number }) {
  const clip = useId();
  const skin = SKINS[c.skin];
  const hair = HAIR_COLORS[c.hairColor];
  const has = (e: ClerkProfile["extras"][number]) => c.extras.includes(e);
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden className="shrink-0">
      <clipPath id={clip}>
        <circle cx="50" cy="50" r="50" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect width="100" height="100" fill="var(--store)" />
        <rect y="0" width="100" height="100" fill="#fff" opacity="0.1" />
        {c.hair === "longo" && <path d="M26 44 C22 12 78 12 74 44 L78 80 L22 80 Z" fill={hair} />}
        {c.hair === "black" && <circle cx="50" cy="36" r="29" fill={hair} />}
        {c.hair === "coque" && <circle cx="50" cy="15" r="9" fill={hair} />}
        <path d="M12 104 C12 82 32 77 50 77 C68 77 88 82 88 104 Z" fill="var(--store-sign)" />
        <path d="M42 62 h16 v14 q-8 8 -16 0 Z" fill={skin} />
        <path d="M42 68 q8 6 16 0 v3 q-8 6 -16 0 Z" fill="#000" opacity="0.15" />
        <circle cx="29" cy="49" r="4.5" fill={skin} />
        <circle cx="71" cy="49" r="4.5" fill={skin} />
        <ellipse cx="50" cy="47" rx="21" ry="23" fill={skin} />
        {has("barba") && (
          <path d="M29 50 C30 76 70 76 71 50 C67 58 60 53 50 53 C40 53 33 58 29 50 Z" fill={hair} />
        )}
        {(c.hair === "curto" || c.hair === "longo" || c.hair === "coque") && (
          <path d={FRINGE} fill={hair} />
        )}
        {c.hair === "black" && (
          <path d="M29 42 C31 24 69 24 71 42 C60 32 40 32 29 42 Z" fill={hair} />
        )}
        {c.hair === "cacheado" &&
          CURLS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={hair} />)}
        {c.hair === "moicano" && <path d="M42 32 C40 8 60 8 58 32 Q50 27 42 32 Z" fill={hair} />}
        <path
          d={
            c.tone === "ironico"
              ? "M37 42 h9 M54 38 q5 -3 9 0"
              : "M37 41 q5 -3 9 0 M54 41 q5 -3 9 0"
          }
          fill="none"
          stroke={c.hair === "careca" ? "#3a2a22" : hair}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="42" cy="48" r="2.7" fill="#1c1614" />
        <circle cx="58" cy="48" r="2.7" fill="#1c1614" />
        <g strokeLinecap="round">{MOUTH[c.tone]}</g>
        {has("oculos") && (
          <g fill="#fff" fillOpacity="0.15" stroke="#16161a" strokeWidth="2">
            <circle cx="41" cy="48" r="8" />
            <circle cx="59" cy="48" r="8" />
            <path d="M49 47 h2 M33 47 l-5 -2 M67 47 l5 -2" />
          </g>
        )}
        {has("bone") && (
          <>
            <path d="M28 34 C28 12 72 12 72 34 Z" fill="var(--store-sign)" />
            <path d="M27 33 H76 Q88 35 86 39 Q60 34 27 37 Z" fill="var(--store-sign)" />
            <path d="M27 33 H76 Q88 35 86 39 Q60 34 27 37 Z" fill="#000" opacity="0.25" />
          </>
        )}
        {has("fone") && (
          <>
            <path d="M27 48 C24 8 76 8 73 48" fill="none" stroke="#24242b" strokeWidth="4" />
            <rect x="22" y="42" width="9" height="15" rx="4" fill="#24242b" />
            <rect x="69" y="42" width="9" height="15" rx="4" fill="#24242b" />
          </>
        )}
      </g>
    </svg>
  );
}
