import type { Agent } from "@/types/entities";
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from "@/components/ui/Card";
import { CapabilityCompare } from "@/components/agents/CapabilityCompare";

interface CapabilityPanelProps {
  agent: Agent;
}

export function CapabilityPanel({ agent }: CapabilityPanelProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>能力</CardTitle>
          <CardDescription>設定・有効・観測を比較し、権限昇格や未使用権限を強調します。
          </CardDescription>
        </div>
      </CardHeader>
      <CardBody>
        <CapabilityCompare
          configured={agent.configured_tools}
          effective={agent.effective_tools}
          observed={agent.observed_tools}
        />
      </CardBody>
    </Card>
  );
}
