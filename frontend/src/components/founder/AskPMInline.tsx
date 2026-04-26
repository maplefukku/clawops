"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardBody, Button } from "@/components/ui";

export function AskPMInline() {
  const [prompt, setPrompt] = useState("");
  const router = useRouter();

  function handleSend() {
    const trimmed = prompt.trim();
    if (!trimmed) return;
    router.push(`/pm?prompt=${encodeURIComponent(trimmed)}`);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      handleSend();
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>PMに聞く</CardTitle>
      </CardHeader>
      <CardBody className="space-y-3 px-4 pb-5 pt-3 sm:px-6">
        <textarea
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="公開レビューを午後に移して、Stripeが安全か確認して。"
          className="w-full surface-2 rounded-md px-3 py-2 text-[13px] text-fg placeholder:text-fg-subtle resize-none outline-none border border-[var(--color-border)] focus:border-[var(--color-border-strong)] transition-colors"
        />
        <div className="flex justify-end">
          <Button
            variant="primary"
            size="sm"
            disabled={!prompt.trim()}
            onClick={handleSend}
            className="w-full sm:w-auto"
          >
            送信
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
