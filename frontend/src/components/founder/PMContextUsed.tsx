import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import type { ChatMessage } from "@/lib/mock-pm-state";

const KEY_PREFIX_LABEL: Record<string, string> = {
  ミッション: "ミッション",
  根拠: "根拠",
  カレンダー: "カレンダー",
  確信度: "確信度",
  ミッション目標: "ミッション目標",
  Mission: "ミッション",
  Evidence: "根拠",
  Calendar: "カレンダー",
  Confidence: "確信度",
  "Mission goal": "ミッション目標",
};

function splitContextLine(line: string): { key: string | null; value: string } {
  for (const [prefix, label] of Object.entries(KEY_PREFIX_LABEL)) {
    if (line.startsWith(prefix + ":")) {
      return { key: label + ":", value: line.slice(prefix.length + 1).trim() };
    }
  }
  const colonIdx = line.indexOf(":");
  if (colonIdx > 0 && colonIdx < 20) {
    return { key: line.slice(0, colonIdx + 1), value: line.slice(colonIdx + 1).trim() };
  }
  return { key: null, value: line };
}

interface PMContextUsedProps {
  latestPMMessage: ChatMessage | undefined;
}

export function PMContextUsed({ latestPMMessage }: PMContextUsedProps) {
  const contextLines = latestPMMessage?.context_used ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>文脈</CardTitle>
      </CardHeader>
      <CardBody className="py-4">
        {contextLines.length === 0 ? (
          <EmptyState
            title="まだ文脈はありません"
            description="PMが回答すると参照した文脈がここに表示されます。"
            className="py-8"
          />
        ) : (
          <ul className="space-y-2">
            {contextLines.map((line, i) => {
              const { key, value } = splitContextLine(line);
              return (
                <li key={i} className="text-[12px] leading-snug flex gap-1.5">
                  {key ? (
                    <>
                      <span className="text-mono text-fg-subtle shrink-0">{key}</span>
                      <span className="text-fg-muted">{value}</span>
                    </>
                  ) : (
                    <span className="text-fg-muted">{value}</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
