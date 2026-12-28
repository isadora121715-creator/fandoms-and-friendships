import type { ReactElement } from "react";
import type { ThemeId } from "@/lib/universe";

/**
 * Original illustrated scene of each look, used as the default banner. Colours are written out
 * (no CSS variables) because the shareable card turns this same SVG into a picture.
 */
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Same "random" number for the same position, so the scene never changes between renders. */
const noise = (i: number, salt = 1) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const pick = <T,>(list: readonly T[], i: number, salt = 1): T =>
  list[Math.floor(noise(i, salt) * list.length)]!;

const TAPES = [
  "#c0392b",
  "#e8b13a",
  "#2f6fb5",
  "#3b8f6a",
  "#7d4fa3",
  "#d9d2c0",
  "#22262e",
  "#d8683a",
];

/** A bookcase of tapes seen from the front. */
function Tapes({
  x,
  y,
  w,
  rows,
  salt,
}: {
  x: number;
  y: number;
  w: number;
  rows: number;
  salt: number;
}) {
  return (
    <g>
      <rect x={x - 6} y={y - 8} width={w + 12} height={rows * 44 + 12} fill="#5a3a22" />
      {range(rows).map((r) => (
        <g key={r}>
          <rect x={x} y={y + r * 44} width={w} height={36} fill="#1d1210" />
          {range(Math.floor(w / 9)).map((i) => {
            const n = r * 100 + i;
            const h = 26 + noise(n, salt) * 8;
            return (
              <rect
                key={i}
                x={x + i * 9 + 0.5}
                y={y + r * 44 + 36 - h}
                width={8}
                height={h}
                fill={pick(TAPES, n, salt + 2)}
              />
            );
          })}
          <rect x={x - 2} y={y + r * 44 + 36} width={w + 4} height={4} fill="#a87545" />
        </g>
      ))}
    </g>
  );
}

function Locadora() {
  return (
    <>
      <defs>
        <linearGradient id="loc-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b3b78" />
          <stop offset="1" stopColor="#3a2338" />
        </linearGradient>
        <pattern id="loc-brick" width="48" height="24" patternUnits="userSpaceOnUse">
          <path
            d="M0 0H48M0 12H48M12 0V12M36 12V24"
            stroke="#2b1830"
            strokeWidth="1.5"
            opacity=".55"
          />
        </pattern>
        <radialGradient id="loc-lamp">
          <stop offset="0" stopColor="#ffd98a" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="400" fill="url(#loc-wall)" />
      <rect width="1200" height="260" fill="url(#loc-brick)" />
      <rect y="310" width="1200" height="90" fill="#2a1a22" />
      {range(14).map((i) => (
        <path
          key={i}
          d={`M${600 + (i - 6.5) * 60} 310L${600 + (i - 6.5) * 210} 400`}
          stroke="#3c2632"
          strokeWidth="2"
        />
      ))}
      {[14, 6, 2.5].map((w, i) => (
        <path
          key={w}
          d="M0 34H1200"
          stroke={["#b44dff", "#e08bff", "#fff"][i]}
          strokeWidth={w}
          opacity={[0.35, 0.8, 1][i]}
        />
      ))}
      {["#d8452e", "#2f86b5", "#e0a22e", "#3f9d74"].map((c, i) => (
        <g key={c} transform={`translate(${330 + i * 150 + (i > 1 ? 30 : 0)} 62)`}>
          <rect width="62" height="88" fill="#120c16" />
          <rect x="4" y="4" width="54" height="80" fill={c} />
          <circle cx={31} cy={i % 2 ? 30 : 42} r="15" fill="#fff" opacity=".28" />
          <path d="M4 84L31 48L58 84Z" fill="#120c16" opacity=".55" />
          <rect x="12" y="70" width="38" height="5" fill="#fff" opacity=".8" />
        </g>
      ))}
      <Tapes x={20} y={78} w={250} rows={6} salt={3} />
      <Tapes x={930} y={78} w={250} rows={6} salt={9} />
      <Tapes x={310} y={182} w={150} rows={3} salt={5} />
      <Tapes x={740} y={182} w={150} rows={3} salt={7} />
      <rect x="470" y="256" width="260" height="74" fill="#6b4226" />
      <rect x="462" y="246" width="276" height="12" fill="#a87545" />
      {[490, 560, 630].map((x) => (
        <g key={x}>
          <rect x={x} y="204" width="50" height="38" rx="4" fill="#cfc7b4" />
          <rect x={x + 5} y="209" width="40" height="26" rx="3" fill="#1f5c7a" />
          <path d={`M${x + 10} 217h22M${x + 10} 224h14`} stroke="#8fe3ff" strokeWidth="2" />
        </g>
      ))}
      {[290, 910].map((x) => (
        <circle key={x} cx={x} cy="150" r="120" fill="url(#loc-lamp)" />
      ))}
    </>
  );
}

