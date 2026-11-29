
import html2pdf from "html2pdf.js";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Copy,
  Radio,
  Clock3,
  Hourglass,
  ChevronDown,
  Download,
  Bot,
  User,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/common/Layout";
import { SkillBar } from "@/components/common/SkillBar";
import { EmptyState } from "@/components/common/States";
import { VideoPlayer,InterviewPlayer } from "@/components/media/VideoPlayer";
import { downloadResume } from "@/components/media/Resume";
import { PipelineSteps } from "./PipelineSteps";
import {
  OverallScore,
  Summary,
  StrengthsWeaknesses,
  RecommendationCard,
} from "./ReportBlocks";
import { formatClock, scoreTone } from "@/lib/format";
import { cn } from "@/lib/utils";
import { formatOffset } from "../media/VideoModal";

const getInterview = (detail = {}) => detail || {};

const getCandidate = (detail = {}) => {
  const interview = getInterview(detail);

  return (
    interview?.interviewcandidate ||
    interview?.candidate ||
    detail?.candidate ||
    {}
  );
};

const getReportRecord = (detail = {}) => {
  const interview = getInterview(detail);

  return (
    interview?.Report ||
    interview?.report ||
    detail?.Report ||
    detail?.report ||
    null
  );
};

const getMessages = (detail = {}) => {
  const interview = getInterview(detail);
  return interview?.Message || [];
};

const getReportContent = (detail = {}) => {
  const reportRecord = getReportRecord(detail);

  if (!reportRecord) return null;

  const content = reportRecord?.content;

  if (!content) return reportRecord;

  if (typeof content === "object") {
    return content;
  }

  if (typeof content === "string") {
    try {
      const parsed = JSON.parse(content);

      return parsed && typeof parsed === "object"
        ? parsed
        : { summary: content };
    } catch {
      return { summary: content };
    }
  }

  return reportRecord;
};

const getSkills = (detail = {}) => {
  const interview = getInterview(detail);
  const report = getReportContent(detail);

  const reportSkills = report?.skills;

  if (Array.isArray(reportSkills) && reportSkills.length) {
    return reportSkills.map((skill) =>
      typeof skill === "string" ? { name: skill } : skill
    );
  }

  return (interview?.skills || []).map((skill) =>
    typeof skill === "string" ? { name: skill } : skill
  );
};

const getCandidateName = (detail = {}) => {
  const candidate = getCandidate(detail);
  const interview = getInterview(detail);

  return (
    candidate?.name ||
    candidate?.fullName ||
    interview?.candidateEmail ||
    "Candidate"
  );
};

const normalizeStatus = (status) =>
  String(status || "").toLowerCase();

const getMessageQuestion = (message = {}) =>
  message?.aiMsg ||
  message?.assistMsg ||
  message?.question ||
  message?.aiMessage ||
  "";

const getMessageAnswer = (message = {}) =>
  message?.userMsg ||
  message?.answer ||
  message?.userMessage ||
  "";

const getMessageTime = (message = {}) => {
  if (!message?.askedAtMs) return "";

  return formatOffset(message.askedAtMs);
};

const LEVEL_STYLES = {
  Excellent: "bg-emerald-50 text-emerald-700",
  Strong: "bg-emerald-50 text-emerald-700",
  Good: "bg-blue-50 text-blue-700",
  Moderate: "bg-amber-50 text-amber-700",
  Weak: "bg-rose-50 text-rose-700",
};

const RECOMMENDATION_STYLES = {
  "Strongly Recommend": "bg-emerald-50 text-emerald-700",
  Recommend: "bg-emerald-50 text-emerald-700",
  Consider: "bg-amber-50 text-amber-700",
  "Do Not Recommend": "bg-rose-50 text-rose-700",
};

const NEUTRAL_STYLE = "bg-slate-100 text-slate-600";

function TabLink({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-xs font-medium text-blue-600 hover:underline"
    >
      {children}
    </button>
  );
}

