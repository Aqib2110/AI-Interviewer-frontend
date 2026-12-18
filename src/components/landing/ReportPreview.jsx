import { Avatar } from "@/components/common/Avatar";
import { ScoreRing } from "@/components/common/ScoreRing";
import { reports } from "@/data/reports";
import { StrengthsWeaknesses, RecommendationCard } from "@/components/interviews/ReportBlocks";
import { cn } from "@/lib/utils";

const r = reports["iv_1042"];

const SKILLS = [
  { name: "Technical Skills", score: 76, weight: 35 },
  { name: "Relevant Projects", score: 85, weight: 25 },
  { name: "Problem Solving", score: 70, weight: 15 },
  { name: "Communication", score: 75, weight: 10 },
  { name: "Motivation & Role Fit", score: 80, weight: 15 },
];

const points = (s) => Number(((s.score * s.weight) / 100).toFixed(2));
const OVERALL = Math.round(SKILLS.reduce((sum, s) => sum + points(s), 0));

const TECH_SKILLS = [
  { name: "Node.js", score: 92 },
  { name: "PostgreSQL", score: 88 },
  { name: "Docker", score: 79 },
  { name: "System Design", score: 84 },
  { name: "Redis", score: 91 },
];

function TechSkillRow({ name, score }) {
  return (
    <div className="grid grid-cols-[minmax(0,120px)_1fr_28px] items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
      <span className="truncate text-[13px] font-medium text-slate-800">{name}</span>
      <span className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <span className={cn("block h-full rounded-full", score >= 85 ? "bg-emerald-500" : "bg-blue-500")} style={{ width: `${score}%` }} />
      </span>
      <span className="text-right font-mono text-[12px] tabular text-slate-600">{score}</span>
    </div>
  );
}

export function ReportPreview() {
  return (
    <section id="reports" className="scroll-mt-20 border-t border-slate-200 bg-slate-50 py-24 lg:py-32" data-testid="report-preview-section">
      <div className="mx-auto grid max-w-7xl gap-14 px-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-orange-600">◇ Candidate report</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">A report your hiring panel will actually read.</h2>
          <p className="mt-5 text-[15px] leading-relaxed text-slate-600">Minutes after the interview ends, Intervia produces a report that explains the score — skill by skill, with evidence, strengths, gaps and a clear recommendation.</p>
          <ul className="mt-8 space-y-3 text-sm text-slate-700">
            {["Overall score built from five weighted skills", "Per-skill scores with written AI rationale", "Strengths, areas to improve and a recommendation", "Linked transcript and recording for every claim"].map((t) => (
              <li key={t} className="flex gap-3"><span className="mt-2 h-1 w-3 shrink-0 bg-orange-400" />{t}</li>
            ))}
          </ul>
        </div>
        <article className="rounded-2xl border border-slate-200 bg-white shadow-[0_30px_80px_-40px_rgba(15,23,42,0.3)]" data-testid="landing-report-card">
          <header className="flex flex-wrap items-center gap-4 border-b border-slate-100 p-6">
            <Avatar name="Sarah Khan" size="lg" />
            <div className="flex-1"><p className="font-display text-xl font-semibold text-slate-950">Sarah Khan</p><p className="text-sm text-slate-500">Senior Backend Engineer · 42 min interview</p></div>
            <span className="font-mono text-[11px] text-slate-400">REPORT · IV_1042</span>
          </header>
          <div className="space-y-8 p-6">
            <div className="flex flex-col items-center gap-6 rounded-xl bg-slate-50 p-5 sm:flex-row">
              <div className="flex shrink-0 flex-col items-center gap-2">
                <ScoreRing score={OVERALL} size={104} stroke={8} />
                <p className="text-[12px] font-semibold text-slate-900">Overall score</p>
              </div>
              <div className="w-full flex-1 space-y-3">
                {SKILLS.map((s) => (
                  <div key={s.name} className="grid grid-cols-[minmax(0,140px)_1fr_28px] items-center gap-3">
                    <span className="truncate text-[12.5px] font-medium text-slate-700">{s.name}</span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <span className={cn("block h-full rounded-full", s.score >= 80 ? "bg-emerald-500" : "bg-blue-500")} style={{ width: `${s.score}%` }} />
                    </span>
                    <span className="text-right font-mono text-[11.5px] tabular text-slate-600">{s.score}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-sm font-semibold text-slate-900">Skill scores</p>
              {TECH_SKILLS.map((s) => <TechSkillRow key={s.name} name={s.name} score={s.score} />)}
            </div>
            <StrengthsWeaknesses strengths={["Strong backend fundamentals", "Good API architecture knowledge", "Strong database understanding"]} weaknesses={["Limited discussion of distributed systems", "Could improve container orchestration knowledge"]} />
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-900">Interview summary</p>
              <p className="text-[14px] leading-7 text-slate-600">{r.summary}</p>
            </div>
            <RecommendationCard recommendation="strong_hire" note={r.recommendationNote} />
          </div>
        </article>
      </div>
    </section>
  );
}