import Icon from "@components/Icon";
import { requestServerBackend } from "@lib/serverApi";
import Link from "next/link";
import HomeSearchBar from "./HomeSearchBar";

export const dynamic = "force-dynamic";

async function getTotalRolesCount() {
  const result = await requestServerBackend("/jobs?limit=1&page=1");
  return result.ok ? (result.body.pagination?.totalItems ?? 0) : 0;
}

export default async function Home() {
  const totalCount = await getTotalRolesCount();

  return (
    <section className="site-section relative flex min-h-[calc(100vh-9rem)] items-center overflow-hidden py-14 md:py-20">
      {/* Fine Dot Matrix + Radial Fade Mask */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(color-mix(in_srgb,var(--site-muted)_30%,transparent)_1.25px,transparent_1.25px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_78%_70%_at_50%_45%,black_25%,transparent_100%)]"
      />

      {/* Soft Mesh Aurora Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-0 h-96 w-96 rounded-full bg-(--site-accent)/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 top-12 h-80 w-80 rounded-full bg-(--site-secondary-accent)/14 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 h-72 w-[34rem] -translate-x-1/2 rounded-full bg-(--site-accent)/10 blur-3xl"
      />

      <div className="site-container relative z-10">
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

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/jobs"
            className="site-button inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5"
          >
            <span>
              {totalCount > 0
                ? `Browse All ${totalCount}+ Open Jobs`
                : "Browse Open Jobs"}
            </span>
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            href="/jobs?smart_match=1"
            className="site-border site-card inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5 hover:border-(--site-accent) hover:text-(--site-accent)"
          >
            <Icon name="sparkles" />
            <span>Try AI Smart Match</span>
          </Link>
        </div>

        <div className="site-border mx-auto mt-10 grid max-w-3xl grid-cols-3 divide-x divide-(--site-border) rounded-2xl border py-4 text-center">
          <div className="px-3">
            <p className="text-xl font-bold tracking-tight sm:text-2xl">
              {totalCount > 0 ? `${totalCount}+` : "0"}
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
