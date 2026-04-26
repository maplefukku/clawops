import type { ReactNode } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

interface Row {
  label: string;
  value: ReactNode;
  mono?: boolean;
}

interface HealthStatCardProps {
  title: string;
  description?: string;
  rows: Row[];
  className?: string;
}

export function HealthStatCard({ title, description, rows, className }: HealthStatCardProps) {
  return (
    <Card className={className}>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
      </CardHeader>
      <CardBody className="!py-2 !px-4">
        <dl>
          {rows.map((row, i) => (
            <div
              key={i}
              className="flex min-h-7 flex-col gap-1 border-b border-black/[0.05] px-1 py-2 last:border-b-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4 sm:py-1.5"
            >
              <dt className="shrink-0 text-[12px] text-fg-muted sm:pr-4">{row.label}</dt>
              <dd
                className={cn(
                  "min-w-0 text-[13px] text-fg sm:text-right",
                  row.mono && "font-mono tabular-nums",
                )}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </CardBody>
    </Card>
  );
}
