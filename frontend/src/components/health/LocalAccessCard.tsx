"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clipboard,
  Copy,
  RefreshCw,
  Terminal,
  Wifi,
  XCircle,
} from "lucide-react";
import {
  Card,
  CardBody,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusPill, type StatusTone } from "@/components/badges/StatusPill";
import { useConfigureLocalAccess, useLocalAccess } from "@/hooks/useLocalAccess";
import { useDataSourceMode } from "@/hooks/useHealth";
import type {
  LocalAccessCheckStatus,
  LocalAccessRuntimeMode,
  LocalAccessUrl,
} from "@/types/local-access";

type DataMode = "mock" | "live" | "fallback";

const DATA_MODE_DETAILS: Record<DataMode, string> = {
  mock: "Vercel / 公開デモデータ。OpenClawランタイムは不要です。",
  live: "エージェント、実行、ヘルス、同期はローカルOpenClawの読み取り専用データです。",
  fallback: "ライブソースを利用できないため、モックのPM OS状態を表示しています。",
};

const DATA_MODE_LABEL: Record<DataMode, string> = {
  mock: "モック",
  live: "ライブ",
  fallback: "フォールバック",
};

const RUNTIME_MODE_LABEL: Record<LocalAccessRuntimeMode, string> = {
  local: "ローカル",
  tailnet: "Tailnet",
  lan: "LAN",
  unknown: "不明",
};

const CHECK_STATUS_LABEL: Record<LocalAccessCheckStatus, string> = {
  ok: "正常",
  warn: "注意",
  error: "エラー",
};

function normalizeDataMode(
  mode: "mock" | "local" | "live" | undefined,
): DataMode {
  if (mode === "mock" || mode === "live") return mode;
  return "fallback";
}

function dataModeTone(mode: DataMode): StatusTone {
  if (mode === "live") return "success";
  if (mode === "fallback") return "warn";
  return "info";
}

function modeTone(mode: LocalAccessRuntimeMode): StatusTone {
  if (mode === "tailnet") return "success";
  if (mode === "lan") return "warn";
  if (mode === "local") return "info";
  return "muted";
}

function checkTone(status: LocalAccessCheckStatus): StatusTone {
  if (status === "ok") return "success";
  if (status === "warn") return "warn";
  return "danger";
}

function CheckIcon({ status }: { status: LocalAccessCheckStatus }) {
  if (status === "ok") return <CheckCircle2 size={14} className="text-emerald-600" />;
  if (status === "warn") return <AlertTriangle size={14} className="text-amber-600" />;
  return <XCircle size={14} className="text-red-600" />;
}

function uniqueUrls(urls: LocalAccessUrl[]) {
  const seen = new Set<string>();
  return urls.filter((item) => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}

function UrlRows({
  urls,
  copiedUrl,
  onCopy,
}: {
  urls: LocalAccessUrl[];
  copiedUrl: string | null;
  onCopy: (url: string) => void;
}) {
  if (urls.length === 0) {
    return (
      <p className="text-[12px] text-fg-muted">
        リモートURLはまだありません。<code className="font-mono">pnpm dev:tailnet</code> を実行してください。
      </p>
    );
  }

  return (
    <div className="divide-y divide-black/[0.06] rounded-md border border-black/[0.08]">
      {urls.map((item) => (
        <div
          key={item.url}
          className="grid gap-2 px-3 py-2 sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:items-center"
        >
          <span className="text-[12px] text-fg-muted">{item.label}</span>
          <span className="min-w-0 break-all font-mono text-[12px] text-fg">
            {item.url}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onCopy(item.url)}
            title={`${item.label}をコピー`}
            className="justify-self-start sm:justify-self-end"
          >
            <Copy size={13} />
            {copiedUrl === item.url ? "コピー済み" : "コピー"}
          </Button>
        </div>
      ))}
    </div>
  );
}

function CommandRow({ label, command }: { label: string; command: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <span className="text-[12px] text-fg-muted">{label}</span>
      <code className="min-w-0 break-all rounded-md bg-black/[0.04] px-2 py-1 font-mono text-[12px] text-fg">
        {command}
      </code>
    </div>
  );
}

function DataModePanel({
  mode,
  isLoading = false,
}: {
  mode: DataMode;
  isLoading?: boolean;
}) {
  const modes = ["mock", "live", "fallback"] as const;

  return (
    <div className="rounded-md border border-black/[0.08] bg-black/[0.02] px-3 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] uppercase text-fg-subtle">データモード</span>
        {modes.map((item) => (
          <StatusPill
            key={item}
            tone={!isLoading && item === mode ? dataModeTone(item) : "muted"}
            dot={!isLoading && item === mode}
          >
            {DATA_MODE_LABEL[item]}
          </StatusPill>
        ))}
      </div>
      <p className="mt-2 text-[12px] leading-5 text-fg-muted">現在: {isLoading ? "データソースを確認中..." : DATA_MODE_DETAILS[mode]}
      </p>
      <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-fg-subtle">
        <span>ライブ対象: エージェント、実行、ヘルス、同期</span>
        <span>PM計画 / 目標 / 受信箱: モックPM OS状態</span>
      </div>
    </div>
  );
}

