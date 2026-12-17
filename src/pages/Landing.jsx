import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/common/Logo";
import { HeroMockup } from "@/components/landing/HeroMockup";
import { ProductPreview } from "@/components/landing/ProductPreview";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Features } from "@/components/landing/Features";
import { ReportPreview } from "@/components/landing/ReportPreview";
import { UseCases } from "@/components/landing/Closing";
import { useSession } from "@/context/SessionContext";

const LINKS = [["Product", "#product"], ["How it works", "#how-it-works"], ["Reports", "#reports"], ["Use cases", "#use-cases"]];

const PRIMARY_BTN = "bg-orange-400 font-medium text-zinc-950 shadow-lg shadow-orange-500/20 hover:bg-orange-300 hover:text-zinc-950";
const GHOST_BTN = "border-zinc-800 bg-zinc-900/70 text-white hover:bg-zinc-800 hover:text-white";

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
      className="pointer-events-none absolute inset-0 h-full w-full [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
    >
      {CONTOURS.map((d, i) => (
        <path key={i} d={d} className={i % 5 === 3 ? "stroke-orange-400/20" : "stroke-white/[0.08]"} strokeWidth="1.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

function Nav() {
  const { isAuthenticated } = useSession();
  const [open, setOpen] = useState(false);
  return (
    <header className="absolute inset-x-0 top-0 z-30 border-b border-white/5">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center px-6">
        <Link to="/" data-testid="landing-logo"><Logo dark /></Link>
        <nav className="absolute left-1/2 hidden -translate-x-1/2 gap-8 lg:flex">
          {LINKS.map(([l, h]) => (
            <a key={h} href={h} className="text-sm text-zinc-400 transition-colors hover:text-white" data-testid={`landing-nav-${h.slice(1)}`}>{l}</a>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {isAuthenticated ? (
            <Button asChild size="sm" className={PRIMARY_BTN} data-testid="landing-open-app"><Link to="/app">Dashboard</Link></Button>
          ) : (
            <>
              <Link to="/login" className="px-3 text-sm text-zinc-300 hover:text-white" data-testid="landing-login-link">Log in</Link>
              <Button asChild size="sm" className={PRIMARY_BTN} data-testid="landing-signup-button"><Link to="/signup">Start for free</Link></Button>
            </>
          )}
        </div>
        <button className="ml-auto text-zinc-300 lg:hidden" onClick={() => setOpen((o) => !o)} data-testid="landing-mobile-menu" aria-label="Menu" aria-expanded={open}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <div className="mx-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4 lg:hidden">
          {LINKS.map(([l, h]) => <a key={h} href={h} onClick={() => setOpen(false)} className="block py-2 text-sm text-zinc-300">{l}</a>)}
          {isAuthenticated ? (
            <Button asChild size="sm" className={`mt-3 w-full ${PRIMARY_BTN}`}><Link to="/app">Dashboard</Link></Button>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button asChild variant="outline" size="sm" className={GHOST_BTN}><Link to="/login">Log in</Link></Button>
              <Button asChild size="sm" className={PRIMARY_BTN}><Link to="/signup">Start free</Link></Button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

const fade = (d) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.5, ease: [0.22, 1, 0.36, 1] } });

function Hero() {
  const { isAuthenticated } = useSession();
  return (
    <section className="relative overflow-hidden pt-32 lg:pt-40" data-testid="landing-hero">
      <Contours />
      <div className="relative mx-auto max-w-4xl px-6 text-center">
        <motion.p {...fade(0)} className="font-mono text-xs uppercase tracking-[0.2em] text-orange-400">
          ◇ AI interviewing & candidate evaluation
        </motion.p>
        <motion.h1 {...fade(0.06)} className="mt-6 text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl" data-testid="hero-headline">
          Every candidate <span className="text-orange-400">interviewed by AI.</span> Scored skill by skill.
        </motion.h1>
        <motion.p {...fade(0.12)} className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
          Create a structured interview from your role and required skills. Candidates interview with an AI interviewer on camera, and your team receives a detailed report — overall score, per-skill scores, summary, transcript and recording.
        </motion.p>
        <motion.div {...fade(0.18)} className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className={`h-12 px-6 ${PRIMARY_BTN}`} data-testid="hero-create-interview-button">
            <Link to={isAuthenticated ? "/app/interviews/new" : "/signup"}>Create an Interview <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
          <Button asChild size="lg" variant="outline" className={`h-12 px-6 ${GHOST_BTN}`} data-testid="hero-how-it-works-button">
            <a href="#how-it-works">See How It Works</a>
          </Button>
        </motion.div>
        <motion.p {...fade(0.24)} className="mt-8 font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500" data-testid="hero-trust-points">
          Structured interviews · Skill-based evaluation · AI-generated reports
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 32, rotateX: 14 }}
        animate={{ opacity: 1, y: 0, rotateX: 6 }}
        transition={{ delay: 0.25, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformPerspective: 1400, transformOrigin: "top center" }}
        className="relative mx-auto mt-16 max-w-4xl px-4 sm:px-6"
      >
        <div className="absolute inset-x-12 -top-6 h-40 rounded-full bg-orange-500/20 blur-3xl" />
        <div className="relative"><HeroMockup /></div>
      </motion.div>
    </section>
  );
}

const LOOP = ["Create interview", "AI interview", "Recording + transcript", "AI evaluation", "Skill scores", "Candidate report", "Hiring decision"];

function Product() {
  return (
    <section id="product" className="relative scroll-mt-20 px-4 pt-20 sm:px-6">
      <div className="mx-auto max-w-6xl"><ProductPreview /></div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-2 py-14 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500" data-testid="product-loop">
        {LOOP.map((s, i) => (
          <span key={s} className="flex items-center gap-3">
            <span className={i === LOOP.length - 1 ? "text-orange-400" : ""}>{s}</span>
            {i < LOOP.length - 1 && <ArrowRight className="h-3 w-3 text-zinc-700" />}
          </span>
        ))}
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-[#09090B] py-24 lg:py-32" data-testid="final-cta-section">
      <Contours />
      <div className="relative mx-auto max-w-4xl px-6 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-orange-400">◇ Get started</p>
        <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Make every interview count as <span className="text-orange-400">evidence.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-zinc-400">Set up your first structured AI interview in a few minutes and see a full candidate report before your next hiring sync.</p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className={`h-12 px-6 ${PRIMARY_BTN}`} data-testid="final-cta-create-interview">
            <Link to="/signup/organization">Create an Interview <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
          <Button asChild size="lg" variant="outline" className={`h-12 px-6 ${GHOST_BTN}`} data-testid="final-cta-start-free">
            <Link to="/signup">Start for Free</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

const FOOTER_COLS = [
  ["Product", "#product", ["AI interviews", "Skill evaluation", "Reports", "Recordings"]],
  ["Use cases", "#use-cases", ["Organizations", "Individuals", "Engineering hiring"]],
  ["Company", "#product", ["About", "Security", "Contact"]],
];

function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#09090B] py-14">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-10 px-6 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div className="col-span-2 md:col-span-1">
          <Logo dark />
          <p className="mt-4 max-w-xs text-sm text-zinc-500">AI-powered interviewing and candidate evaluation.</p>
        </div>
        {FOOTER_COLS.map(([title, href, items]) => (
          <div key={title}>
            <p className="text-sm font-semibold text-white">{title}</p>
            <ul className="mt-3 space-y-2 text-sm text-zinc-500">
              {items.map((i) => <li key={i}><a href={href} className="transition-colors hover:text-orange-400">{i}</a></li>)}
            </ul>
          </div>
        ))}
      </div>
      <p className="mx-auto mt-12 max-w-7xl px-6 text-xs text-zinc-600">© 2026 Intervia. All rights reserved.</p>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <div className="bg-white" data-testid="landing-page">
      <div className="bg-[#09090B]">
        <Nav />
        <Hero />
        <Product />
      </div>
      <HowItWorks />
      <Features />
      <ReportPreview />
      <UseCases />
      <FinalCta />
      <Footer />
    </div>
  );
}