function Fliperama() {
  const glow = ["#2ee6ff", "#ff3fb4", "#ffd23f", "#5dff8f", "#a56bff"];
  return (
    <>
      <defs>
        <linearGradient id="fli-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#150a35" />
          <stop offset="1" stopColor="#33105c" />
        </linearGradient>
      </defs>
      <rect width="1200" height="400" fill="url(#fli-bg)" />
      <rect y="300" width="1200" height="100" fill="#12082b" />
      {range(46).map((i) => {
        const x = noise(i, 4) * 1200;
        const y = 308 + noise(i, 5) * 88;
        const c = pick(glow, i, 6);
        return i % 3 === 0 ? (
          <circle key={i} cx={x} cy={y} r="5" fill="none" stroke={c} strokeWidth="2.5" />
        ) : i % 3 === 1 ? (
          <path key={i} d={`M${x} ${y}l8-10 8 10z`} fill="none" stroke={c} strokeWidth="2.5" />
        ) : (
          <path key={i} d={`M${x} ${y}l7-7 7 7 7-7`} fill="none" stroke={c} strokeWidth="2.5" />
        );
      })}
      {range(5).map((r) =>
        range(11 - r * 2 > 0 ? 11 : 0).map((c) =>
          (r + Math.abs(c - 5)) % 2 === 0 && Math.abs(c - 5) + r < 7 ? (
            <rect
              key={`${r}-${c}`}
              x={545 + c * 10}
              y={18 + r * 10}
              width="9"
              height="9"
              fill="#5dff8f"
              opacity=".85"
            />
          ) : null,
        ),
      )}
      {range(9).map((i) => {
        const c = glow[i % glow.length]!;
        const x = 28 + i * 130;
        return (
          <g key={i} transform={`translate(${x} 92)`}>
            <ellipse cx="50" cy="238" rx="70" ry="14" fill={c} opacity=".25" />
            <path d="M8 0H92V44L84 52V128L98 146V236H2V146L16 128V52L8 44Z" fill="#1d1140" />
            <path
              d="M8 0H92V44L84 52V128L98 146V236H2V146L16 128V52L8 44Z"
              fill="none"
              stroke={c}
              strokeWidth="3"
            />
            <rect x="14" y="8" width="72" height="28" fill={c} />
            <rect x="24" y="17" width="52" height="10" fill="#1d1140" opacity=".7" />
            <rect x="22" y="58" width="56" height="62" fill="#04121f" />
            {range(9).map((k) => (
              <rect
                key={k}
                x={26 + Math.floor(noise(k + i * 9, 2) * 7) * 7}
                y={62 + Math.floor(noise(k + i * 9, 3) * 7) * 8}
                width="7"
                height="7"
                fill={pick(glow, k + i * 9, 8)}
              />
            ))}
            <path d="M16 128H84L98 146H2Z" fill="#34206b" />
            <path d="M28 140V131" stroke="#fff" strokeWidth="3" />
            <circle cx="28" cy="130" r="4" fill="#ff4d4d" />
            <circle cx="58" cy="138" r="4" fill="#ffd23f" />
            <circle cx="70" cy="138" r="4" fill="#2ee6ff" />
            <rect x="36" y="172" width="28" height="34" fill="#0c0620" />
            <rect x="46" y="180" width="8" height="3" fill={c} />
          </g>
        );
      })}
    </>
  );
}

