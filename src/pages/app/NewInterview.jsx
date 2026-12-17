import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  X,
  Bot,
  Copy,
  Loader2,
  Sparkles,
  Mail,
  Building2,
  Clock,
  FileText,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, Panel } from "@/components/common/Layout";
import { Restricted } from "@/components/common/Restricted";
import { SuccessState } from "@/components/common/States";
import { interviewsService, resumesService } from "@/services";
import { useAsync } from "@/hooks/useAsync";
import { useSession } from "@/context/SessionContext";

const SUGGESTED = [
  "Node.js",
  "PostgreSQL",
  "System Design",
  "Docker",
  "Redis",
  "React",
  "TypeScript",
  "AWS",
  "Kubernetes",
  "Communication",
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INTERVIEW_TYPES = [
  {
    value: "TECHNICAL",
    label: "Technical",
    description:
      "Scenario-based questions on each skill: debugging, trade-offs and real depth.",
    usesSkills: true,
  },
  {
    value: "PROJECT_BASED",
    label: "Project based",
    description:
      "Deep dive into the candidate's real projects: ownership, decisions and results.",
    usesSkills: true,
  },
  {
    value: "BEHAVIORAL",
    label: "Behavioral",
    description:
      "Real past experiences on teamwork, conflict and accountability. No skills quiz.",
    usesSkills: false,
  },
  {
    value: "HR",
    label: "HR",
    description:
      "Motivation, career goals, work style and culture fit. No technical questions.",
    usesSkills: false,
  },
  {
    value: "MIXED",
    label: "Mixed",
    description:
      "Technical, project deep dive and behavioral questions in one interview.",
    usesSkills: true,
  },
];

const EXPERIENCE_LEVELS = [
  {
    value: "ENTRY_LEVEL",
    label: "Entry level",
    description: "Fresher to 1 year. Fundamentals and learning ability.",
  },
  {
    value: "JUNIOR",
    label: "Junior",
    description: "1 to 3 years. Everyday tasks, debugging and code quality.",
  },
  {
    value: "MID_LEVEL",
    label: "Mid level",
    description: "3 to 6 years. Ownership, trade-offs and production issues.",
  },
  {
    value: "SENIOR",
    label: "Senior",
    description: "6+ years. Architecture, scale, leadership and impact.",
  },
];

const MAX_WEIGHT = 50;
const WEIGHT_STEP = 5;
const TOTAL_WEIGHT = 100;
const MAX_SKILLS = 10;
const MIN_DURATION = 5;
const MAX_DURATION = 15;
const RESUME_QUESTION_SHARE = 0.6;

const DEFAULT_CRITERIA = [
  {
    name: "Technical Skills",
    weight: 35,
    description: "Evaluate technical knowledge and required skills.",
  },
  {
    name: "Relevant Projects",
    weight: 25,
    description: "Evaluate project experience and individual contributions.",
  },
  {
    name: "Problem Solving",
    weight: 15,
    description: "Evaluate analytical thinking and problem-solving.",
  },
  {
    name: "Communication",
    weight: 10,
    description: "Evaluate clarity and relevance of responses.",
  },
  {
    name: "Motivation & Role Fit",
    weight: 15,
    description: "Evaluate interest and suitability for the role.",
  },
];

const RESUME_MODES = [
  { id: "none", label: "Role skills only" },
  { id: "deep", label: "Deep-dive" },
];

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const levelLabel = (value) =>
  EXPERIENCE_LEVELS.find((l) => l.value === value)?.label ?? "Not detected";

const parseStored = (value) => {
  if (!value) return null;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }
  return value;
};

const formatDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? String(value)
    : d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const nameList = (items) => [
  ...new Set(
    (Array.isArray(items) ? items : [])
      .map((i) => (typeof i === "string" ? i : i?.name))
      .filter(Boolean)
  ),
];

