import { Card, CardHeader, CardTitle, CardDescription, CardBody } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusPill } from "@/components/badges/StatusPill";

interface PlaceholderPanelProps {
  title: string;
  description?: string;
}

export function PlaceholderPanel({ title, description }: PlaceholderPanelProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <CardTitle>{title}</CardTitle>
            <StatusPill tone="muted" dot={false}>Soon</StatusPill>
          </div>
          {description && (
            <CardDescription>{description}</CardDescription>
          )}
        </div>
      </CardHeader>
      <CardBody>
        <EmptyState
          title="Coming soon"
          description={`${title} panel is not yet implemented.`}
        />
      </CardBody>
    </Card>
  );
}