function Cyberpunk() {
  const neon = ["#ff2e88", "#17e9e1", "#f7f23c", "#9b5cff"];
  const row = (n: number, base: number, min: number, max: number, fill: string, salt: number) =>
    range(n).map((i) => {
      const w = 1200 / n;
      const h = min + noise(i, salt) * (max - min);
      return (
        <g key={`${salt}-${i}`}>
          <rect x={i * w} y={base - h} width={w + 1} height={h} fill={fill} />
          {range(Math.floor(h / 16)).map((r) =>
            range(Math.floor(w / 14)).map((c) =>
              noise(i * 97 + r * 13 + c, salt + 1) > 0.62 ? (
                <rect
                  key={`${r}-${c}`}
                  x={i * w + 7 + c * 14}
                  y={base - h + 9 + r * 16}
                  width="6"
                  height="5"
                  fill={noise(i + r + c, salt) > 0.8 ? "#ff7ab8" : "#ffe9a8"}
                  opacity={0.35 + noise(r + c, salt) * 0.5}
                />
              ) : null,
            ),
          )}
        </g>
      );
    });
  return (
    <>
      <defs>
        <linearGradient id="cyb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0c0824" />
          <stop offset=".55" stopColor="#5a1260" />
          <stop offset="1" stopColor="#ff3d7f" />
        </linearGradient>
        <linearGradient id="cyb-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff06b" />
          <stop offset="1" stopColor="#ff3d7f" />
        </linearGradient>
      </defs>
      <rect width="1200" height="400" fill="url(#cyb-sky)" />
      <circle cx="600" cy="190" r="118" fill="url(#cyb-sun)" />
      {range(6).map((i) => (
        <rect key={i} x="470" y={196 + i * 18} width="260" height={3 + i * 1.6} fill="#7a1a63" />
      ))}
      {row(26, 330, 70, 190, "#2a0f45", 2)}
      {row(15, 360, 60, 250, "#120a2a", 6)}
      {range(8).map((i) => (
        <g key={i} transform={`translate(${60 + i * 150} ${150 + noise(i, 3) * 90})`}>
          <rect width="18" height="70" fill="#0a0618" stroke={neon[i % 4]} strokeWidth="3" />
          {range(4).map((k) => (
            <path
              key={k}
              d={`M5 ${12 + k * 15}h8M9 ${8 + k * 15}v9`}
              stroke={neon[i % 4]}
              strokeWidth="2.5"
            />
          ))}
        </g>
      ))}
      <rect y="352" width="1200" height="48" fill="#090516" />
      {range(4).map((i) => (
        <path
          key={i}
          d={`M0 ${358 + i * i * 5}H1200`}
          stroke="#17e9e1"
          strokeWidth="1.5"
          opacity=".6"
        />
      ))}
      {range(25).map((i) => (
        <path
          key={i}
          d={`M${600 + (i - 12) * 50} 354L${600 + (i - 12) * 130} 400`}
          stroke="#17e9e1"
          strokeWidth="1.5"
          opacity=".6"
        />
      ))}
      {range(70).map((i) => {
        const x = noise(i, 11) * 1220;
        const y = noise(i, 12) * 360;
        return <path key={i} d={`M${x} ${y}l-5 22`} stroke="#bfe9ff" opacity=".28" />;
      })}
    </>
  );
}

function Medieval() {
  const tower = (x: number, y: number, w: number, roof: string) => (
    <g key={x}>
      <rect x={x} y={y} width={w} height={360 - y} fill="#2c2f45" />
      <path d={`M${x - 8} ${y}L${x + w / 2} ${y - w * 1.25}L${x + w + 8} ${y}Z`} fill={roof} />
      <path
        d={`M${x + w / 2} ${y - w * 1.25}v-22l22 7-22 7`}
        fill="#d9a93f"
        stroke="#d9a93f"
        strokeWidth="2"
      />
      <path d={`M${x + w / 2 - 6} ${y + 46}v-14a6 6 0 0 1 12 0v14z`} fill="#ffcf6b" />
      <path d={`M${x + w / 2 - 6} ${y + 96}v-14a6 6 0 0 1 12 0v14z`} fill="#ffcf6b" opacity=".7" />
    </g>
  );
  return (
    <>
      <defs>
        <linearGradient id="med-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#111a3a" />
          <stop offset=".7" stopColor="#4d4a78" />
          <stop offset="1" stopColor="#c98a63" />
        </linearGradient>
      </defs>
      <rect width="1200" height="400" fill="url(#med-sky)" />
      {range(70).map((i) => (
        <circle
          key={i}
          cx={noise(i, 1) * 1200}
          cy={noise(i, 2) * 190}
          r={0.8 + noise(i, 3) * 1.4}
          fill="#fff"
          opacity={0.4 + noise(i, 4) * 0.6}
        />
      ))}
      <circle cx="930" cy="92" r="46" fill="#f6e7bd" />
      <circle cx="915" cy="82" r="8" fill="#e2cf9c" />
      <circle cx="945" cy="106" r="11" fill="#e2cf9c" />
      <path
        d="M0 300L140 170L250 260L380 150L520 280L700 180L860 270L1010 160L1200 290V400H0Z"
        fill="#262a4c"
      />
      <path d="M380 150l-34 29 20-4 14 12 16-10 22 10z" fill="#e8ecf7" />
      <path d="M1010 160l-34 29 20-4 14 12 16-10 22 10z" fill="#e8ecf7" />
      {tower(452, 190, 44, "#7d2a34")}
      {tower(704, 190, 44, "#7d2a34")}
      {tower(560, 130, 80, "#92323c")}
      <path
        d="M440 262h20v-14h20v14h20v-14h20v14h20v-14h20v14h20v-14h20v14h20v-14h20v14h20v-14h20v14h20v-14h20v14h20v-14h20v14h20v110H440Z"
        fill="#363a55"
      />
      <path d="M572 366v-46a28 28 0 0 1 56 0v46z" fill="#1a1626" />
      <path d="M580 366v-44a20 20 0 0 1 40 0v44z" fill="#e39a3f" opacity=".75" />
      <path d="M0 366Q300 330 600 362T1200 350V400H0Z" fill="#1d2a2c" />
      {range(44).map((i) => {
        const x = i < 22 ? i * 19 : 780 + (i - 22) * 19;
        const h = 40 + noise(i, 7) * 60;
        return (
          <path
            key={i}
            d={`M${x} 384L${x + 14} ${372 - h}L${x + 28} 384Z`}
            fill={i % 2 ? "#14211f" : "#1a2b27"}
          />
        );
      })}
      <path d="M250 96q18-20 34 0q16-20 34 0q-20-6-34 12q-14-18-34-12z" fill="#0d1226" />
      <path d="M262 100l22 8 22-8-22 20z" fill="#0d1226" />
    </>
  );
}

