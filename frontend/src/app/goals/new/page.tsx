"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  ClipboardList,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Button, PageHeader, PageSubtitle, PageTitle } from "@/components/ui";
import { useCreateGoal, type CreateGoalInput } from "@/hooks/useFounderHQ";
import { cn } from "@/lib/utils";

const AI_SCOPE = ["research", "spec", "implementation", "qa", "docs"];
const APPROVAL_ACTIONS = [
  "production_deploy",
  "external_send",
  "payment",
  "data_delete",
  "credential_request",
  "budget_overrun",
  "major_scope_change",
  "new_privileged_agent",
];
const QUALITY_CRITERIA = [
  "mobile responsive",
  "basic SEO configured",
  "form submission verified",
  "Lighthouse 90+",
  "review evidence attached",
];

type Preview = {
  title: string;
  deadline: string;
  desiredOutcome: string;
  participants: string;
  aiScope: string[];
  approvals: string[];
  quality: string[];
  constraints: string;
};

export default function NewGoalPage() {
  const router = useRouter();
  const createGoal = useCreateGoal();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const missionPreview = useMemo(
    () => [
      "Clarify success criteria and approval gates",
      "Generate requirement hierarchy",
      "Create mission plan and task contracts",
      "Dispatch low-risk AI work inside the autonomy envelope",
      "Prepare human Inbox decisions for blocked or privileged actions",
    ],
    [],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextPreview = {
      title: String(formData.get("goal") ?? "").trim(),
      deadline: String(formData.get("deadline") ?? "").trim(),
      desiredOutcome: String(formData.get("desired_outcome") ?? "").trim(),
      participants: String(formData.get("participants") ?? "").trim(),
      aiScope: formData.getAll("ai_scope").map(String),
      approvals: formData.getAll("approval_actions").map(String),
      quality: formData.getAll("quality").map(String),
      constraints: String(formData.get("constraints") ?? "").trim(),
    };
    setPreview(nextPreview);

    if (!nextPreview.title) {
      setSubmitError("Goal is required.");
      return;
    }

    const payload: CreateGoalInput = {
      title: nextPreview.title,
      description: buildGoalDescription(nextPreview),
      desired_outcome: nextPreview.desiredOutcome || null,
      target_end_at: toIsoDateTime(nextPreview.deadline),
      success_criteria: nextPreview.quality,
    };

    try {
      setSubmitError(null);
      const created = await createGoal.mutateAsync(payload);
      router.push(`/goals/${created.goal.goal_id}`);
    } catch (error) {
      setSubmitError(errorMessage(error));
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader>
        <div>
          <PageTitle>New goal</PageTitle>
          <PageSubtitle>
            Define intent, participants, permissions, deadline, and quality
            criteria before PM plans.
          </PageSubtitle>
        </div>
        <Link
          href="/goals"
          className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-fg-muted hover:bg-black/[0.04] hover:text-fg"
        >
          <ArrowLeft size={14} aria-hidden />
          Goals
        </Link>
      </PageHeader>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]"
      >
        <div className="space-y-4">
          <FormSection
            icon={ClipboardList}
            title="Goal"
            description="The outcome PM should organize work around."
          >
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
                Goal
              </span>
              <textarea
                name="goal"
                rows={5}
                required
                defaultValue="Launch the paid beta without lowering the quality bar"
                className={fieldClass("min-h-[120px] resize-y py-2")}
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
                  Deadline
                </span>
                <input
                  name="deadline"
                  type="datetime-local"
                  className={fieldClass()}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
                  Desired outcome
                </span>
                <input
                  name="desired_outcome"
                  defaultValue="First 10 paid beta users can safely purchase"
                  className={fieldClass()}
                />
              </label>
            </div>
          </FormSection>

          <FormSection
            icon={Users}
            title="Participants"
            description="Humans and AI agents PM can assign, review with, or escalate to."
          >
            <textarea
              name="participants"
              rows={5}
              defaultValue={`founder: 5h/week, product direction, final approval
writer agent: copy and release notes
dev agent: implementation, no deploy authority
qa agent: review contracts and smoke tests`}
              className={fieldClass("min-h-[116px] resize-y py-2 font-mono text-[12px]")}
            />
          </FormSection>

          <FormSection
            icon={Bot}
            title="AI delegation scope"
            description="Work PM may start or assign without step-by-step human instruction."
          >
            <CheckboxGrid name="ai_scope" options={AI_SCOPE} defaultChecked />
          </FormSection>

          <FormSection
            icon={ShieldCheck}
            title="Human approval required"
            description="Privileged actions that PM must stop and raise to Inbox."
          >
            <CheckboxGrid
              name="approval_actions"
              options={APPROVAL_ACTIONS}
              defaultChecked
            />
          </FormSection>

          <FormSection
            icon={CheckCircle2}
            title="Quality criteria"
            description="The review bar PM should use before accepting deliverables."
          >
            <CheckboxGrid name="quality" options={QUALITY_CRITERIA} defaultChecked />
          </FormSection>

          <FormSection
            icon={Sparkles}
            title="Advanced constraints"
            description="Budget, brand, legal, security, forbidden actions, dependencies, and required formats."
          >
            <textarea
              name="constraints"
              rows={5}
              defaultValue={`Do not show raw logs in primary views.
Production deploy and external send require approval.
Prefer reversible work before interrupting the founder.
No credential access for AI agents.`}
              className={fieldClass("min-h-[116px] resize-y py-2 font-mono text-[12px]")}
            />
          </FormSection>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <section className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
            <p className="text-[13px] font-semibold text-fg">PM plan preview</p>
            <ol className="mt-3 space-y-2">
              {missionPreview.map((item, index) => (
                <li key={item} className="flex gap-2 text-[12.5px] text-fg-muted">
                  <span className="mt-0.5 text-fg-subtle">{index + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
            <Button
              type="submit"
              variant="primary"
              className="mt-4 w-full"
              loading={createGoal.isPending}
            >
              {createGoal.isPending ? "Saving goal" : "Save goal and start plan"}
            </Button>
            {submitError && (
              <p
                role="alert"
                className="mt-3 rounded-md bg-red-50 px-3 py-2 text-[12px] leading-relaxed text-red-700 ring-1 ring-red-200"
              >
                {submitError}
              </p>
            )}
          </section>

          {preview && (
            <section className="surface-2 rounded-lg p-4 ring-1 ring-emerald-400/20">
              <p className="text-[13px] font-semibold text-fg">
                Goal preview
              </p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-fg-muted">
                PM has enough structure to generate requirements, missions,
                task contracts, reviews, and Inbox decisions.
              </p>
              <div className="mt-3 space-y-2 text-[12px]">
                <PreviewRow label="Goal" value={preview.title || "Untitled"} />
                <PreviewRow label="Outcome" value={preview.desiredOutcome || "Not set"} />
                <PreviewRow label="AI scope" value={preview.aiScope.join(", ")} />
                <PreviewRow label="Approvals" value={`${preview.approvals.length} gates`} />
                <PreviewRow label="Quality" value={`${preview.quality.length} checks`} />
              </div>
            </section>
          )}

          <section className="rounded-lg border border-black/[0.08] px-4 py-3">
            <p className="text-[12px] font-medium text-fg-subtle">
              Human control
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-fg-muted">
              PM can plan, assign low-risk work, review outputs, and replan
              locally. It still stops for approval-gated actions.
            </p>
          </section>
        </aside>
      </form>
    </div>
  );
}

function FormSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
      <div className="mb-4 flex items-start gap-3">
        <div className="grid size-8 shrink-0 place-items-center rounded-md bg-black/[0.04] text-fg-muted">
          <Icon size={15} aria-hidden />
        </div>
        <div>
          <h2 className="text-[15px] font-semibold text-fg">{title}</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">
            {description}
          </p>
        </div>
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function CheckboxGrid({
  name,
  options,
  defaultChecked,
}: {
  name: string;
  options: string[];
  defaultChecked?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {options.map((option) => (
        <label
          key={option}
          className="flex min-h-9 items-center gap-2 rounded-md border border-black/[0.08] bg-white px-3 text-[12.5px] text-fg-muted"
        >
          <input
            name={name}
            type="checkbox"
            value={option}
            defaultChecked={defaultChecked}
            className="size-3.5 accent-[var(--color-brand)]"
          />
          <span>{option.replace(/_/g, " ")}</span>
        </label>
      ))}
    </div>
  );
}

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[82px_minmax(0,1fr)] gap-2">
      <span className="text-fg-subtle">{label}</span>
      <span className="truncate text-fg-muted">{value}</span>
    </div>
  );
}

function buildGoalDescription(preview: Preview) {
  return [
    preview.title,
    preview.participants ? `Participants:\n${preview.participants}` : null,
    preview.aiScope.length > 0
      ? `AI delegation scope: ${preview.aiScope.join(", ")}`
      : null,
    preview.approvals.length > 0
      ? `Human approval required: ${preview.approvals.join(", ")}`
      : null,
    preview.constraints ? `Constraints:\n${preview.constraints}` : null,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function toIsoDateTime(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function errorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return `Could not save goal: ${error.message}`;
  }
  return "Could not save goal.";
}

function fieldClass(extra?: string) {
  return cn(
    "w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-[13px] text-fg outline-none placeholder:text-fg-subtle focus:border-[var(--color-border-strong)]",
    "min-h-9",
    extra,
  );
}
