import { MobileNav, Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { DataFreshnessBar } from "./DataFreshnessBar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[var(--color-bg)] md:flex">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <MobileNav />
        <DataFreshnessBar />
        <main className="fade-in mx-auto w-full max-w-[1280px] min-w-0 flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
