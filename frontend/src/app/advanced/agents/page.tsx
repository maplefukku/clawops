"use client";

import { Suspense, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { useAgents } from "@/hooks/useAgents";
import { PageHeader, PageTitle, PageSubtitle, PageActions } from "@/components/ui/Heading";
import { Tabs, TabsList, Tab, TabPanel } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { AgentTable } from "@/components/agents/AgentTable";
import { ConflictsTable } from "@/components/agents/ConflictsTable";

type ViewTab = "inventory" | "risk" | "conflicts";

function isValidView(v: string | null): v is ViewTab {
  return v === "inventory" || v === "risk" || v === "conflicts";
}

export default function AgentsPage() {
  return (
    <Suspense>
      <AgentsPageInner />
    </Suspense>
  );
}

function AgentsPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawView = searchParams.get("view");
  const view: ViewTab = isValidView(rawView) ? rawView : "inventory";

  const { data: agents, isLoading, refetch, isRefetching } = useAgents();

  function handleTabChange(v: string) {
    router.replace(`/advanced/agents?view=${v}`);
  }

  const subtitle = useMemo(() => {
    if (!agents) return null;
    const total = agents.length;
    const configured = agents.filter((a) => a.is_configured).length;
    const stale = agents.filter((a) => a.is_stale).length;
    const conflicted = agents.filter((a) => a.conflict.has).length;
    const parts = [
      `${total} agent${total !== 1 ? "s" : ""}`,
      `${configured} configured`,
      `${stale} stale`,
    ];
    if (conflicted > 0) parts.push(`${conflicted} conflict${conflicted !== 1 ? "s" : ""}`);
    return parts.join(" · ");
  }, [agents]);

  const elevatedCount = useMemo(() => {
    if (!agents) return 0;
    return agents.filter(
      (a) => a.risk_tier === "orange" || a.risk_tier === "red" || a.risk_tier === "black",
    ).length;
  }, [agents]);

  const conflictCount = useMemo(() => {
    if (!agents) return 0;
    return agents.filter((a) => a.conflict.has).length;
  }, [agents]);

  return (
    <div>
      <PageHeader>
        <div>
          <PageTitle>Agents</PageTitle>
          {isLoading ? (
            <Skeleton className="h-4 w-48 rounded mt-2" />
          ) : subtitle ? (
            <PageSubtitle>{subtitle}</PageSubtitle>
          ) : null}
        </div>
        <PageActions>
          <Button
            variant="secondary"
            size="sm"
            loading={isRefetching}
            onClick={() => refetch()}
          >
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
        </PageActions>
      </PageHeader>

      <Tabs value={view} onChange={handleTabChange}>
        <TabsList className="mb-6">
          <Tab value="inventory">Inventory</Tab>
          <Tab value="risk" badge={elevatedCount > 0 ? elevatedCount : undefined}>
            Risk
          </Tab>
          <Tab value="conflicts" badge={conflictCount > 0 ? conflictCount : undefined}>
            Conflicts
          </Tab>
        </TabsList>

        <TabPanel value="inventory">
          <AgentTable
            agents={agents ?? []}
            view="inventory"
            isLoading={isLoading}
          />
        </TabPanel>

        <TabPanel value="risk">
          {view === "risk" && !isLoading && elevatedCount > 0 && (
            <p className="text-[13px] text-amber-700 mb-4">
              {elevatedCount} agent{elevatedCount !== 1 ? "s" : ""} at elevated risk
            </p>
          )}
          <AgentTable
            agents={agents ?? []}
            view="risk"
            isLoading={isLoading}
          />
        </TabPanel>

        <TabPanel value="conflicts">
          <ConflictsTable agents={agents ?? []} isLoading={isLoading} />
        </TabPanel>
      </Tabs>
    </div>
  );
}
