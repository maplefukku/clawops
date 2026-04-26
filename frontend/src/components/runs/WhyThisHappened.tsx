import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/Card";

export function WhyThisHappened({ summary }: { summary: string }) {
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Why this happened</CardTitle>
      </CardHeader>
      <CardBody>
        <p className="text-[14px] leading-relaxed text-fg-muted">{summary}</p>
      </CardBody>
    </Card>
  );
}