function BulletList({ title, items = [] }) {
  if (!items.length) return null;

  return (
    <div>
      <p className="text-xs font-semibold text-slate-900">
        {title}
      </p>

      <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-600">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function Badge({ label, styles }) {
  if (!label) return null;

  return (
    <span
      className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${
        styles[label] || NEUTRAL_STYLE
      }`}
    >
      {label}
    </span>
  );
}

function ProgressBar({ value, label }) {
  const width = Math.min(100, Math.max(0, Number(value) || 0));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={width}
      className="h-1.5 overflow-hidden rounded-full bg-slate-100"
    >
      <div
        className="h-full rounded-full bg-slate-900"
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export function NotReady({
  interview = {},
  what = "report",
}) {
  const status = normalizeStatus(interview?.status);

  const candidateName =
    interview?.interviewcandidate?.name ||
    interview?.candidate?.name ||
    interview?.candidateEmail ||
    "The candidate";

  const copy = async () => {
    if (!interview?.id) {
      toast.error("Interview link is unavailable");
      return;
    }

    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/interview/${interview.id}`
      );

      toast.success("Interview link copied");
    } catch {
      toast.error("Could not copy interview link");
    }
  };

  const states = {
    in_progress: {
      icon: Radio,
      title: "Interview in progress",
      description: `${candidateName} is currently taking the interview. The ${what} will appear after the session is processed.`,
    },

    pending: {
      icon: Hourglass,
      title: "Waiting for the candidate",
      description: `The interview has not been completed yet. The ${what} will be available once the session finishes.`,
    },

    expired: {
      icon: Clock3,
      title: "Interview link expired",
      description:
        "The candidate did not start the interview before the link expired.",
    },
  };

  const state = states[status] || {
    icon: Clock3,
    title: "Information unavailable",
    description: `The ${what} is not available yet.`,
  };

  const canOpenInterview =
    Boolean(interview?.id) && status !== "expired";

  return (
    <EmptyState
      icon={state.icon}
      title={state.title}
      description={state.description}
      testId={`not-ready-${status || "unknown"}`}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          {canOpenInterview && (
            <Button asChild size="sm">
              <Link to={`/interview/${interview.id}`}>
                <Video className="mr-1.5 h-3.5 w-3.5" />

                {status === "in_progress"
                  ? "Open interview"
                  : "View interview"}
              </Link>
            </Button>
          )}

          {interview?.id && (
            <Button
              variant="outline"
              size="sm"
              onClick={copy}
            >
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              Copy link
            </Button>
          )}
        </div>
      }
    />
  );
}

const RING_RADIUS = 52;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function ScoreRing({ score }) {
  const hasScore = score != null;

  const value = hasScore
    ? Math.round(
        Math.min(100, Math.max(0, Number(score) || 0))
      )
    : 0;

  return (
    <div
      role="img"
      aria-label={
        hasScore
          ? `Overall score ${value} out of 100`
          : "No overall score"
      }
      className="relative h-32 w-32 shrink-0"
    >
      <svg
        viewBox="0 0 120 120"
        className="h-full w-full -rotate-90"
      >
        <circle
          cx="60"
          cy="60"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="10"
          className="stroke-yellow-100"
        />

        {value > 0 && (
          <circle
            cx="60"
            cy="60"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={
              RING_LENGTH * (1 - value / 100)
            }
            className="stroke-yellow-400"
          />
        )}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold text-yellow-900">
          {hasScore ? value : "—"}
        </span>

        {hasScore && (
          <span className="text-xs text-yellow-700">
            out of 100
          </span>
        )}
      </div>
    </div>
  );
}

function ScoreSummary({
  score,
  level,
  recommendation,
  coverage,
}) {
  const hasScore = score != null && coverage !== 0;

  return (
    <div className="space-y-4" data-testid="score-summary">
      <div className="flex flex-wrap items-center gap-6">
        <ScoreRing score={hasScore ? score : null} />

        <div className="space-y-3">
          {level && (
            <div>
              <p className="mb-1 text-xs text-blue-500">
                Level
              </p>

              <Badge
                label={level}
                styles={LEVEL_STYLES}
              />
            </div>
          )}

          <div>
            <p className="mb-1 text-xs text-blue-500">
              Recommendation
            </p>

            <Badge
              label={recommendation || "Not available"}
              styles={RECOMMENDATION_STYLES}
            />
          </div>
        </div>
      </div>

      {coverage != null && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-blue-500">
            <span>Criteria coverage (by weight)</span>

            <span className="font-medium text-blue-900">
              {coverage}%
            </span>
          </div>

          <BlueBar
            value={coverage}
            label="Criteria coverage"
          />
        </div>
      )}
    </div>
  );
}

