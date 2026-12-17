import { Link } from "react-router-dom";
import { Logo } from "@/components/common/Logo";
import { ScoreRing } from "@/components/common/ScoreRing";
import { ScoreBar } from "@/components/common/SkillBar";

const SKILLS = [["Node.js", 92], ["PostgreSQL", 88], ["System Design", 84]];
const STEPS = ["Create", "Interview", "Evaluate", "Decide"];

/* Turns the submit button of any form inside this layout orange */
const SUBMIT_THEME = "[&_button[type=submit]]:bg-orange-400 [&_button[type=submit]]:text-zinc-950 [&_button[type=submit]:hover]:bg-orange-300";

/* Decorative contour-map lines for the dark panel (computed once) */
const PEAKS = [[120, 260, 230, 1], [1320, 200, 260, 1], [720, 420, 340, 0.55], [330, 820, 250, 0.8], [1180, 760, 240, -0.7], [520, 40, 180, -0.6]];

const heightAt = (x, y) =>
  PEAKS.reduce((sum, [px, py, r, h]) => sum + h * Math.exp(-((x - px) ** 2 + (y - py) ** 2) / (r * r)), 0) +
  0.07 * Math.sin(x / 95 + y / 140) + 0.05 * Math.cos(y / 70 - x / 180);

function contourPath(level, step = 12) {
  let d = "";
  for (let x = 0; x < 1440; x += step) {
    for (let y = 0; y < 900; y += step) {
      const c = [[x, y], [x + step, y], [x + step, y + step], [x, y + step]];
      const v = c.map(([cx, cy]) => heightAt(cx, cy) - level);
      const hits = [];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        if (v[i] > 0 !== v[j] > 0) {
          const t = v[i] / (v[i] - v[j]);
          hits.push(`${(c[i][0] + t * (c[j][0] - c[i][0])).toFixed(1)} ${(c[i][1] + t * (c[j][1] - c[i][1])).toFixed(1)}`);
        }
      }
      for (let i = 0; i + 1 < hits.length; i += 2) d += `M${hits[i]}L${hits[i + 1]}`;
    }
  }
  return d;
}

const CONTOURS = Array.from({ length: 17 }, (_, i) => contourPath(-0.5 + i * 0.1));

function Contours() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {CONTOURS.map((d, i) => (
        <path key={i} d={d} className={i % 5 === 3 ? "stroke-orange-400/20" : "stroke-white/[0.08]"} strokeWidth="1.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

export function AuthShell({ children }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1fr_minmax(0,46%)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/" data-testid="auth-logo-link"><Logo /></Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className={`w-full max-w-[400px] ${SUBMIT_THEME}`}>{children}</div>
        </div>
        <p className="text-xs text-slate-400">© 2026 Intervia · Demo environment — no data leaves your browser.</p>
      </div>

      <aside className="relative hidden overflow-hidden bg-[#09090B] lg:flex lg:flex-col lg:justify-between lg:gap-10 lg:p-12">
        <Contours />
        <p className="relative font-mono text-[11px] uppercase tracking-[0.18em] text-orange-400">◇ {STEPS.join(" → ")}</p>

        <div className="relative mx-auto w-full max-w-sm">
          <div className="absolute inset-0 rounded-full bg-orange-500/20 blur-3xl" />
          <div className="relative rounded-xl border border-zinc-800 bg-zinc-900/90 p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-white">Sarah Khan</p>
                <p className="text-xs text-zinc-400">Senior Backend Engineer</p>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">Strong Candidate</span>
            </div>
            <div className="mt-6 flex items-center gap-6">
              <ScoreRing score={87} size={96} stroke={8} dark />
              <div className="flex-1 space-y-3">
                {SKILLS.map(([n, s]) => (
                  <div key={n}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-zinc-300">{n}</span>
                      <span className="font-mono text-zinc-400">{s}</span>
                    </div>
                    <ScoreBar score={s} dark />
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-5 border-t border-zinc-800 pt-3 text-[11px] text-zinc-500">Sample report</p>
          </div>
        </div>

        <div className="relative max-w-md">
          <p className="font-display text-3xl font-bold leading-tight text-white">
            Every candidate <span className="text-orange-400">interviewed by AI.</span>
            <span className="block">Scored skill by skill.</span>
          </p>
          <p className="mt-3 text-sm text-zinc-400">Every panel starts from the same skill-by-skill evidence.</p>
        </div>
      </aside>
    </div>
  );
}