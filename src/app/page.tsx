import DashboardClient from "@/components/DashboardClient";
import { getDashboardPayload, getLivePrice } from "@/lib/providers";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  try {
    const [initialDashboard, initialLive] = await Promise.all([
      getDashboardPayload(false),
      getLivePrice("1m", 240, false),
    ]);

    return (
      <DashboardClient
        initialDashboard={initialDashboard}
        initialLive={initialLive}
      />
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to load initial market feeds";
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] p-6 text-[var(--text-primary)]">
        <div className="max-w-md rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6">
          <h1 className="text-[18px] font-medium">Market data temporarily unavailable</h1>
          <p className="mt-2 text-[14px] text-[var(--text-secondary)]">{message}</p>
          <a
            href="/"
            className="mt-4 inline-flex rounded-lg bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-[#141415]"
          >
            Reload dashboard
          </a>
        </div>
      </main>
    );
  }
}