function BlueBar({ value, label }) {
  const pct = Math.min(100, Math.max(0, Number(value) || 0));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-full bg-blue-100"
    >
      <motion.div
        className="h-full rounded-full bg-blue-600"
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.7 }}
      />
    </div>
  );
}

function SkillRow({ item }) {
  const assessed =
    item.score != null &&
    item.level !== "Insufficient Evidence";

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-blue-900">
          {item.skill}
        </p>

        <div className="flex shrink-0 items-center gap-2">
          <Badge
            label={item.level}
            styles={LEVEL_STYLES}
          />

          {assessed && (
            <span className="text-sm font-semibold text-blue-700">
              {item.score}
            </span>
          )}
        </div>
      </div>

      {assessed && (
        <BlueBar value={item.score} label={item.skill} />
      )}
    </div>
  );
}

function CriterionRow({ item }) {
  const assessed = item.assessed !== false;

  return (
    <div className="space-y-2 py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-blue-900">
            {item.criterion}
          </p>

          <p className="text-xs text-blue-500">
            {item.description}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-sm font-semibold text-blue-700">
            {assessed
              ? `${item.score} / 100`
              : "Not assessed"}
          </p>

          <Badge
            label={item.level}
            styles={LEVEL_STYLES}
          />
        </div>
      </div>

      {assessed && (
        <BlueBar value={item.score} label={item.criterion} />
      )}

      <p className="text-xs text-blue-500">
        Weight {item.weight}%
        {assessed && ` · Adds ${item.weightedScore} points`}
      </p>

      <details className="text-xs">
        <summary className="cursor-pointer font-medium text-blue-600 hover:text-blue-800">
          Evidence and feedback
        </summary>

        <div className="mt-2 space-y-3 rounded-lg border border-blue-100 bg-blue-50 p-3">
          <p className="text-blue-800">
            {item.evidence}
          </p>

          <BulletList
            title="Strengths"
            items={item.strengths}
          />

          <BulletList
            title="Areas to improve"
            items={item.weaknesses}
          />
        </div>
      </details>
    </div>
  );
}

