import { formatRelativeTime, shortId } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";

interface Session {
  session_id: string;
  started_at: string;
  ended_at: string | null;
  runs_count: number;
}

interface SessionsPanelProps {
  sessions: Session[] | undefined;
  isLoading: boolean;
}

export function SessionsPanel({ sessions, isLoading }: SessionsPanelProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Sessions</CardTitle>
      </CardHeader>
      <CardBody className="!px-0 !py-0">
        {isLoading ? (
          <ul className="divide-y divide-black/[0.07]">
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3.5 sm:px-6">
                <Skeleton className="h-3 w-28 rounded" />
                <Skeleton className="h-3 w-16 rounded ml-auto" />
              </li>
            ))}
          </ul>
        ) : !sessions || sessions.length === 0 ? (
          <EmptyState title="No sessions" description="This agent has no recorded sessions yet." />
        ) : (
          <ul className="divide-y divide-black/[0.07]">
            {sessions.map((s) => {
              const running = s.ended_at === null;
              return (
                <li
                  key={s.session_id}
                  className="flex flex-col gap-2 px-4 py-3.5 transition-colors duration-[180ms] hover:bg-black/[0.02] sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-6"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] text-fg-muted">
                      {shortId(s.session_id, 12)}
                    </p>
                    <p className="text-[11px] text-fg-subtle mt-0.5">
                      {formatRelativeTime(s.started_at)} · {s.runs_count} run{s.runs_count !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "text-[11px] shrink-0",
                      running
                        ? "text-indigo-700"
                        : "text-fg-subtle",
                    )}
                  >
                    {running ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-1.5 rounded-full bg-indigo-400 animate-[pulse-soft_1.4s_ease-in-out_infinite]" />
                        running
                      </span>
                    ) : (
                      s.ended_at ? formatRelativeTime(s.ended_at) : "—"
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