const toResumeRecord = (row) => {
  const stored = parseStored(row?.resume);
  if (!stored) return null;

  const profile =
    stored.profile ?? (Array.isArray(stored) ? { skills: stored } : stored);

  const estimatedLevel = EXPERIENCE_LEVELS.some(
    (l) => l.value === profile?.estimatedLevel
  )
    ? profile.estimatedLevel
    : null;

  return {
    id: row.id,
    fileName: row.fileName || stored.file?.name || "Resume",
    updatedAt: formatDate(
      row.updatedAt || row.createdAt || stored.file?.processedAt
    ),
    estimatedLevel,
    estimatedLevelLabel: estimatedLevel ? levelLabel(estimatedLevel) : "",
    skills: nameList(profile?.skills),
    projects: nameList(profile?.projects),
  };
};

const resumeCardClass = (active) =>
  `flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
    active
      ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600"
      : "border-blue-100 bg-white hover:bg-blue-50"
  }`;

function SkillsInput({ value, onChange, error }) {
  const [draft, setDraft] = useState("");
  const atLimit = value.length >= MAX_SKILLS;

  const addMany = (raw) => {
    const parts = raw
      .split(/[,\n]/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (!parts.length) return;

    const next = [...value];
    for (const p of parts) {
      if (next.length >= MAX_SKILLS) break;
      if (!next.some((x) => x.toLowerCase() === p.toLowerCase())) next.push(p);
    }
    if (next.length !== value.length) onChange(next);
  };

  const add = (raw) => {
    addMany(raw);
    setDraft("");
  };

  const handleChange = (e) => {
    const v = e.target.value;
    if (/[,\n]/.test(v)) {
      add(v);
      return;
    }
    setDraft(v);
  };

  return (
    <div>
      <div className="flex items-start gap-2">
        <div
          className={`flex min-h-[42px] flex-1 flex-wrap items-center gap-1.5 rounded-md border bg-white px-2 py-1.5 focus-within:ring-2 focus-within:ring-blue-600/20 ${error ? "border-rose-300" : "border-input"}`}
          data-testid="skills-input-wrapper"
        >
          {value.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 py-1 pl-2 pr-1 text-xs font-medium text-white"
              data-testid={`skill-chip-${slug(s)}`}
            >
              {s}
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x !== s))}
                className="rounded p-0.5 hover:bg-white/20"
                aria-label={`Remove ${s}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <input
            value={draft}
            onChange={handleChange}
            onBlur={() => draft.trim() && add(draft)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(draft);
              }
              if (e.key === "Backspace" && !draft && value.length)
                onChange(value.slice(0, -1));
            }}
            enterKeyHint="done"
            autoComplete="off"
            autoCorrect="off"
            disabled={atLimit}
            placeholder={
              atLimit
                ? "Skill limit reached"
                : value.length
                  ? "Add another…"
                  : "Type a skill, then tap Add"
            }
            className="min-w-[140px] flex-1 bg-transparent px-1 py-1 text-sm outline-none disabled:cursor-not-allowed"
            data-testid="skills-input"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => add(draft)}
          disabled={!draft.trim() || atLimit}
          className="h-[42px] shrink-0"
          data-testid="skills-add-button"
        >
          Add
        </Button>
      </div>
      <p className="mt-1.5 text-xs text-slate-500">
        {value.length} / {MAX_SKILLS} skills
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {SUGGESTED.filter((s) => !value.includes(s))
          .slice(0, 7)
          .map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => add(s)}
              disabled={atLimit}
              className="rounded-md border border-dashed border-slate-300 px-2 py-1 text-xs text-slate-600 hover:border-slate-400 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
              data-testid={`skill-suggestion-${slug(s)}`}
            >
              + {s}
            </button>
          ))}
      </div>
    </div>
  );
}

const Field = ({ label, error, hint, children, htmlFor }) => (
  <div className="space-y-1.5">
    <Label htmlFor={htmlFor} className="text-[13px] font-medium text-slate-700">
      {label}
    </Label>
    {children}
    {error ? (
      <p className="text-xs text-rose-600">{error}</p>
    ) : (
      hint && <p className="text-xs text-slate-500">{hint}</p>
    )}
  </div>
);

function RadioCards({
  name,
  value,
  onChange,
  options,
  ariaLabel,
  testIdPrefix,
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="grid gap-2.5 sm:grid-cols-2"
    >
      {options.map((o) => {
        const selected = value === o.value;
        return (
          <label key={o.value} className="block cursor-pointer">
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={selected}
              onChange={() => onChange(o.value)}
              className="peer sr-only"
              data-testid={`${testIdPrefix}-${slug(o.value)}`}
            />
            <div className="h-full rounded-lg border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300 peer-checked:border-slate-900 peer-checked:bg-slate-50 peer-checked:ring-1 peer-checked:ring-slate-900 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600/40">
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${selected ? "border-slate-900" : "border-slate-300"}`}
                >
                  {selected && (
                    <span className="h-2 w-2 rounded-full bg-slate-900" />
                  )}
                </span>
                <span className="text-[13px] font-medium text-slate-900">
                  {o.label}
                </span>
              </div>
              <p className="mt-1.5 pl-6 text-xs leading-relaxed text-slate-500">
                {o.description}
              </p>
            </div>
          </label>
        );
      })}
    </div>
  );
}