function Cinema() {
  return (
    <>
      <defs>
        <linearGradient id="cin-drape" x1="0" x2="1">
          <stop offset="0" stopColor="#4d0b12" />
          <stop offset=".5" stopColor="#b01f2c" />
          <stop offset="1" stopColor="#4d0b12" />
        </linearGradient>
        <radialGradient id="cin-screen">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset="1" stopColor="#c9bfa0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="400" fill="#1a0c0d" />
      <rect x="290" y="62" width="620" height="230" fill="#0b0708" />
      <rect x="304" y="74" width="592" height="206" fill="url(#cin-screen)" />
      <g fill="none" stroke="#3a3428" strokeWidth="4">
        <circle cx="600" cy="177" r="78" />
        <circle cx="600" cy="177" r="62" />
        <path d="M304 177H896M600 74V280" strokeWidth="2" />
      </g>
      <path
        d="M582 208h36M600 150v58M586 162l14-14"
        stroke="#1c1812"
        strokeWidth="12"
        fill="none"
      />
      {range(9).map((i) => (
        <g key={i}>
          <rect x={i * 34} y="0" width="35" height="330" fill="url(#cin-drape)" />
          <rect x={1166 - i * 34} y="0" width="35" height="330" fill="url(#cin-drape)" />
        </g>
      ))}
      {range(12).map((i) => (
        <path
          key={i}
          d={`M${i * 100} 0h100v34a50 34 0 0 1-100 0z`}
          fill={i % 2 ? "#a31b28" : "#8a1520"}
          stroke="#d8ab52"
          strokeWidth="4"
        />
      ))}
      {range(40).map((i) => (
        <circle key={i} cx={15 + i * 30} cy="7" r="5" fill="#ffe7a0" />
      ))}
      <rect y="322" width="1200" height="78" fill="#120708" />
      {range(3).map((r) =>
        range(19).map((i) => (
          <path
            key={`${r}-${i}`}
            d={`M${i * 68 - (r % 2) * 34} ${356 + r * 26}v-20a14 14 0 0 1 14-14h30a14 14 0 0 1 14 14v20z`}
            fill={["#5d1018", "#7a1620", "#931c28"][r]}
          />
        )),
      )}
    </>
  );
}

function Minimalista() {
  return (
    <>
      <defs>
        <linearGradient id="min-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b3f46" />
          <stop offset="1" stopColor="#1f2227" />
        </linearGradient>
      </defs>
      <rect width="1200" height="400" fill="url(#min-bg)" />
      <circle cx="930" cy="150" r="190" fill="#fff" opacity=".05" />
      <circle cx="930" cy="150" r="118" fill="#fff" opacity=".07" />
      <path d="M0 300H1200" stroke="#fff" opacity=".14" />
      {range(9).map((i) => (
        <rect
          key={i}
          x={760 + i * 26}
          y={300 - 60 - noise(i, 3) * 70}
          width="18"
          height={60 + noise(i, 3) * 70}
          fill="#fff"
          opacity={0.12 + (i % 3) * 0.08}
        />
      ))}
    </>
  );
}

const SCENES: Record<ThemeId, () => ReactElement> = {
  locadora: Locadora,
  fliperama: Fliperama,
  cyberpunk: Cyberpunk,
  medieval: Medieval,
  cinema: Cinema,
  minimalista: Minimalista,
};

export function ThemeScene({ theme, className }: { theme: ThemeId; className?: string }) {
  const Scene = SCENES[theme];
  return (
    <svg
      viewBox="0 0 1200 400"
      preserveAspectRatio="xMidYMin slice"
      className={className}
      aria-hidden
      data-scene={theme}
    >
      <Scene />
    </svg>
  );
}
