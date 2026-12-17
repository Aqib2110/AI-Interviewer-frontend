import { Link } from "react-router-dom";
import { ArrowRight, Building2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/common/Logo";
import { RoleBadge } from "@/components/common/Badges";

const CASES = [
  {
    icon: Building2, key: "organization", label: "For organizations", title: "Run consistent first-round interviews across every role.",
    points: ["Workspaces per team or hiring campaign", "Shared candidate reports and recordings", "Role-based access for your hiring team"],
    extra: <div className="mt-6 flex flex-wrap gap-2">{["ADMIN", "HR", "VIEWER"].map((r) => <RoleBadge key={r} role={r} />)}</div>,
    cta: "Create an organization",
  },
  {
    icon: User, key: "individual", label: "For individuals", title: "Practice the interview before the interview.",
    points: ["Create interviews for the roles you're targeting", "Upload your resume to get tailored questions", "Review scores, feedback and your history"],
    cta: "Start a personal account",
  },
];

export function UseCases() {
  return (
    <section id="use-cases" className="scroll-mt-20 bg-white py-24 lg:py-32" data-testid="use-cases-section">
      <div className="mx-auto max-w-7xl px-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-blue-700">Who it's for</p>
        <h2 className="mt-3 max-w-2xl text-3xl font-semibold text-slate-950 sm:text-4xl">Built for hiring teams. Useful for candidates too.</h2>
        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          {CASES.map((c) => (
            <article key={c.key} className="flex flex-col rounded-2xl border border-slate-200 p-8" data-testid={`use-case-${c.key}`}>
              <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-500"><c.icon className="h-4 w-4" />{c.label}</span>
              <h3 className="mt-5 text-2xl font-semibold text-slate-950">{c.title}</h3>
              <ul className="mt-6 space-y-2.5 text-[15px] text-slate-600">{c.points.map((p) => <li key={p} className="flex gap-3"><span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-slate-900" />{p}</li>)}</ul>
              {c.extra}
              <Link to={`/signup/${c.key}`} className="mt-auto inline-flex items-center gap-1.5 pt-8 text-sm font-semibold text-slate-900 hover:underline" data-testid={`use-case-${c.key}-cta`}>{c.cta}<ArrowRight className="h-4 w-4" /></Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}