function CriteriaWeights({ value, onChange, error }) {
  const total = value.reduce((sum, c) => sum + c.weight, 0);
  const remaining = TOTAL_WEIGHT - total;

  const update = (index, weight) => {
    const allowed = Math.max(0, value[index].weight + remaining);
    const nextWeight = Math.min(weight, allowed);

    onChange(
      value.map((c, i) => (i === index ? { ...c, weight: nextWeight } : c))
    );
  };

  return (
    <div data-testid="criteria-weights">
      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {value.map((c, i) => (
          <div
            key={c.name}
            className="space-y-2.5 p-3.5"
            data-testid={`criterion-${slug(c.name)}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium text-slate-900">
                  {c.name}
                </p>
                <p className="text-xs text-slate-500">{c.description}</p>
              </div>
              <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-900">
                {c.weight}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={MAX_WEIGHT}
              step={WEIGHT_STEP}
              value={c.weight}
              onChange={(e) => update(i, Number(e.target.value))}
              className="w-full cursor-pointer accent-black"
              aria-label={`${c.name} weight`}
              aria-valuetext={`${c.weight}%`}
              data-testid={`criterion-${slug(c.name)}-weight-slider`}
            />
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p
          className={`text-xs ${error && remaining !== 0 ? "text-rose-600" : "text-slate-500"}`}
        >
          {remaining > 0
            ? `${remaining}% left to assign. The total must be 100%.`
            : "All 100% assigned. Lower one criterion to raise another."}
        </p>
        <span
          className={`shrink-0 rounded-md px-3 py-1 text-sm font-semibold ${total === TOTAL_WEIGHT ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}
          data-testid="criteria-total"
        >
          Total {total}%
        </span>
      </div>
    </div>
  );
}

function ResumePanel({
  resumes,
  loading,
  loadError,
  onRetry,
  selectedId,
  onSelect,
  onRemove,
  mode,
  onModeChange,
  focus,
  onToggleFocus,
  error,
}) {
  const selected = resumes.find((r) => r.id === selectedId);
  const selectedProjects = selected?.projects ?? [];

  return (
    <Panel
      title="Resume"
      description="Optional. Pick a saved resume to get questions about your own experience."
      bodyClassName="space-y-4"
    >
      {loading ? (
        <p
          className="flex items-center gap-2 text-sm text-blue-500"
          data-testid="resume-loading"
        >
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading your resumes…
        </p>
      ) : loadError ? (
        <div
          className="flex items-center justify-between gap-3 rounded-lg border border-rose-100 bg-rose-50 p-3"
          data-testid="resume-load-error"
        >
          <p className="text-sm text-rose-700">
            Could not load your resumes.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 text-xs font-medium text-rose-700 underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <div
          role="radiogroup"
          aria-label="Saved resumes"
          className="space-y-2"
          data-testid="resume-list"
        >
          <button
            type="button"
            role="radio"
            aria-checked={!selectedId}
            onClick={() => onSelect(null)}
            className={resumeCardClass(!selectedId)}
            data-testid="resume-none"
          >
            <span className="text-sm font-medium text-blue-900">
              Continue without a resume
            </span>
          </button>

          {resumes.length === 0 && (
            <p className="px-1 text-xs text-blue-500">
              You have no processed resumes yet.
            </p>
          )}

          {resumes.map((r) => (
            <button
              key={r.id}
              type="button"
              role="radio"
              aria-checked={selectedId === r.id}
              onClick={() => onSelect(r.id)}
              className={resumeCardClass(selectedId === r.id)}
              data-testid={`resume-${r.id}`}
            >
              <FileText className="h-5 w-5 shrink-0 text-blue-600" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-blue-900">
                  {r.fileName}
                </span>
                <span className="block text-xs text-blue-500">
                  {r.estimatedLevelLabel || levelLabel(r.estimatedLevel)} ·{" "}
                  {r.skills?.length ?? 0} skills · Updated {r.updatedAt}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div className="space-y-4 border-t border-blue-100 pt-4">
          <div>
            <p className="mb-2 text-xs font-medium text-blue-900">
              How much should the resume matter?
            </p>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-blue-50 p-1">
              {RESUME_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onModeChange(m.id)}
                  className={`rounded-lg px-2 py-2 text-xs font-medium ${
                    mode === m.id
                      ? "bg-blue-600 text-white"
                      : "text-blue-700 hover:bg-blue-100"
                  }`}
                  data-testid={`resume-mode-${m.id}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {mode !== "none" &&
            (selectedProjects.length > 0 ? (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-blue-900">
                  Ask me about
                </p>
                {selectedProjects.map((p) => (
                  <label
                    key={p}
                    className="flex cursor-pointer items-center gap-2 text-sm text-blue-900"
                  >
                    <input
                      type="checkbox"
                      checked={focus.includes(p)}
                      onChange={() => onToggleFocus(p)}
                      className="accent-blue-600"
                    />
                    {p}
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-xs text-blue-500">
                No projects were found in this resume. Questions will use your
                skills and experience.
              </p>
            ))}

          <button
            type="button"
            onClick={() => onRemove(selected.id)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800"
            data-testid="resume-remove"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete this resume
          </button>
        </div>
      )}

      {error && <p className="text-sm text-rose-600">{error}</p>}

      <p className="text-xs text-blue-500">
        Your resume shapes the questions, not your score.
      </p>
    </Panel>
  );
}

function Preview({ form, resume, resumeMode, resumeFocus }) {
  const type = INTERVIEW_TYPES.find((t) => t.value === form.interviewType);
  const level = EXPERIENCE_LEVELS.find((l) => l.value === form.experienceLevel);
  const usesSkills = type?.usesSkills ?? true;

  const planItems = usesSkills
    ? form.skills.slice(0, 4).map((s) => ({
        title: s,
        text: `Scenario and follow-up questions to gather evidence on ${s.toLowerCase()} depth.`,
      }))
    : form.criteria
        .filter((c) => c.weight > 0)
        .slice(0, 4)
        .map((c) => ({ title: c.name, text: c.description }));

  const showResumeNote = !!resume && resumeMode !== "none";
  const totalQuestions = Math.max(2, Math.round(form.durationMinutes / 1.5));
  const resumeQuestions = Math.max(
    1,
    Math.round(totalQuestions * RESUME_QUESTION_SHARE)
  );

  return (
    <div className="sticky top-24 space-y-4" data-testid="interview-preview">
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0B0F17] text-white">
        <div className="border-b border-white/10 px-5 py-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
            Candidate invitation preview
          </p>
          <p className="mt-2 font-display text-lg font-semibold">
            {form.title || "Untitled interview"}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-400">
            <Building2 className="h-3.5 w-3.5" />
            {form.company || "Company"} · {form.role || "Role"}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs text-slate-200">
              {type?.label}
            </span>
            <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs text-slate-200">
              {level?.label}
            </span>
            {showResumeNote && (
              <span className="rounded-md bg-blue-500/20 px-2 py-0.5 text-xs text-blue-200">
                Resume used
              </span>
            )}
          </div>
        </div>
        <div className="space-y-3 px-5 py-4 text-sm">
          <p className="flex items-center gap-2 text-slate-300">
            <Mail className="h-3.5 w-3.5 text-slate-500" />
            {form.candidateEmail || "candidate@email.com"}
          </p>
          <p className="flex items-center gap-2 text-slate-300">
            <Clock className="h-3.5 w-3.5 text-slate-500" />~
            {form.durationMinutes}{" "}
            {form.durationMinutes === 1 ? "minute" : "minutes"} · camera &
            microphone
          </p>
          <p className="line-clamp-3 text-slate-400">
            {form.description ||
              "Add a description so the AI interviewer understands the role's context."}
          </p>
        </div>
      </div>

      {showResumeNote && (
        <div
          className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs text-blue-700"
          data-testid="resume-preview-note"
        >
          <p className="mb-1 flex items-center gap-1.5 font-semibold text-blue-900">
            <FileText className="h-3.5 w-3.5" />
            Resume in this interview
          </p>
          <p>
            About {resumeQuestions} of {totalQuestions} questions will be about
            your experience
            {resumeFocus.length > 0 &&
              `: ${resumeFocus.slice(0, 2).join(", ")}`}
            . Every selected skill is still covered.
          </p>
        </div>
      )}

      <Panel
        title="What the AI interviewer will cover"
        bodyClassName="space-y-2.5"
      >
        {planItems.length === 0 && (
          <p className="text-sm text-slate-500">
            {usesSkills
              ? "Add required skills to see the interview plan."
              : "Give at least one criterion a weight to see the interview plan."}
          </p>
        )}
        {planItems.map((item, i) => (
          <div
            key={item.title}
            className="flex gap-3 rounded-lg border border-slate-100 bg-slate-50/60 p-3"
          >
            <Bot className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Block {i + 1} · {item.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{item.text}</p>
            </div>
          </div>
        ))}
        {planItems.length > 0 && (
          <p className="flex items-center gap-1.5 pt-1 text-xs text-slate-500">
            <Sparkles className="h-3 w-3 text-blue-600" />
            {usesSkills
              ? "Each skill receives its own 0–100 score in the report."
              : "Scores are weighted by your evaluation criteria."}
          </p>
        )}
      </Panel>
    </div>
  );
}

export default function NewInterviewPage() {
  const { context, user, orgId, orgName } = useSession();
  const navigate = useNavigate();
  const isOrg = context === "organization";
  const showResume = !isOrg;

  const {
    data,
    loading: resumesLoading,
    error: resumesError,
    reload: reloadResumes,
  } = useAsync(
    () =>
      showResume
        ? resumesService.getResumes(user.token)
        : Promise.resolve(null),
    [user.token]
  );

  const [form, setForm] = useState({
    title: "",
    role: "",
    company: orgName || "",
    description: "",
    interviewType: "MIXED",
    experienceLevel: "MID_LEVEL",
    skills: ["Node.js", "PostgreSQL"],
    criteria: DEFAULT_CRITERIA,
    candidateEmail: orgId ? "" : user.email,
    candidateName: "",
    durationMinutes: MAX_DURATION,
    resumeMode: "none",
    resumeFocus: [],
  });
  const [created, setCreated] = useState(null);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");

  const { resumeMode, resumeFocus } = form;
  const [resumeId, setResumeId] = useState(null);
  const [editLevel, setEditLevel] = useState(false);
  const [titleTouched, setTitleTouched] = useState(false);

  const resumes = useMemo(() => {
    if (!showResume) return [];
    const rows = Array.isArray(data) ? data : data?.resume;
    if (!Array.isArray(rows)) return [];
    return rows
      .filter((r) => r?.status == null || r.status === "PROCESSED")
      .map(toResumeRecord)
      .filter(Boolean);
  }, [data, showResume]);

  const resume = showResume
    ? resumes.find((r) => r.id === resumeId)
    : undefined;
  const usingResume = !!resume && resumeMode !== "none";

  const usesSkills =
    INTERVIEW_TYPES.find((t) => t.value === form.interviewType)?.usesSkills ??
    true;

  const set = (k) => (e) =>
    setForm((f) => ({
      ...f,
      [k]: e?.target ? e.target.value : e,
    }));

  const changeType = (next) => {
    setForm((f) => ({ ...f, interviewType: next }));
    setErrors((e) => ({ ...e, skills: undefined, criteria: undefined }));
  };

  useEffect(() => {
    if (!isOrg && !titleTouched && form.role.trim() && form.company.trim()) {
      setForm((f) => ({
        ...f,
        title: `${f.role.trim()}, ${f.company.trim()}`,
      }));
    }
  }, [isOrg, titleTouched, form.role, form.company]);

  useEffect(() => {
    if (resumeId && !resumes.some((r) => r.id === resumeId)) {
      setResumeId(null);
      setForm((f) => ({ ...f, resumeMode: "none", resumeFocus: [] }));
      setEditLevel(false);
    }
  }, [resumes, resumeId]);

  const selectResume = (id) => {
    setResumeId(id);
    setEditLevel(false);
    setErrors((e) => ({ ...e, resume: undefined }));

    if (!id) {
      setForm((f) => ({ ...f, resumeMode: "none", resumeFocus: [] }));
      return;
    }

    const r = resumes.find((x) => x.id === id);
    if (!r) return;

    setForm((f) => ({
      ...f,
      resumeMode: "deep",
      resumeFocus: r.projects ?? [],
      ...(r.estimatedLevel && { experienceLevel: r.estimatedLevel }),
    }));
  };

  const removeResume = async (id) => {
    try {
      await resumesService.deleteResume(id, user.token);
      if (resumeId === id) selectResume(null);
      toast.success("Resume deleted");
      reloadResumes();
    } catch (err) {
      toast.error(err?.message || "Could not delete the resume.");
    }
  };

  const changeResumeMode = (next) => {
    setForm((f) => ({ ...f, resumeMode: next }));
    setErrors((e) => ({ ...e, resume: undefined }));
  };

  const toggleFocus = (p) => {
    setErrors((e) => ({ ...e, resume: undefined }));
    setForm((f) => ({
      ...f,
      resumeFocus: f.resumeFocus.includes(p)
        ? f.resumeFocus.filter((x) => x !== p)
        : [...f.resumeFocus, p],
    }));
  };

  const addResumeSkill = (s) => {
    if (form.skills.length >= MAX_SKILLS) return;
    set("skills")([...form.skills, s]);
  };

  const resumeSkillSuggestions = resume
    ? (resume.skills ?? []).filter(
        (s) => !form.skills.some((x) => x.toLowerCase() === s.toLowerCase())
      )
    : [];

  const submit = async (e) => {
    e.preventDefault();

    const err = {};

    if (!form.title.trim()) {
      err.title = "Give the interview a title.";
    }

    if (!form.role.trim()) {
      err.role = "Which role is this interview for?";
    }

    if (!form.company.trim()) {
      err.company = "Company name is required.";
    }

    if (usesSkills && form.skills.length < 2) {
      err.skills = "Add at least two skills to evaluate.";
    }

    const totalWeight = form.criteria.reduce((sum, c) => sum + c.weight, 0);
    if (totalWeight !== TOTAL_WEIGHT) {
      err.criteria = `Weights must add up to 100% (currently ${totalWeight}%).`;
    }

    if (!EMAIL.test(form.candidateEmail)) {
      err.candidateEmail = "Enter a valid email address.";
    }

    if (
      !Number.isInteger(form.durationMinutes) ||
      form.durationMinutes < MIN_DURATION ||
      form.durationMinutes > MAX_DURATION
    ) {
      err.durationMinutes = `Duration must be between ${MIN_DURATION} and ${MAX_DURATION} minutes.`;
    }

    if (
      usingResume &&
      (resume.projects?.length ?? 0) > 0 &&
      resumeFocus.length === 0
    ) {
      err.resume =
        "Pick at least one project to ask about, or switch to Role skills only.";
    }

    setErrors(err);

    if (Object.keys(err).length) return;

    try {
      setStatus("loading");

      const iv = await interviewsService.create(
        {
          ...form,
          skills: usesSkills ? form.skills : [],
          criteria: form.criteria
            .filter((c) => c.weight > 0)
            .map(({ name, weight, description }) => ({
              name,
              weight,
              description,
            })),
          durationMinutes: Math.min(
            MAX_DURATION,
            Math.max(MIN_DURATION, Number(form.durationMinutes))
          ),
          resumeMode: usingResume ? resumeMode : "none",
          resumeFocus: usingResume ? resumeFocus : [],
        },
        context
      );
      setCreated(iv?.interview);
      setStatus("success");

      toast.success("Interview created", {
        description: `Invitation sent to ${form.candidateEmail}`,
      });
    } catch (error) {
      setStatus("idle");

      toast.error(
        error?.message || "Failed to create interview. Please try again."
      );
    }
  };

  if (status === "success") {
    return (
      <div
        className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white"
        data-testid="new-interview-success"
      >
        <SuccessState
          title="Interview created"
          description={`${form?.title} is ready. We've emailed the interview link to ${
            form.candidateEmail
          }.`}
        >
          <Button
            variant="outline"
            onClick={() => {
              const link = `https://ai-intervia.vercel.app/interview/${created?.slug}`;

              navigator.clipboard?.writeText(link);
              toast.success("Link copied");
            }}
            data-testid="copy-new-interview-link"
          >
            <Copy className="mr-1.5 h-4 w-4" />
            Copy link
          </Button>

          <Button
            onClick={() => navigate(`/app/interviews/${created?.slug}`)}
            data-testid="view-new-interview-button"
          >
            View interview
          </Button>
        </SuccessState>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={orgName || "Personal"}
        title="New interview"
        description="Define the role, interview style and evaluation criteria. The AI interviewer structures every question around them."
      />
{/* xl:grid-cols-[1fr_380px] */}
      <form
        onSubmit={submit}
        className="grid gap-6 "
        noValidate
        data-testid="new-interview-form"
      >
        <div className="space-y-6">
          <Panel
            title="Role"
            description="What the candidate is interviewing for"
            bodyClassName="grid gap-5 md:grid-cols-2"
          >
            <div className="md:col-span-2">
              <Field
                label="Interview title"
                error={errors.title}
                htmlFor="title"
              >
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => {
                    setTitleTouched(true);
                    set("title")(e);
                  }}
                  placeholder="Senior Backend Engineer — Platform"
                  data-testid="new-interview-title-input"
                />
              </Field>
            </div>

            <Field label="Role" error={errors.role} htmlFor="role">
              <Input
                id="role"
                value={form.role}
                onChange={set("role")}
                placeholder="Senior Backend Engineer"
                data-testid="new-interview-role-input"
              />
            </Field>

            <Field
              label="Company name"
              error={errors.company}
              htmlFor="company"
            >
              <Input
                id="company"
                value={form.company}
                onChange={set("company")}
                data-testid="new-interview-company-input"
              />
            </Field>

            <div className="md:col-span-2">
              <Field
                label={isOrg ? "Description" : "Job description (optional)"}
                hint="Context helps the AI ask realistic, role-specific questions."
                htmlFor="desc"
              >
                <Textarea
                  id="desc"
                  rows={4}
                  value={form.description}
                  onChange={set("description")}
                  placeholder="Own core services for our multi-tenant platform. Focus on API design, data modelling and reliability."
                  data-testid="new-interview-description-input"
                />
              </Field>
            </div>
          </Panel>

          {showResume && (
            <ResumePanel
              resumes={resumes}
              loading={resumesLoading}
              loadError={!!resumesError}
              onRetry={reloadResumes}
              selectedId={resumeId}
              onSelect={selectResume}
              onRemove={removeResume}
              mode={resumeMode}
              onModeChange={changeResumeMode}
              focus={resumeFocus}
              onToggleFocus={toggleFocus}
              error={errors.resume}
            />
          )}

          <Panel
            title="Interview type"
            description="Choose how the AI interviewer should run the conversation"
          >
            <RadioCards
              name="interviewType"
              ariaLabel="Interview type"
              value={form.interviewType}
              onChange={changeType}
              options={INTERVIEW_TYPES}
              testIdPrefix="interview-type"
            />
          </Panel>

          <Panel
            title="Experience level"
            description="Sets the difficulty and the kind of questions the AI asks"
          >
            {usingResume && resume.estimatedLevel && !editLevel ? (
              <div
                className="flex items-center justify-between gap-3 rounded-lg border border-blue-100 bg-blue-50 p-3"
                data-testid="experience-level-detected"
              >
                <p className="text-sm text-blue-900">
                  Detected from your resume:{" "}
                  <strong>
                    {resume.estimatedLevelLabel ||
                      levelLabel(resume.estimatedLevel)}
                  </strong>
                </p>
                <button
                  type="button"
                  onClick={() => setEditLevel(true)}
                  className="shrink-0 text-xs font-medium text-blue-600 hover:text-blue-800"
                >
                  Change
                </button>
              </div>
            ) : (
              <RadioCards
                name="experienceLevel"
                ariaLabel="Experience level"
                value={form.experienceLevel}
                onChange={set("experienceLevel")}
                options={EXPERIENCE_LEVELS}
                testIdPrefix="experience-level"
              />
            )}
          </Panel>

          {usesSkills && (
            <Panel
              title="Required skills"
              description="Each skill is evaluated and scored individually"
            >
              <Field label="Skills" error={errors.skills}>
                <SkillsInput
                  value={form.skills}
                  onChange={set("skills")}
                  error={errors.skills}
                />
              </Field>

              {showResume &&
                resumeSkillSuggestions.length > 0 &&
                form.skills.length < MAX_SKILLS && (
                  <div
                    className="mt-3 flex flex-wrap items-center gap-1.5"
                    data-testid="resume-skill-suggestions"
                  >
                    <span className="text-xs text-blue-500">
                      From your resume
                    </span>
                    {resumeSkillSuggestions.slice(0, 8).map((s) => (
                      <button
                        type="button"
                        key={s}
                        onClick={() => addResumeSkill(s)}
                        className="rounded-md border border-blue-200 px-2 py-0.5 text-xs text-blue-700 hover:bg-blue-50"
                        data-testid={`resume-skill-${slug(s)}`}
                      >
                        + {s}
                      </button>
                    ))}
                  </div>
                )}
            </Panel>
          )}

          <Panel
            title="Evaluation criteria"
            description="Select how much each criterion counts toward the final result"
          >
            <CriteriaWeights
              value={form.criteria}
              onChange={set("criteria")}
              error={errors.criteria}
            />
          </Panel>

          <Panel
            title="Interview duration"
            description="Choose how long the AI interview should last."
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="duration"
                  className="text-sm font-medium text-slate-700"
                >
                  Duration
                </label>

                <span className="rounded-md bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-900">
                  {form.durationMinutes}{" "}
                  {form.durationMinutes === 1 ? "minute" : "minutes"}
                </span>
              </div>

              <input
                id="duration"
                type="range"
                min={MIN_DURATION}
                max={MAX_DURATION}
                step={1}
                value={form.durationMinutes}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    durationMinutes: Number(e.target.value),
                  }))
                }
                className="w-full cursor-pointer accent-black"
                aria-label="Interview duration in minutes"
                data-testid="interview-duration-slider"
              />

              {errors.durationMinutes && (
                <p className="text-sm text-red-600">
                  {errors.durationMinutes}
                </p>
              )}

              <p className="text-sm text-slate-500">
                Select between {MIN_DURATION} and {MAX_DURATION} minutes. The
                interview cannot exceed {MAX_DURATION} minutes.
              </p>
            </div>
          </Panel>

          {isOrg && (
            <Panel
              title="Candidate"
              description="We'll email a private interview link"
              bodyClassName="grid gap-5 md:grid-cols-2"
            >
              <Field
                label="Candidate email"
                error={errors.candidateEmail}
                htmlFor="email"
              >
                <Input
                  id="email"
                  type="email"
                  value={form.candidateEmail}
                  onChange={set("candidateEmail")}
                  placeholder="name@email.com"
                  data-testid="new-interview-candidate-email-input"
                />
              </Field>

              <Field label="Candidate name (optional)" htmlFor="cname">
                <Input
                  id="cname"
                  value={form.candidateName}
                  onChange={set("candidateName")}
                  placeholder="Jordan Lee"
                  data-testid="new-interview-candidate-name-input"
                />
              </Field>
            </Panel>
          )}

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" asChild>
              <Link to="/app/interviews">Cancel</Link>
            </Button>

            <Button
              type="submit"
              disabled={status === "loading"}
              data-testid="new-interview-submit-button"
            >
              {status === "loading" ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating…
                </>
              ) : isOrg ? (
                "Create & send interview"
              ) : (
                "Create interview"
              )}
            </Button>
          </div>
        </div>

        <Preview
          form={form}
          resume={resume}
          resumeMode={resumeMode}
          resumeFocus={resumeFocus}
        />
      </form>
    </>
  );
}