export function OverviewTab({
  detail = {},
  goTab = () => {},
  context,
  isOrganization,
}) {
  const interview = getInterview(detail);
  const report = getReportContent(detail);

  const organizationView =
    isOrganization ?? context === "organization";

  const criteria = report?.criteria ?? [];

  const topSkills = [...(report?.skills ?? [])]
    .sort(
      (a, b) =>
        (b.score ?? 0) - (a.score ?? 0)
    )
    .slice(0, 4);

  return (
    <div className="space-y-5 text-blue-900">
      <Panel
        title="Hiring pipeline"
        description="Track this interview through the workflow"
        bodyClassName="bg-blue-50 text-blue-700"
      >
        <PipelineSteps status={interview?.status} />
      </Panel>

      {!report ? (
        organizationView && (
          <NotReady
            interview={interview}
            what="report"
          />
        )
      ) : (
        <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
          <div className="space-y-5">
            <Panel
              title="Evaluation"
              description="Candidate evaluation based on the interview"
            >
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-blue-950">
                <ScoreSummary
                  score={
                    report.overallScore ??
                    interview?.score
                  }
                  level={report.overallLevel}
                  recommendation={report.recommendation}
                  coverage={report.criteriaCoverage}
                />
              </div>
            </Panel>

            {criteria.length > 0 && (
              <Panel
                title="Evaluation criteria"
                description="Score and weight for each criterion"
              >
                <div className="divide-y divide-blue-100 rounded-xl border border-blue-100 bg-white px-4">
                  {criteria.map((item) => (
                    <CriterionRow
                      key={item.criterion}
                      item={item}
                    />
                  ))}
                </div>
              </Panel>
            )}
          </div>

          <div className="space-y-5">
            <Panel
              title="Summary"
              actions={
                <TabLink
                  className="text-blue-600 hover:text-blue-800"
                  onClick={() => goTab("report")}
                >
                  Full report
                </TabLink>
              }
            >
              <div className="border-l-4 border-blue-600 bg-blue-50 p-3 text-blue-900">
                <Summary text={report.summary || ""} />
              </div>

              <div className="mt-5">
                <StrengthsWeaknesses
                  strengths={
                    report.strengths?.slice(0, 3) ?? []
                  }
                  weaknesses={
                    report.areasToImprove?.slice(0, 3) ?? []
                  }
                />
              </div>
            </Panel>

            <Panel
              title="Skills"
              actions={
                <TabLink
                  className="text-blue-600 hover:text-blue-800"
                  onClick={() => goTab("skills")}
                >
                  All skills
                </TabLink>
              }
              bodyClassName="space-y-4"
            >
              {topSkills.length ? (
                topSkills.map((item) => (
                  <SkillRow
                    key={item.skill}
                    item={item}
                  />
                ))
              ) : (
                <p className="text-sm text-blue-500">
                  No skills available.
                </p>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}

export function SkillsTab({
  detail = {},
  context,
  isOrganization,
}) {
  const interview = getInterview(detail);
  const report = getReportContent(detail);
  const skills = getSkills(detail);

  const organizationView =
    isOrganization ?? context === "organization";

  const scoredSkills = skills.filter(
    (skill) => skill?.score != null
  );

  const average = scoredSkills.length
    ? Math.round(
        scoredSkills.reduce(
          (total, skill) =>
            total + (Number(skill?.score) || 0),
          0
        ) / scoredSkills.length
      )
    : null;

  return (
    <div className="space-y-5">
      {!report && organizationView && (
        <NotReady
          interview={interview}
          what="skill evaluation"
        />
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_280px]">
        <Panel
          title="Skills"
          description="Skills associated with this interview"
          bodyClassName="space-y-3"
        >
          {skills.length ? (
            skills.map((skill, index) =>
              skill?.score != null ? (
                <SkillBar
                  key={skill?.name || index}
                  {...skill}
                  defaultOpen={index < 2}
                />
              ) : (
                <div
                  key={skill?.name || index}
                  className="rounded-lg border border-slate-200 p-3"
                >
                  <p className="text-sm font-medium text-slate-900">
                    {skill?.name || "Skill"}
                  </p>

                  {skill?.description && (
                    <p className="mt-1 text-sm text-slate-500">
                      {skill.description}
                    </p>
                  )}
                </div>
              )
            )
          ) : (
            <p className="text-sm text-slate-500">
              No skills are available for this interview.
            </p>
          )}
        </Panel>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">
              Overall interview score
            </p>

            <p className="mt-1.5 text-xl font-semibold text-slate-950">
              {interview?.score ??
                report?.overallScore ??
                "—"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">
              Average skill score
            </p>

            <p className="mt-1.5 text-xl font-semibold text-slate-950">
              {average ?? "—"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="mb-3 text-xs text-slate-500">
              Skills distribution
            </p>

            {scoredSkills.length ? (
              <div className="flex h-24 items-end gap-1.5">
                {scoredSkills.map((skill, index) => (
                  <motion.div
                    key={skill?.skill || index}
                    title={`${skill?.skill || "Skill"}: ${skill?.score}`}
                    className={cn(
                      "flex-1 rounded-t",
                      scoreTone(
                        Number(skill?.score) || 0
                      )?.bar
                    )}
                    initial={{ height: 0 }}
                    animate={{
                      height: `${Math.min(
                        100,
                        Math.max(
                          0,
                          Number(skill?.score) || 0
                        )
                      )}%`,
                    }}
                    transition={{ duration: 0.7 }}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Skill scores are not available.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function QA({ item = {}, index = 0 }) {
  const [open, setOpen] = useState(index === 0);

  const question = getMessageQuestion(item);
  const answer = getMessageAnswer(item);
  const time = getMessageTime(item);

  return (
    <div
      className="rounded-xl border border-slate-200 bg-white"
      data-testid={`transcript-item-${item?.id || index}`}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-3 px-5 py-3.5 text-left"
      >
        <span className="font-mono text-xs text-slate-400">
          {index + 1}
        </span>

        <span className="flex-1 truncate text-sm font-medium text-slate-900">
          {question || "Interview message"}
        </span>

        <span className="hidden text-xs text-slate-400 sm:inline">
          {time}
        </span>

        <ChevronDown
          className={cn(
            "h-4 w-4 text-slate-400 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="space-y-4 border-t border-slate-100 px-5 py-4">
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 text-white">
                  <Bot className="h-3.5 w-3.5" />
                </span>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500">
                    AI Interviewer
                  </p>

                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-900">
                    {question || "No AI message available."}
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600">
                  <User className="h-3.5 w-3.5" />
                </span>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500">
                    Candidate
                  </p>

                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                    {answer || "No candidate response available."}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function TranscriptTab({
  detail = {},
  context,
  isOrganization,
}) {
  const interview = getInterview(detail);
  const messages = getMessages(detail);

  const organizationView =
    isOrganization ?? context === "organization";

  if (!messages.length && organizationView) {
    return (
      <NotReady
        interview={interview}
        what="transcript"
      />
    );
  }

  if (!messages.length) {
    return (
      <EmptyState
        icon={Bot}
        title="No transcript available"
        description="Messages will appear here when they are available."
      />
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        {messages.length} messages · ordered by creation time
      </p>

      {[...messages]
        .sort(
          (a, b) =>
            new Date(a?.createdAt || 0).getTime() -
            new Date(b?.createdAt || 0).getTime()
        )
        .map((message, index) => (
          <QA
            key={message?.id || index}
            item={message}
            index={index}
          />
        ))}
    </div>
  );
}



function ReportSection({ title, children }) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-semibold text-slate-900">{title}</h3>
      {children}
    </section>
  );
}

export function ReportTab({ detail = {}, context, isOrganization }) {
  const interview = getInterview(detail);
  const reportRecord = getReportRecord(detail);
  const report = getReportContent(detail);

  const organizationView = isOrganization ?? context === "organization";

  if (!reportRecord && organizationView) {
    return <NotReady interview={interview} what="report" />;
  }

  if (!reportRecord) {
    return (
      <EmptyState
        icon={Download}
        title="No report available"
        description="The interview report has not been generated yet."
      />
    );
  }

  const candidateName = getCandidateName(detail);
  const criteria = report?.criteria ?? [];
  const skills = report?.skills ?? [];

  const hasStructuredReport = Boolean(
    report?.overallScore != null ||
      report?.summary ||
      criteria.length ||
      skills.length
  );

  const exportReport = async () => {
    const element = document.querySelector('[data-testid="full-report"]');

    if (!element) return;

    try {
      const options = {
        margin: [10, 10, 10, 10],
        filename: `interview-report-${interview?.id || "report"}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,
          ignoreElements: (node) => node.classList.contains("pdf-hide"),
        },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        pagebreak: {
          mode: ["css", "legacy"],
          avoid: [".pdf-avoid-break"],
        },
      };

      await html2pdf()
        .set(options)
        .from(element)
        .toPdf()
        .get("pdf")
        .then((pdf) => {
          const totalPages = pdf.internal.getNumberOfPages();

          for (let i = 1; i <= totalPages; i++) {
            pdf.setPage(i);
            pdf.setFontSize(9);
            pdf.setTextColor(120);
            pdf.text(
              `Page ${i} of ${totalPages}`,
              pdf.internal.pageSize.getWidth() - 30,
              pdf.internal.pageSize.getHeight() - 5
            );
          }
        })
        .save();
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast.error("Could not generate report PDF");
    }
  };

  return (
    <article
      className="rounded-xl border border-slate-200 bg-white"
      data-testid="full-report"
    >
      <header className="flex flex-col gap-3 border-b border-slate-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-slate-500">
            Candidate report
          </p>

          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            {candidateName} · {interview?.role || "Role not specified"}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {reportRecord.createdAt
              ? `Created ${new Date(reportRecord.createdAt).toLocaleDateString()}`
              : "Interview evaluation"}
          </p>
        </div>

        <Button
          className="pdf-hide flex gap-2"
          variant="outline"
          size="sm"
          onClick={exportReport}
        >
          <Download className="mr-1.5 inline h-3.5 w-3.5" />
          Export report
        </Button>
      </header>

      {!hasStructuredReport ? (
        <div className="p-6">
          <ReportSection title="Report content">
            <pre className="whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
              {typeof reportRecord.content === "string"
                ? reportRecord.content
                : JSON.stringify(report, null, 2)}
            </pre>
          </ReportSection>
        </div>
      ) : (
        <div className="space-y-8 p-6">
          <div className="pdf-avoid-break">
            <ScoreSummary
              score={report.overallScore ?? interview?.score}
              level={report.overallLevel}
              recommendation={report.recommendation}
              coverage={report.criteriaCoverage}
            />
          </div>

          {report.summary && (
            <div className="pdf-avoid-break">
              <Summary
                text={report.summary}
                generatedAt={reportRecord.createdAt}
              />
            </div>
          )}

          <div className="pdf-avoid-break">
            <StrengthsWeaknesses
              strengths={report.strengths ?? []}
              weaknesses={report.areasToImprove ?? []}
            />
          </div>

          {criteria.length > 0 && (
            <ReportSection title="Evaluation criteria">
              <div className="space-y-3">
                {criteria.map((item) => (
                  <div
                    key={item.criterion}
                    className="pdf-avoid-break rounded-lg border border-slate-200 p-4"
                  >
                    <CriterionRow item={item} expanded />
                  </div>
                ))}
              </div>
            </ReportSection>
          )}

          {skills.length > 0 && (
            <ReportSection title="Skill evaluation">
              <div className="space-y-3">
                {skills.map((item) => (
                  <div
                    key={item.skill}
                    className="pdf-avoid-break rounded-lg border border-slate-200 p-4"
                  >
                    <SkillRow item={item} showDetails />
                  </div>
                ))}
              </div>
            </ReportSection>
          )}
        </div>
      )}
    </article>
  );
}

export function RecordingTab({
  detail = {},
  onOpenVideo = () => {},
  context,
  isOrganization,
}) {
  const interview = getInterview(detail);

  const [duration, setduration] = useState(null);

  const organizationView =
    isOrganization ?? context === "organization";

  const videoKey =
    interview?.videoKey ||
    detail?.videoKey ||
    null;

  const videoUrls =
    interview?.videoUrls ||
    detail?.videoUrls ||
    null;

  const recording = videoUrls?.length
    ? {
        ...interview,
        videoKey,
        status: interview?.status || "Available",
      }
    : null;

  if (!recording) {
    return (
      <div className="space-y-4">
        {organizationView && (
          <NotReady
            interview={interview}
            what="recording"
          />
        )}

        {!organizationView && (
          <EmptyState
            icon={Video}
            title="No recording available"
            description="A playable recording URL has not been provided."
          />
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
      <div className="h-600 space-y-3">
        <InterviewPlayer
          recording={{
            videoUrls: interview.videoUrls,
            status: interview.status,
          }}
          candidateName={getCandidateName(detail)}
          durationMinutes={interview.durationMinutes}
          onExpand={onOpenVideo}
          setduration={setduration}
        />
      </div>

      <div className="space-y-4">
        <Panel
          title="Recording details"
          bodyClassName="space-y-2.5 text-sm"
        >
          {[
            ["Status", recording?.status || "Available"],
            [
              "Duration",
              formatClock(duration) || "—",
            ],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex justify-between gap-3"
            >
              <span className="text-slate-500">
                {label}
              </span>

              <span className="break-words text-right font-medium text-slate-900">
                {value}
              </span>
            </div>
          ))}
        </Panel>
      </div>
    </div>
  );
}

export function InterviewTabContent({
  tab = "overview",
  detail = {},
  context,
  goTab,
  onOpenVideo,
  onOpenResume,
  isOrganization,
}) {
  const props = {
    detail,
    context,
    goTab,
    onOpenVideo,
    onOpenResume,
    isOrganization,
  };

  switch (tab) {
    case "skills":
      return <SkillsTab {...props} />;

    case "transcript":
      return <TranscriptTab {...props} />;

    case "report":
      return <ReportTab {...props} />;

    case "recording":
      return <RecordingTab {...props} />;

    default:
      return <OverviewTab {...props} />;
  }
}

export { downloadResume };