export function LocalAccessCard() {
  const { data, isLoading, isError, error, refetch, isFetching } = useLocalAccess();
  const { data: rawDataMode, isLoading: isDataModeLoading } = useDataSourceMode();
  const configure = useConfigureLocalAccess();
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const dataMode = normalizeDataMode(rawDataMode);

  async function handleCopy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedUrl(value);
      window.setTimeout(() => setCopiedUrl(null), 1_800);
    } catch {
      setCopiedUrl(null);
    }
  }

  const displayUrls = data
    ? uniqueUrls([...data.configuredUrls, ...data.urls])
    : [];

  return (
    <Card className="mb-6">
      <CardHeader>
        <div>
          <CardTitle>ローカルアクセス</CardTitle>
          <CardDescription>このローカルUIを別デバイスから開くためのTailnet設定。
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data ? (
            <>
              <StatusPill tone={modeTone(data.mode)} dot>
	                {RUNTIME_MODE_LABEL[data.mode]}
              </StatusPill>
              <StatusPill tone={data.tailscale.running ? "success" : "warn"} dot>
                Tailscale {data.tailscale.running ? "実行中" : "オフライン"}
              </StatusPill>
            </>
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => refetch()}
            loading={isFetching}
            title="ローカルアクセス状態を更新"
          >
            <RefreshCw size={13} />更新
          </Button>
        </div>
      </CardHeader>

      <CardBody>
        {isLoading ? (
          <div className="space-y-4">
            <DataModePanel mode={dataMode} isLoading={isDataModeLoading} />
            <div className="space-y-3">
              <Skeleton className="h-8 rounded-md" />
              <Skeleton className="h-24 rounded-md" />
              <Skeleton className="h-16 rounded-md" />
            </div>
          </div>
        ) : isError ? (
          <div className="space-y-4">
            <DataModePanel mode={dataMode} isLoading={isDataModeLoading} />
            <div className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span>{error instanceof Error ? error.message : String(error)}</span>
            </div>
          </div>
        ) : data ? (
          <div className="space-y-5">
            <DataModePanel mode={dataMode} isLoading={isDataModeLoading} />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="min-w-0 space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] uppercase text-fg-subtle">バインド</p>
                    <p className="mt-1 min-w-0 break-all font-mono text-[13px] text-fg">
	                      {data.bindHost ?? "不明"}:{data.port}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase text-fg-subtle">Tailnet IP</p>
                    <p className="mt-1 min-w-0 break-all font-mono text-[13px] text-fg">
                      {data.tailscale.ip4 ?? "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase text-fg-subtle">MagicDNS</p>
                    <p className="mt-1 min-w-0 break-all font-mono text-[13px] text-fg">
                      {data.tailscale.dnsName ?? "-"}
                    </p>
                  </div>
                </div>

                <UrlRows urls={displayUrls} copiedUrl={copiedUrl} onCopy={handleCopy} />

                {configure.isSuccess ? (
                  <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
                    <Clipboard size={14} className="mt-0.5 shrink-0" />
                    <span>
                      Tailnet設定を書き込みました。次で再起動してください{" "}
                      <code className="font-mono">pnpm dev:tailnet</code>。
                    </span>
                  </div>
                ) : null}
                {configure.isError ? (
                  <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    <span>
                      {configure.error instanceof Error
                        ? configure.error.message
                        : String(configure.error)}
                    </span>
                  </div>
                ) : null}
              </div>

              <div className="min-w-0 space-y-4">
                <div className="space-y-2">
                  {data.checks.map((check) => (
                    <div
                      key={check.id}
                      className="flex items-start gap-2 rounded-md border border-black/[0.06] px-3 py-2"
                    >
                      <CheckIcon status={check.status} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-medium text-fg">
                            {check.title}
                          </span>
                          <StatusPill tone={checkTone(check.status)} dot={false}>
	                            {CHECK_STATUS_LABEL[check.status]}
                          </StatusPill>
                        </div>
                        <p className="mt-1 text-[11px] leading-4 text-fg-muted">
                          {check.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 rounded-md border border-black/[0.08] px-3 py-3">
                  <div className="flex items-center gap-2 text-[12px] font-medium text-fg">
                    <Terminal size={14} />ターミナル
                  </div>
                  <CommandRow label="Tailnet" command={data.commands.tailnet} />
                  <CommandRow label="診断" command={data.commands.doctor} />
                </div>

                {data.canConfigure ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => configure.mutate("tailnet")}
                    loading={configure.isPending}
                    className="w-full"
                  >
                    <Wifi size={13} />Tailnetを準備
                  </Button>
                ) : (
                  <p className="text-[11px] leading-4 text-fg-subtle">設定の書き込みは開発中のlocalhostからのみ利用できます。
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
