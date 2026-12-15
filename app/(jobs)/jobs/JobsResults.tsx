"use client";

import Icon from "@components/Icon";
import SkeletonBlock from "@components/Skeleton";
import { useAuth } from "@components/auth/AuthProvider";
import { requestJson } from "@lib/clientApi";
import { formatSalary } from "@lib/jobDisplay";
import { getApiMessage } from "@lib/ui";
import { toSearchParams } from "@lib/url";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import JobPreviewPane from "./JobPreviewPane";

function getErrorMessage(response) {
  return getApiMessage(response, "Unable to load jobs right now.");
}

function buildRecommendedPath(query) {
  const params = toSearchParams(query);
  return `/jobs/smart-match/recommendations?${params.toString()}`;
}

function ListItemSkeleton() {
  return (
    <div className="site-border site-card rounded-xl border p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <SkeletonBlock className="h-4 w-3/4" />
          <SkeletonBlock className="h-3.5 w-1/3" />
          <SkeletonBlock className="h-3 w-1/2" />
        </div>
        <SkeletonBlock className="h-7 w-7 shrink-0 rounded-md" />
      </div>
    </div>
  );
}

export default function JobsResults({
  initialJobs,
  initialPagination,
  initialBody,
  initialOk,
  query,
  useSmartMatch,
  isRefreshing = false,
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
  onClearAll,
  onSelectSmartMatch,
}) {
  const router = useRouter();
  const { isAuthenticated, status, user } = useAuth();
  const loadMoreRef = useRef(null);
  const stableQuery = useMemo(() => JSON.stringify(query), [query]);
  const requestPage = Number(query.page) || 1;
  const requestLimit = Number(query.limit) || 10;
  const [recommendationState, setRecommendationState] = useState(null);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [savedIds, setSavedIds] = useState({});
  const [appliedIds, setAppliedIds] = useState({});

  const shouldUseSmartMatch =
    useSmartMatch && status === "authenticated" && isAuthenticated;
  const isRecommendationLoading =
    shouldUseSmartMatch && recommendationState?.key !== stableQuery;
  const isLoading = isRefreshing || isRecommendationLoading;
  const activeState =
    shouldUseSmartMatch && recommendationState?.key === stableQuery
      ? recommendationState
      : {
          jobs: shouldUseSmartMatch ? [] : initialJobs,
          pagination: initialPagination,
          body: initialBody,
          isOk: initialOk,
        };
  const { body, isOk, jobs } = activeState;
  const canLoadMore = !shouldUseSmartMatch && hasMore && isOk;

  // Automatically default to the top job whenever jobs load or change
  const selectedJob =
    jobs.find((item) => (item.id ?? item._id) === selectedJobId) ??
    jobs[0] ??
    null;
  const activeSelectedId = selectedJob?.id ?? selectedJob?._id ?? "";

  useEffect(() => {
    if (!isAuthenticated || user?.role !== "jobseeker") {
      return undefined;
    }

    let ignore = false;

    async function hydrateJobseekerState() {
      const [savedResult, appliedResult] = await Promise.allSettled([
        requestJson("/saved-jobs", { cache: "no-store" }),
        requestJson("/applications/me", { cache: "no-store" }),
      ]);

      if (ignore) {
        return;
      }

      if (savedResult.status === "fulfilled") {
        const nextSaved = {};
        for (const item of savedResult.value?.data ?? []) {
          const id = item?.job?.id ?? item?.job?._id ?? item?.job ?? item?.id;
          if (id) {
            nextSaved[String(id)] = true;
          }
        }
        setSavedIds(nextSaved);
      }

      if (appliedResult.status === "fulfilled") {
        const nextApplied = {};
        for (const item of appliedResult.value?.data ?? []) {
          const id = item?.job?.id ?? item?.job?._id ?? item?.job;
          if (id) {
            nextApplied[String(id)] = true;
          }
        }
        setAppliedIds(nextApplied);
      }
    }

    void hydrateJobseekerState();
    return () => {
      ignore = true;
    };
  }, [isAuthenticated, user?.role]);

  useEffect(() => {
    if (!shouldUseSmartMatch) {
      return;
    }

    let ignore = false;

    async function loadRecommendations() {
      try {
        const nextBody = await requestJson(
          buildRecommendedPath(query),
          {},
          "Unable to load Smart Match jobs.",
        );

        if (ignore) {
          return;
        }

        setRecommendationState({
          key: stableQuery,
          jobs: nextBody.data ?? [],
          pagination: nextBody.pagination,
          body: nextBody,
          recommendation: nextBody.recommendation ?? null,
          isOk: true,
        });
      } catch (caughtError) {
        if (ignore) {
          return;
        }
        setRecommendationState({
          key: stableQuery,
          jobs: [],
          pagination: {
            page: requestPage,
            limit: requestLimit,
            totalItems: 0,
            totalPage: 0,
          },
          recommendation: null,
          isOk: false,
          body: {
            message:
              caughtError instanceof Error
                ? caughtError.message
                : "Unable to load Smart Match jobs.",
          },
        });
      }
    }

    void loadRecommendations();

    return () => {
      ignore = true;
    };
  }, [
    initialJobs,
    initialPagination,
    query,
    requestLimit,
    requestPage,
    shouldUseSmartMatch,
    stableQuery,
  ]);

  useEffect(() => {
    const target = loadMoreRef.current;

    if (!target || !canLoadMore || isLoading || isLoadingMore || !onLoadMore) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: "240px" },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [canLoadMore, isLoading, isLoadingMore, onLoadMore]);

  function handleSelectJob(jobId) {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      router.push(`/jobs/${jobId}`);
      return;
    }
    setSelectedJobId(jobId);
  }

  async function handleToggleSave(jobId) {
    if (!jobId) {
      return;
    }

    const wasSaved = Boolean(savedIds[jobId]);
    setSavedIds((prev) => ({ ...prev, [jobId]: !wasSaved }));

    if (isAuthenticated) {
      try {
        await requestJson(
          `/jobs/${jobId}/save`,
          { method: wasSaved ? "DELETE" : "POST" },
          "Unable to save job.",
        );
      } catch {
        setSavedIds((prev) => ({ ...prev, [jobId]: wasSaved }));
      }
    }
  }

  return (
    <div className="mt-5">
      {!isOk ? (
        <div className="site-danger mb-4 rounded-xl border px-4 py-3 text-sm">
          {getErrorMessage(body)}
        </div>
      ) : null}

      {/* Left Job List + Right Job Details Split View */}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(320px,38%)_minmax(0,62%)]">
        {/* Left Column: Minimalist Job List */}
        <div className="min-w-0">
          <div className="space-y-3">
            {isLoading ? (
              <>
                <ListItemSkeleton />
                <ListItemSkeleton />
                <ListItemSkeleton />
                <ListItemSkeleton />
                <ListItemSkeleton />
              </>
            ) : null}

            {isOk && !isLoading && jobs.length === 0 ? (
              <div className="site-border site-card rounded-xl border p-8 text-center">
                <p className="text-sm font-bold">
                  {shouldUseSmartMatch && body?.recommendation?.needsSkills
                    ? "Add skills to use AI Match"
                    : shouldUseSmartMatch
                      ? "No strong matches found"
                      : "No jobs found"}
                </p>
                <p className="site-muted mt-1 text-xs leading-5">
                  {shouldUseSmartMatch && body?.recommendation?.needsSkills
                    ? "Update your skills in your profile to calculate AI match percentages and rank jobs."
                    : shouldUseSmartMatch
                      ? "Update your profile skills or switch to All Jobs."
                      : "Try removing a filter or searching a broader keyword."}
                </p>
                {shouldUseSmartMatch && body?.recommendation?.needsSkills ? (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <Link
                      href="/profile"
                      className="site-button rounded-lg px-4 py-2 text-xs font-semibold"
                    >
                      Update Skills in Profile
                    </Link>
                    {onSelectSmartMatch ? (
                      <button
                        type="button"
                        onClick={() => onSelectSmartMatch(false)}
                        className="site-border site-panel rounded-lg border px-4 py-2 text-xs font-semibold transition hover:border-(--site-accent) hover:text-(--site-accent)"
                      >
                        Browse All Jobs
                      </button>
                    ) : null}
                  </div>
                ) : shouldUseSmartMatch && onSelectSmartMatch ? (
                  <button
                    type="button"
                    onClick={() => onSelectSmartMatch(false)}
                    className="site-button mt-4 rounded-lg px-4 py-2 text-xs font-semibold"
                  >
                    Browse All Jobs
                  </button>
                ) : onClearAll ? (
                  <button
                    type="button"
                    onClick={onClearAll}
                    className="site-button mt-4 rounded-lg px-4 py-2 text-xs font-semibold"
                  >
                    Reset filters
                  </button>
                ) : null}
              </div>
            ) : null}

            {!isLoading &&
              jobs.map((job) => {
                const jobId = job.id ?? job._id;
                const isSelected = jobId === activeSelectedId;
                const isSaved = Boolean(savedIds[jobId]);
                const companyName = job.company?.name;
                const location = job.location ?? "Remote";
                const salary =
                  typeof job.salary === "number"
                    ? formatSalary(job.salary)
                    : "";

                return (
                  <article
                    key={jobId}
                    onClick={() => handleSelectJob(jobId)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleSelectJob(jobId);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-current={isSelected ? "true" : undefined}
                    className={`site-card cursor-pointer rounded-xl border p-4 transition ${
                      isSelected
                        ? "border-(--site-accent) ring-1 ring-(--site-accent)"
                        : "site-border hover:border-(--site-accent)/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-bold leading-snug tracking-tight">
                          <Link
                            href={`/jobs/${jobId}`}
                            onClick={(event) => {
                              if (
                                typeof window !== "undefined" &&
                                window.innerWidth >= 1024
                              ) {
                                event.preventDefault();
                                setSelectedJobId(jobId);
                              }
                            }}
                            className="hover:text-(--site-accent)"
                          >
                            {job.title}
                          </Link>
                        </h3>
                        {companyName ? (
                          <p className="site-muted mt-1 text-sm">
                            {companyName}
                          </p>
                        ) : null}
                        <p className="site-muted mt-0.5 text-xs">{location}</p>
                        {salary || job.match || appliedIds[jobId] ? (
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                            {salary ? (
                              <span className="site-panel rounded-md px-2 py-0.5">
                                {salary}
                              </span>
                            ) : null}
                            {appliedIds[jobId] ? (
                              <span className="site-success inline-flex items-center gap-1 rounded-md border px-2 py-0.5">
                                <Icon name="check" />
                                Applied
                              </span>
                            ) : null}
                            {job.match ? (
                              <span className="site-badge inline-flex items-center gap-1 rounded-md px-2 py-0.5">
                                <Icon name="spark" />
                                {job.match.score}% match
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          void handleToggleSave(jobId);
                        }}
                        aria-label={isSaved ? "Remove saved job" : "Save job"}
                        aria-pressed={isSaved}
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                          isSaved
                            ? "site-badge"
                            : "site-muted hover:bg-(--site-panel) hover:text-(--site-fg)"
                        }`}
                      >
                        <Icon name="bookmark" />
                      </button>
                    </div>
                  </article>
                );
              })}
          </div>

          {!shouldUseSmartMatch && isOk && jobs.length > 0 ? (
            <div
              ref={loadMoreRef}
              className="site-muted mt-4 flex min-h-10 items-center justify-center text-xs"
            >
              {isLoadingMore
                ? "Loading more jobs..."
                : canLoadMore
                  ? "Scroll for more jobs"
                  : "End of results"}
            </div>
          ) : null}
        </div>

        {/* Right Column: Sticky Job Details (top job auto-opened) */}
        <div className="hidden lg:sticky lg:top-20 lg:block">
          {isLoading ? (
            <div className="site-border site-card space-y-5 rounded-2xl border p-6">
              <div className="space-y-2.5">
                <SkeletonBlock className="h-7 w-2/3" />
                <SkeletonBlock className="h-4 w-1/3" />
                <SkeletonBlock className="h-4 w-1/4" />
              </div>
              <div className="flex gap-2.5">
                <SkeletonBlock className="h-10 w-36 rounded-lg" />
                <SkeletonBlock className="h-10 w-10 rounded-lg" />
                <SkeletonBlock className="h-10 w-10 rounded-lg" />
              </div>
              <div className="site-border space-y-3 border-t pt-5">
                <SkeletonBlock className="h-4 w-1/4" />
                <SkeletonBlock className="h-4 w-1/2" />
                <SkeletonBlock className="h-4 w-1/3" />
              </div>
              <div className="site-border space-y-2.5 border-t pt-5">
                <SkeletonBlock className="h-4 w-1/3" />
                <SkeletonBlock className="h-4 w-full" />
                <SkeletonBlock className="h-4 w-11/12" />
                <SkeletonBlock className="h-4 w-4/5" />
              </div>
            </div>
          ) : (
            <JobPreviewPane
              job={selectedJob}
              isApplied={Boolean(appliedIds[activeSelectedId])}
              isSaved={Boolean(savedIds[activeSelectedId])}
              onToggleSave={handleToggleSave}
            />
          )}
        </div>
      </div>
    </div>
  );
}
