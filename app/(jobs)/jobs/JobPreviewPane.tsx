"use client";

import FormattedText from "@components/FormattedText";
import Icon from "@components/Icon";
import SkeletonBlock from "@components/Skeleton";
import { backendFetch } from "@lib/clientApi";
import { getDummyJobById } from "@lib/dummyJobs";
import {
  formatExperience,
  formatJobType,
  formatSalary,
  getJobStatus,
} from "@lib/jobDisplay";
import { formatDate } from "@lib/ui";
import Link from "next/link";
import { useEffect, useState } from "react";
import JobActions from "./[id]/JobActions";

export default function JobPreviewPane({ job, isSaved, onToggleSave }) {
  const [jobCache, setJobCache] = useState({});
  const [copiedId, setCopiedId] = useState("");
  const [showApplyBoxId, setShowApplyBoxId] = useState("");
  const selectedId = job?.id ?? job?._id ?? "";
  const isDummy = Boolean(job?.isDemo || getDummyJobById(selectedId));
  const hasCachedEntry = Boolean(selectedId) && (isDummy || selectedId in jobCache);

  useEffect(() => {
    if (!selectedId || hasCachedEntry) {
      return;
    }

    let cancelled = false;

    async function loadDetails() {
      try {
        const response = await backendFetch(`/jobs/${selectedId}`);
        const body = await response.json().catch(() => ({}));
        const fullJob = response.ok ? (body.data ?? null) : null;

        if (fullJob && !fullJob.company && fullJob.author) {
          const companyRes = await backendFetch(`/companies/${fullJob.author}`);
          const companyBody = await companyRes.json().catch(() => ({}));
          if (companyRes.ok && companyBody.data) {
            fullJob.company = companyBody.data;
          }
        }

        if (!cancelled) {
          setJobCache((previous) => ({
            ...previous,
            [selectedId]: fullJob,
          }));
        }
      } catch {
        if (!cancelled) {
          setJobCache((previous) => ({
            ...previous,
            [selectedId]: null,
          }));
        }
      }
    }

    void loadDetails();
    return () => {
      cancelled = true;
    };
  }, [hasCachedEntry, selectedId]);

  if (!job) {
    return (
      <div className="site-border site-card flex min-h-96 flex-col items-center justify-center rounded-2xl border p-8 text-center">
        <span className="site-badge inline-flex h-12 w-12 items-center justify-center rounded-xl">
          <Icon name="briefcase" />
        </span>
        <p className="mt-4 text-base font-bold">Select a job to view details</p>
        <p className="site-muted mt-1 max-w-xs text-xs leading-5">
          Click any job on the left to read its full description and apply.
        </p>
      </div>
    );
  }

  const fetchedJob = !isDummy && selectedId in jobCache ? jobCache[selectedId] : null;
  const isFetching = Boolean(selectedId) && !hasCachedEntry;
  const activeJob = fetchedJob
    ? {
        ...job,
        ...fetchedJob,
        company: fetchedJob.company ?? job.company,
        match: job.match ?? fetchedJob.match,
      }
    : job;

  const company = activeJob.company;
  const companyId = company?.id ?? activeJob.author;
  const companyHref = companyId && !isDummy ? `/companies/${companyId}` : "";
  const jobStatus = getJobStatus(activeJob);
  const isClosed = jobStatus !== "Open Role";
  const skills = activeJob.skillsRequired ?? [];
  const salaryText = formatSalary(activeJob.salary, "Pay information not provided");
  const jobTypeText = formatJobType(activeJob.jobType, "Full-time");
  const locationText = activeJob.location ?? "Remote";
  const experienceText = formatExperience(activeJob, "");
  const isCopied = copiedId === selectedId;
  const isApplyExpanded = showApplyBoxId === selectedId;

  async function handleShare() {
    if (typeof window === "undefined" || !selectedId) {
      return;
    }
    const shareUrl = `${window.location.origin}/jobs/${selectedId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(selectedId);
      window.setTimeout(() => {
        setCopiedId((current) => (current === selectedId ? "" : current));
      }, 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <article className="site-border site-card flex max-h-[calc(100vh-6rem)] flex-col overflow-hidden rounded-2xl border">
      {/* Top Sticky Header */}
      <div className="site-border shrink-0 border-b px-6 py-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-bold leading-snug tracking-tight sm:text-2xl">
            {activeJob.title ?? "Untitled job"}
          </h2>
          {activeJob.match ? (
            <span className="site-badge inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold">
              <Icon name="spark" />
              {activeJob.match.score}%
            </span>
          ) : null}
        </div>

        <div className="mt-1.5 space-y-0.5 text-sm">
          {company?.name ? (
            companyHref ? (
              <Link
                href={companyHref}
                className="inline-flex items-center gap-1 font-medium underline underline-offset-4 transition hover:text-(--site-accent)"
              >
                <span>{company.name}</span>
              </Link>
            ) : (
              <p className="font-medium underline underline-offset-4">
                {company.name}
              </p>
            )
          ) : null}
          <p className="site-muted">{locationText}</p>
          <p className="site-muted">{jobTypeText}</p>
        </div>

        {/* Action Row: Apply + Bookmark + Share */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {isDummy ? (
            <Link
              href={`/jobs/${selectedId}`}
              className="site-button inline-flex h-10 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold transition"
            >
              <span>Apply now</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() =>
                setShowApplyBoxId((current) =>
                  current === selectedId ? "" : selectedId,
                )
              }
              className="site-button inline-flex h-10 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold transition"
            >
              <span>{isApplyExpanded ? "Hide apply form" : "Apply now"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleSave?.(selectedId, isDummy)}
            aria-label={isSaved ? "Saved job" : "Save job"}
            aria-pressed={isSaved}
            title={isSaved ? "Saved" : "Save job"}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition ${
              isSaved
                ? "site-badge border-(--site-accent)"
                : "site-border site-panel hover:border-(--site-accent) hover:text-(--site-accent)"
            }`}
          >
            <Icon name="bookmark" />
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share job link"
            title={isCopied ? "Link copied!" : "Copy job link"}
            className="site-border site-panel inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition hover:border-(--site-accent) hover:text-(--site-accent)"
          >
            <Icon name={isCopied ? "check" : "share"} />
            {isCopied ? <span>Copied</span> : null}
          </button>

          <Link
            href={`/jobs/${selectedId}`}
            className="site-muted ml-auto text-xs font-semibold hover:text-(--site-accent) hover:underline"
          >
            Open full page →
          </Link>
        </div>

        {isApplyExpanded && !isDummy ? (
          <div className="site-border mt-4 border-t pt-4">
            <JobActions key={selectedId} jobId={selectedId} isClosed={isClosed} />
          </div>
        ) : null}
      </div>

      {/* Scrollable Details Body */}
      <div className="jobs-preview-scroll flex-1 overflow-y-auto">
        {/* Section 1: Job details */}
        <div className="site-border border-b px-6 py-5">
          <h3 className="text-base font-bold">Job details</h3>
          <ul className="mt-3.5 space-y-3 text-sm font-medium">
            <li className="flex items-center gap-3">
              <span className="site-muted shrink-0">
                <Icon name="tag" />
              </span>
              <span>{salaryText}</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="site-muted shrink-0">
                <Icon name="briefcase" />
              </span>
              <span>{jobTypeText}</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="site-muted shrink-0">
                <Icon name="mapPin" />
              </span>
              <span>{locationText}</span>
            </li>
            {experienceText ? (
              <li className="flex items-center gap-3">
                <span className="site-muted shrink-0">
                  <Icon name="calendar" />
                </span>
                <span>{experienceText} experience</span>
              </li>
            ) : null}
          </ul>
        </div>

        {/* Section 2: Full job description */}
        <div className="px-6 py-5">
          <h3 className="text-base font-bold">Full job description</h3>

          {activeJob.match?.reason ? (
            <div className="site-border site-panel mt-3.5 rounded-xl border p-3.5">
              <p className="site-accent flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
                <Icon name="spark" />
                Smart Match Insight · {activeJob.match.label}
              </p>
              <p className="site-muted mt-1 text-xs leading-5">
                {activeJob.match.reason}
              </p>
            </div>
          ) : null}

          {isFetching && !activeJob.description ? (
            <div className="mt-4 space-y-2.5">
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-4 w-11/12" />
              <SkeletonBlock className="h-4 w-5/6" />
              <SkeletonBlock className="h-4 w-3/4" />
            </div>
          ) : (
            <div className="site-muted mt-3.5 text-sm leading-6">
              <FormattedText
                value={activeJob.description}
                emptyText="No detailed description has been added for this role yet."
              />
            </div>
          )}

          {/* Skills */}
          {skills.length > 0 ? (
            <div className="site-border mt-6 border-t pt-5">
              <h4 className="text-xs font-bold uppercase tracking-wider">
                Required Skills
              </h4>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {skills.map((skill) => {
                  const isMatched = activeJob.match?.matchedSkills?.includes(
                    String(skill).toLowerCase(),
                  );
                  return (
                    <span
                      key={`${selectedId}-detail-${skill}`}
                      className={`site-badge rounded-md px-2.5 py-1 text-xs font-semibold ${
                        isMatched ? "ring-1 ring-[var(--site-accent)]" : ""
                      }`}
                    >
                      {skill}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Footer metadata */}
          <p className="site-muted mt-6 text-xs">
            Posted {formatDate(activeJob.createdAt, "Recently posted")}
          </p>
        </div>
      </div>
    </article>
  );
}
