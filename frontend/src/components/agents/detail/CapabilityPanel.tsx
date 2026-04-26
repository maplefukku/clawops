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
          <CardTitle>Capability</CardTitle>
          <CardDescription>
            configured · effective · observed. Highlight escalations and unused privileges.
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
