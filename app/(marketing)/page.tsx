import { queryDummyJobs } from "@lib/dummyJobs";
import { requestServerBackend } from "@lib/serverApi";
import HomeSearchBar from "./HomeSearchBar";

async function getTotalRolesCount() {
  const result = await requestServerBackend("/jobs?limit=1&page=1");
  const total = result.ok ? result.body.pagination?.totalItems : 0;

  if (total > 0) {
    return total;
  }

  return queryDummyJobs({ limit: 1, page: 1 }).pagination.totalItems;
}

export default async function Home() {
  const totalCount = await getTotalRolesCount();

  return (
    <section className="site-section flex min-h-[calc(100vh-9rem)] items-center py-14 md:py-20">
      <div className="site-container">
        <div className="mx-auto max-w-3xl text-center">
          <div className="site-border site-panel inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em]">
            <span className="h-1.5 w-1.5 rounded-full bg-(--site-accent)" />
            <span className="site-accent">AI-Powered Career Platform</span>
          </div>

          <h1 className="mt-5 text-4xl font-bold capitalize leading-[1.08] tracking-[-0.03em] sm:text-5xl md:text-6xl">
            Find Work That{" "}
            <span className="site-accent">Fits Your Craft.</span>
          </h1>

          <p className="site-muted mx-auto mt-5 max-w-xl text-sm leading-6 sm:text-base sm:leading-7">
            Discover curated engineering, design, and product roles from growing
            teams—ranked intelligently by your skills with HireNova AI.
          </p>
        </div>

        <HomeSearchBar />

        <div className="site-border mx-auto mt-12 grid max-w-3xl grid-cols-3 divide-x divide-(--site-border) rounded-2xl border py-4 text-center">
          <div className="px-3">
            <p className="text-xl font-bold tracking-tight sm:text-2xl">
              {totalCount}+
            </p>
            <p className="site-muted mt-0.5 text-[11px] font-medium sm:text-xs">
              Active Roles
            </p>
          </div>
          <div className="px-3">
            <p className="text-xl font-bold tracking-tight sm:text-2xl">
              AI Ranked
            </p>
            <p className="site-muted mt-0.5 text-[11px] font-medium sm:text-xs">
              Smart Matching
            </p>
          </div>
          <div className="px-3">
            <p className="text-xl font-bold tracking-tight sm:text-2xl">
              Direct
            </p>
            <p className="site-muted mt-0.5 text-[11px] font-medium sm:text-xs">
              Team Messaging
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
