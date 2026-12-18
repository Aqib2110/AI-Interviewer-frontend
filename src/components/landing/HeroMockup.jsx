import { useEffect, useRef, useState } from "react";
import { Mic, Video, PhoneOff, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { CandidateTile, InterviewerTile } from "@/components/live/Tiles";
import { formatClock } from "@/lib/format";
import { cn } from "@/lib/utils";

const VIDEO_SRC = "/interviewer.mp4";
const VIDEO_POSTER = "/interviewer.jpg";

const QUESTIONS = [
  { skill: "Introduction", text: "Tell me about your backend development experience and the largest system you've owned." },
  { skill: "System Design", text: "How would you design a scalable API for a multi-tenant SaaS platform?" },
  { skill: "PostgreSQL", text: "A query on a 400M-row table has become slow. Walk me through your investigation." },
];

function useLoop() {
  const [q, setQ] = useState(0);
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState("speaking");
  useEffect(() => {
    const text = QUESTIONS[q].text;
    if (phase === "speaking") {
      if (n < text.length) { const t = setTimeout(() => setN(n + 1), 30); return () => clearTimeout(t); }
      const t = setTimeout(() => setPhase("listening"), 700);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => { setQ((q + 1) % QUESTIONS.length); setN(0); setPhase("speaking"); }, 4200);
    return () => clearTimeout(t);
  }, [n, q, phase]);
  return { q, phase, typed: QUESTIONS[q].text.slice(0, n), skill: QUESTIONS[q].skill };
}

const CONTROL = "flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-800 sm:px-4";
const LABEL = "font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500";
const TAG = "absolute top-2 z-10 rounded bg-black/60 px-2 py-0.5 text-[10px] text-white";

function InterviewerPanel({ speaking, typed }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);
  const [noRest, setNoRest] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (speaking) {
      const p = v.play();
      if (p && p.catch) p.catch(() => {});
    } else {
      v.pause();
      v.currentTime = 0;
    }
  }, [speaking, failed]);

  if (failed) {
    return (
      <div className="relative min-w-0">
        <InterviewerTile interviewer={{ name: "Ava", title: "AI Interviewer" }} speaking={speaking} small avatarSize={220} className="aspect-[16/10]" />
        {typed && <p className="absolute inset-x-2 bottom-2 z-10 line-clamp-2 rounded-md bg-black/70 px-2.5 py-1.5 text-center text-[10px] leading-snug text-white">{typed}</p>}
      </div>
    );
  }

  return (
    <div className={cn("relative aspect-[16/10] min-w-0 overflow-hidden rounded-xl border-2 bg-[#0A0E1A] transition-colors", speaking ? "border-blue-500/60" : "border-slate-700")}>
      <video
        ref={ref}
        src={VIDEO_SRC}
        poster={VIDEO_POSTER}
        muted
        loop
        playsInline
        preload="auto"
        onError={() => setFailed(true)}
        className="absolute inset-0 h-full w-full object-contain"
      />
      {!speaking && !noRest && (
        <img
          src={VIDEO_POSTER}
          alt=""
          onError={() => setNoRest(true)}
          className="absolute inset-0 h-full w-full object-contain"
        />
      )}
      <span className={cn(TAG, "left-2 font-mono uppercase tracking-[0.14em]")}>AI Interviewer</span>
      <span className={cn(TAG, "right-2 flex items-center gap-1.5")}>
        {speaking ? (
          <>
            <span className="flex gap-0.5">{[0, 1, 2].map((i) => <span key={i} className="h-1 w-1 animate-pulse rounded-full bg-white" style={{ animationDelay: `${i * 150}ms` }} />)}</span>
            Speaking
          </>
        ) : "Listening"}
      </span>
      {typed && <p className="absolute inset-x-2 bottom-2 z-10 line-clamp-2 rounded-md bg-black/70 px-2.5 py-1.5 text-center text-[10px] leading-snug text-white">{typed}</p>}
    </div>
  );
}

export function HeroMockup() {
  const { q, phase, typed, skill } = useLoop();
  const [sec, setSec] = useState(6);
  useEffect(() => { const t = setInterval(() => setSec((s) => s + 1), 1000); return () => clearInterval(t); }, []);
  const speaking = phase === "speaking";

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-[0_40px_100px_-40px_rgba(0,0,0,0.6)]" data-testid="hero-interview-mockup">
      <div className="flex items-center gap-3 px-4 py-3">
        <Logo />
        <div className="min-w-0 border-l border-slate-200 pl-3">
          <p className="truncate text-[13px] font-semibold text-slate-900">Senior Backend Engineer</p>
          <p className="truncate text-[11px] text-slate-500">Acme · Candidate</p>
        </div>
        <span className="ml-auto flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-1 font-mono text-[10px] font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />LIVE
        </span>
        <span className="rounded-md border border-slate-200 px-2 py-1 font-mono text-[11px] tabular text-slate-700">{formatClock(sec)}</span>
      </div>

      <div className="border-y border-slate-100 px-4 py-2">
        <div className="flex justify-between text-[10px] text-slate-500"><span>Interview progress</span><span className="font-mono">{q + 1}/8</span></div>
        <div className="mt-1 h-0.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600 transition-all duration-500" style={{ width: `${((q + 1) / 8) * 100}%` }} /></div>
      </div>

      <div className="bg-slate-50 p-2 sm:p-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-3">
          <CandidateTile name="Sarah Khan" micOn camOn answering={!speaking} small className="aspect-[16/10]" />
          <InterviewerPanel speaking={speaking} typed={typed} />
        </div>

        <div className="mt-2 grid grid-cols-1 gap-2 sm:mt-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-3">
          <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <p className={LABEL}>Interview status</p>
              <span className="flex items-center gap-1 text-[10px] text-slate-400"><ShieldCheck className="h-3 w-3" />Session active</span>
            </div>
            <p className="mt-2 text-[13px] text-slate-800"><span className="mr-2 text-blue-600">•••</span>{speaking ? "The AI interviewer is speaking…" : "Listening to your answer…"}</p>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">Take your time. The AI interviewer may ask follow-up questions based on your responses.</p>
          </div>
          <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4" data-testid="hero-current-question">
            <p className={cn(LABEL, "flex items-center gap-1.5")}><Sparkles className="h-3 w-3" />Live captions · {skill}</p>
            <p className={cn("mt-2 min-h-[63px] text-[13px] leading-relaxed text-slate-800", speaking && "caret")}>{typed}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 border-t border-slate-200 px-4 py-3">
        <span className="mr-auto hidden text-[11px] text-slate-500 lg:block">Microphone on · Camera on</span>
        <span className={CONTROL}><Mic className="h-3.5 w-3.5" />Mute microphone</span>
        <span className={CONTROL}><Video className="h-3.5 w-3.5" />Turn camera off</span>
        <span className="flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1.5 text-[11px] font-medium text-white sm:px-4"><PhoneOff className="h-3.5 w-3.5" />End interview</span>
        <span className="ml-auto hidden text-[11px] text-slate-400 lg:block">AI-guided interview</span>
      </div>
    </div>
  );
}