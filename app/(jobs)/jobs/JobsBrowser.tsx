"use client";

import Icon from "@components/Icon";
import { useAuth } from "@components/auth/AuthProvider";
import SelectField from "@components/forms/SelectField";
import { backendFetch } from "@lib/clientApi";
import { getApiMessage } from "@lib/ui";
import { toSearchParams } from "@lib/url";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ExperienceRangeFilter from "./ExperienceRangeFilter";
import JobsResults from "./JobsResults";
import SalaryRangeFilter from "./SalaryRangeFilter";

function compactObject(values) {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([, value]) => value !== undefined && value !== "",
    ),
  );
}

function buildJobsRequest(query, sortValue) {
  const [sortBy = "createdAt", sortType = "dsc"] = sortValue.split(":");

  return {
    ...query,
    sort_by: sortBy,
    sort_type: sortType,
  };
}

function buildBrowserUrl(query, sortValue, smartMatch) {
  const params = toSearchParams({
    ...query,
    limit: Number(query.limit) === 10 ? undefined : query.limit,
    page: Number(query.page) === 1 ? undefined : query.page,
    sort: sortValue === "createdAt:dsc" ? undefined : sortValue,
    smart_match: smartMatch ? "1" : undefined,
  });
  const queryString = params.toString();

  return queryString ? `/jobs?${queryString}` : "/jobs";
}

async function fetchJobs(query, sortValue) {
  const params = toSearchParams(buildJobsRequest(query, sortValue));
  const response = await backendFetch(`/jobs?${params.toString()}`);
  const body = await response.json().catch(() => ({}));

  return {
    body,
    ok: response.ok,
    status: response.status,
    message: getApiMessage(body, "Unable to load jobs right now."),
  };
}

function formatCompactSalary(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return "";
  }
  return num >= 1000 ? `$${Math.round(num / 1000)}K` : `$${num}`;
}

export default function JobsBrowser({
  initialJobs,
  initialPagination,
  initialBody,
  initialOk,
  initialQuery,
  initialSortValue,
  initialSmartMatch,
  jobTypes,
  sortOptions,
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, status, user } = useAuth();
  const userPreferredRole = String(user?.preferredRole ?? "").trim();
  const isLoadingMoreRef = useRef(false);
  const autoAppliedRoleRef = useRef("");
  const [showAllRoles, setShowAllRoles] = useState(
    Boolean(initialQuery.search) && !initialQuery.preferred_role,
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerResetKey, setDrawerResetKey] = useState(0);
  const [searchInput, setSearchInput] = useState(initialQuery.search ?? "");
  const [locationInput, setLocationInput] = useState(
    initialQuery.location ?? "",
  );
  const [skillsDraft, setSkillsDraft] = useState(initialQuery.skills ?? "");
  const [browserState, setBrowserState] = useState({
    jobs: initialJobs,
    pagination: initialPagination,
    body: initialBody,
    isOk: initialOk,
    query: initialQuery,
    sortValue: initialSortValue,
    smartMatch: initialSmartMatch,
    isLoading: false,
    isLoadingMore: false,
  });

  const effectiveSmartMatch = browserState.smartMatch && isAuthenticated;
  const totalItems =
    browserState.pagination?.totalItems ?? browserState.jobs.length;
  const activeJobTypes = String(browserState.query.job_type ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  useEffect(() => {
    if (!isDrawerOpen) {
      return;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsDrawerOpen(false);
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    if (
      status !== "authenticated" ||
      !userPreferredRole ||
      showAllRoles ||
      browserState.smartMatch ||
      browserState.query.search ||
      browserState.query.preferred_role === userPreferredRole ||
      autoAppliedRoleRef.current === userPreferredRole
    ) {
      return;
    }

    autoAppliedRoleRef.current = userPreferredRole;
    void applyQuery(
      { ...browserState.query, preferred_role: userPreferredRole },
      browserState.sortValue,
      false,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, userPreferredRole, showAllRoles, browserState.smartMatch]);

  useEffect(() => {
    if (!browserState.smartMatch || status !== "unauthenticated") {
      return;
    }

    const queryString = searchParams.toString();
    const returnPath = `${pathname}${queryString ? `?${queryString}` : ""}`;
    router.replace(`/login?next=${encodeURIComponent(returnPath)}`);
  }, [browserState.smartMatch, pathname, router, searchParams, status]);

  async function applyQuery(nextQuery, nextSortValue, nextSmartMatch) {
    const cleanedQuery = compactObject({
      ...nextQuery,
      limit: nextQuery.limit ?? 10,
      page: 1,
    });

    setBrowserState((current) => ({
      ...current,
      query: cleanedQuery,
      sortValue: nextSortValue,
      smartMatch: nextSmartMatch,
      isLoading: true,
      isLoadingMore: false,
    }));

    window.history.replaceState(
      null,
      "",
      buildBrowserUrl(cleanedQuery, nextSortValue, nextSmartMatch),
    );

    try {
      const result = await fetchJobs(cleanedQuery, nextSortValue);

      setBrowserState((current) => ({
        ...current,
        jobs: result.ok ? (result.body.data ?? []) : [],
        pagination: result.ok ? result.body.pagination : undefined,
        body: result.ok ? result.body : { message: result.message },
        isOk: result.ok,
        isLoading: false,
        isLoadingMore: false,
      }));
    } catch {
      setBrowserState((current) => ({
        ...current,
        jobs: [],
        pagination: undefined,
        body: { message: "Unable to load jobs right now." },
        isOk: false,
        isLoading: false,
        isLoadingMore: false,
      }));
    }
  }

  function setDiscoveryMode(enableSmartMatch) {
    if (enableSmartMatch === effectiveSmartMatch) {
      return;
    }

    if (enableSmartMatch && !isAuthenticated) {
      if (status === "loading") {
        return;
      }

      const queryString = searchParams.toString();
      const returnPath = `${pathname}${queryString ? `?${queryString}` : ""}`;
      const separator = returnPath.includes("?") ? "&" : "?";

      router.push(
        `/login?next=${encodeURIComponent(`${returnPath}${separator}smart_match=1`)}`,
      );
      return;
    }

    setBrowserState((current) => ({
      ...current,
      smartMatch: enableSmartMatch,
    }));

    window.history.replaceState(
      null,
      "",
      buildBrowserUrl(
        browserState.query,
        browserState.sortValue,
        enableSmartMatch,
      ),
    );
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    void applyQuery(
      {
        ...browserState.query,
        search: searchInput.trim() || undefined,
        location: locationInput.trim() || undefined,
      },
      browserState.sortValue,
      browserState.smartMatch,
    );
  }

  function toggleJobType(typeValue) {
    const exists = activeJobTypes.includes(typeValue);
    const nextTypes = exists
      ? activeJobTypes.filter((item) => item !== typeValue)
      : [...activeJobTypes, typeValue];

    void applyQuery(
      {
        ...browserState.query,
        job_type: nextTypes.length ? nextTypes.join(",") : undefined,
      },
      browserState.sortValue,
      browserState.smartMatch,
    );
  }

  function handleSortChange(nextSortValue) {
    void applyQuery(
      browserState.query,
      nextSortValue,
      browserState.smartMatch,
    );
  }

  function handleDrawerApply(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const minSalary = String(formData.get("min_salary") || "").trim();
    const maxSalary = String(formData.get("max_salary") || "").trim();
    const minExp = String(formData.get("min_experience") || "").trim();
    const maxExp = String(formData.get("max_experience") || "").trim();
    const nextSkills = skillsDraft.trim();

    setIsDrawerOpen(false);
    void applyQuery(
      {
        ...browserState.query,
        min_salary: minSalary || undefined,
        max_salary: maxSalary || undefined,
        min_experience: minExp || undefined,
        max_experience: maxExp || undefined,
        skills: nextSkills || undefined,
      },
      browserState.sortValue,
      browserState.smartMatch,
    );
  }

  function resetDrawerFilters() {
    setSkillsDraft("");
    setDrawerResetKey((current) => current + 1);
    setIsDrawerOpen(false);
    void applyQuery(
      {
        ...browserState.query,
        min_salary: undefined,
        max_salary: undefined,
        min_experience: undefined,
        max_experience: undefined,
        skills: undefined,
      },
      browserState.sortValue,
      browserState.smartMatch,
    );
  }

  function clearAllFilters() {
    setSearchInput("");
    setLocationInput("");
    setSkillsDraft("");
    setShowAllRoles(true);
    setDrawerResetKey((current) => current + 1);
    setIsDrawerOpen(false);
    void applyQuery({ limit: 10, page: 1 }, "createdAt:dsc", false);
  }

  function togglePreferredRoleFilter() {
    if (!userPreferredRole) {
      return;
    }

    const isRoleActive = browserState.query.preferred_role === userPreferredRole;
    if (isRoleActive) {
      setShowAllRoles(true);
      void applyQuery(
        { ...browserState.query, preferred_role: undefined },
        browserState.sortValue,
        false,
      );
    } else {
      setShowAllRoles(false);
      void applyQuery(
        { ...browserState.query, preferred_role: userPreferredRole },
        browserState.sortValue,
        false,
      );
    }
  }

  async function loadMoreJobs() {
    const nextPage = browserState.pagination?.next;

    if (!nextPage || browserState.isLoading || isLoadingMoreRef.current) {
      return;
    }

    isLoadingMoreRef.current = true;
    setBrowserState((current) => ({ ...current, isLoadingMore: true }));

    try {
      const result = await fetchJobs(
        { ...browserState.query, page: nextPage },
        browserState.sortValue,
      );

      setBrowserState((current) => {
        if (!result.ok) {
          return {
            ...current,
            body: { message: result.message },
            isOk: false,
            isLoadingMore: false,
          };
        }

        const knownIds = new Set(current.jobs.map((job) => job.id));
        const nextJobs = (result.body.data ?? []).filter(
          (job) => !knownIds.has(job.id),
        );

        return {
          ...current,
          jobs: [...current.jobs, ...nextJobs],
          pagination: result.body.pagination,
          body: result.body,
          isOk: true,
          isLoadingMore: false,
        };
      });
    } catch (caughtError) {
      setBrowserState((current) => ({
        ...current,
        body: {
          message:
            caughtError instanceof Error
              ? caughtError.message
              : "Unable to load more jobs right now.",
        },
        isOk: false,
        isLoadingMore: false,
      }));
    } finally {
      isLoadingMoreRef.current = false;
    }
  }

  const hasSalaryFilter = Boolean(
    browserState.query.min_salary || browserState.query.max_salary,
  );
  const hasExperienceFilter = Boolean(
    browserState.query.min_experience || browserState.query.max_experience,
  );
  const hasSkillsFilter = Boolean(browserState.query.skills);
  const drawerFilterCount =
    (hasSalaryFilter ? 1 : 0) +
    (hasExperienceFilter ? 1 : 0) +
    (hasSkillsFilter ? 1 : 0);

  const salaryLabel = `${formatCompactSalary(browserState.query.min_salary || 0)} – ${formatCompactSalary(browserState.query.max_salary || 300000)}`;
  const experienceLabel = `${browserState.query.min_experience || 0}–${browserState.query.max_experience || 30} yrs`;

  const activeChips = [];
  if (browserState.query.search) {
    activeChips.push({
      key: "search",
      label: `"${browserState.query.search}"`,
      onRemove: () => {
        setSearchInput("");
        void applyQuery(
          { ...browserState.query, search: undefined },
          browserState.sortValue,
          browserState.smartMatch,
        );
      },
    });
  }
  if (browserState.query.location) {
    activeChips.push({
      key: "location",
      label: browserState.query.location,
      onRemove: () => {
        setLocationInput("");
        void applyQuery(
          { ...browserState.query, location: undefined },
          browserState.sortValue,
          browserState.smartMatch,
        );
      },
    });
  }
  for (const typeValue of activeJobTypes) {
    const match = jobTypes.find((item) => item.value === typeValue);
    activeChips.push({
      key: `type-${typeValue}`,
      label: match?.label ?? typeValue,
      onRemove: () => toggleJobType(typeValue),
    });
  }
  if (hasSalaryFilter) {
    activeChips.push({
      key: "salary",
      label: `Salary: ${salaryLabel}`,
      onRemove: () =>
        void applyQuery(
          {
            ...browserState.query,
            min_salary: undefined,
            max_salary: undefined,
          },
          browserState.sortValue,
          browserState.smartMatch,
        ),
    });
  }
  if (hasExperienceFilter) {
    activeChips.push({
      key: "experience",
      label: `Exp: ${experienceLabel}`,
      onRemove: () =>
        void applyQuery(
          {
            ...browserState.query,
            min_experience: undefined,
            max_experience: undefined,
          },
          browserState.sortValue,
          browserState.smartMatch,
        ),
    });
  }
  if (hasSkillsFilter) {
    activeChips.push({
      key: "skills",
      label: `Skills: ${browserState.query.skills}`,
      onRemove: () => {
        setSkillsDraft("");
        void applyQuery(
          { ...browserState.query, skills: undefined },
          browserState.sortValue,
          browserState.smartMatch,
        );
      },
    });
  }

  return (
    <div>
      {/* AI-First Header + Segmented Discovery Tabs */}
      <div className="flex flex-col gap-5 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-(--site-accent)" />
            <p className="site-accent text-[11px] font-bold uppercase tracking-[0.16em]">
              AI-Powered Job Discovery
            </p>
          </div>
          <h1 className="mt-2 text-2xl font-bold capitalize tracking-tight sm:text-3xl md:text-4xl">
            {effectiveSmartMatch
              ? "Roles Matched To Your Profile"
              : "Discover Your Next Opportunity"}
          </h1>
          <p className="site-muted mt-1.5 max-w-xl text-sm">
            {effectiveSmartMatch
              ? "Ranked by your skills, experience, and career preferences using HireNova AI."
              : "Browse every open role or switch to AI Smart Match for personalized rankings."}
          </p>
        </div>

        {/* Segmented Mode Switcher */}
        <div
          role="tablist"
          aria-label="Job discovery mode"
          className="site-border site-panel inline-grid w-full shrink-0 grid-cols-2 rounded-xl border p-1 sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!effectiveSmartMatch}
            onClick={() => setDiscoveryMode(false)}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              !effectiveSmartMatch
                ? "site-card text-(--site-fg) shadow-sm"
                : "site-muted hover:text-(--site-fg)"
            }`}
          >
            <Icon name="briefcase" />
            <span>All Jobs</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={effectiveSmartMatch}
            onClick={() => setDiscoveryMode(true)}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              effectiveSmartMatch
                ? "site-button"
                : "site-muted hover:text-(--site-accent)"
            }`}
          >
            <Icon name="spark" />
            <span>AI Smart Match</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <form
        action="/jobs"
        onSubmit={handleSearchSubmit}
        className="site-border grid gap-2.5 rounded-2xl border bg-(--site-card) p-2.5 shadow-(--site-shadow) sm:grid-cols-[1fr_1fr_auto]"
      >
        <div className="relative flex items-center">
          <span className="site-muted pointer-events-none absolute left-0">
            <Icon name="search" />
          </span>
          <input
            name="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="site-field h-10 w-full rounded-xl border py-2 pl-6 pr-8 text-sm focus:outline-none"
            placeholder="Role, keyword, or skill..."
          />
          {searchInput ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                if (browserState.query.search) {
                  void applyQuery(
                    { ...browserState.query, search: undefined },
                    browserState.sortValue,
                    browserState.smartMatch,
                  );
                }
              }}
              aria-label="Clear search"
              className="site-muted absolute right-2.5 inline-flex h-5 w-5 items-center justify-center rounded-full hover:text-(--site-fg)"
            >
              <Icon name="x" />
            </button>
          ) : null}
        </div>

        <div className="relative flex items-center">
          <span className="site-muted pointer-events-none absolute left-0">
            <Icon name="mapPin" />
          </span>
          <input
            name="location"
            value={locationInput}
            onChange={(event) => setLocationInput(event.target.value)}
            className="site-field h-10 w-full rounded-xl border py-2 pl-6 pr-8 text-sm focus:outline-none"
            placeholder="Location or remote..."
          />
          {locationInput ? (
            <button
              type="button"
              onClick={() => {
                setLocationInput("");
                if (browserState.query.location) {
                  void applyQuery(
                    { ...browserState.query, location: undefined },
                    browserState.sortValue,
                    browserState.smartMatch,
                  );
                }
              }}
              aria-label="Clear location"
              className="site-muted absolute right-2.5 inline-flex h-5 w-5 items-center justify-center rounded-full hover:text-(--site-fg)"
            >
              <Icon name="x" />
            </button>
          ) : null}
        </div>

        <button
          type="submit"
          className="site-button h-10 rounded-xl px-5 text-sm font-semibold transition"
        >
          Search
        </button>
      </form>

      {/* Filter Pills + More Filters Drawer + Sort */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {userPreferredRole && !browserState.smartMatch ? (
            <button
              type="button"
              onClick={togglePreferredRoleFilter}
              aria-pressed={browserState.query.preferred_role === userPreferredRole}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
                browserState.query.preferred_role === userPreferredRole
                  ? "site-badge border-(--site-accent)"
                  : "site-border site-card hover:border-(--site-accent) hover:text-(--site-accent)"
              }`}
              title={
                browserState.query.preferred_role === userPreferredRole
                  ? "Click to show all jobs"
                  : `Filter by your preferred role: ${userPreferredRole}`
              }
            >
              <Icon name="briefcase" />
              <span>{userPreferredRole}</span>
            </button>
          ) : null}
          {jobTypes.map((type) => {
            const isActive = activeJobTypes.includes(type.value);
            return (
              <button
                key={type.value}
                type="button"
                onClick={() => toggleJobType(type.value)}
                aria-pressed={isActive}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
                  isActive
                    ? "site-badge border-(--site-accent)"
                    : "site-border site-card hover:border-(--site-accent) hover:text-(--site-accent)"
                }`}
              >
                {isActive ? <Icon name="check" /> : null}
                {type.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSkillsDraft(browserState.query.skills ?? "");
              setIsDrawerOpen(true);
            }}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
              drawerFilterCount > 0
                ? "site-badge border-(--site-accent)"
                : "site-border site-card hover:border-(--site-accent) hover:text-(--site-accent)"
            }`}
          >
            <Icon name="settings" />
            <span>Filters</span>
            {drawerFilterCount > 0 ? (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-(--site-accent) px-1 text-[10px] font-bold text-(--site-button-fg)">
                {drawerFilterCount}
              </span>
            ) : null}
          </button>

          {!effectiveSmartMatch ? (
            <SelectField
              name="sort"
              value={browserState.sortValue}
              onChange={handleSortChange}
              options={sortOptions}
              className="site-field h-8 w-40 rounded-full border px-3 text-xs font-semibold focus:outline-none"
            />
          ) : null}
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeChips.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              className="site-border site-panel inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition hover:border-(--site-accent) hover:text-(--site-accent)"
            >
              <span>{chip.label}</span>
              <Icon name="x" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearAllFilters}
            className="site-accent ml-1 text-xs font-semibold hover:underline"
          >
            Clear all
          </button>
        </div>
      ) : null}

      {/* Slide-Over Filter Drawer */}
      {isDrawerOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setIsDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Job filters"
            className="site-border site-card relative z-10 flex h-full w-full max-w-sm flex-col border-l shadow-2xl"
          >
            <div className="site-border flex items-center justify-between border-b px-5 py-4">
              <div>
                <p className="site-accent text-[10px] font-bold uppercase tracking-[0.16em]">
                  Refine roles
                </p>
                <h2 className="text-base font-bold">More Filters</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Close filters"
                className="site-border site-panel inline-flex h-8 w-8 items-center justify-center rounded-lg border transition hover:border-(--site-accent) hover:text-(--site-accent)"
              >
                <Icon name="x" />
              </button>
            </div>

            <form
              onSubmit={handleDrawerApply}
              className="flex flex-1 flex-col overflow-y-auto"
            >
              <div className="flex-1 space-y-6 p-5">
                <div>
                  <p className="block text-[11px] font-bold uppercase tracking-[0.08em] text-(--site-title)">Salary Range</p>
                  <SalaryRangeFilter
                    key={`ai-salary-${drawerResetKey}-${browserState.query.min_salary ?? ""}-${browserState.query.max_salary ?? ""}`}
                    minSalary={browserState.query.min_salary ?? ""}
                    maxSalaryValue={browserState.query.max_salary ?? ""}
                  />
                </div>

                <div className="h-px bg-(--site-border)" />

                <div>
                  <p className="block text-[11px] font-bold uppercase tracking-[0.08em] text-(--site-title)">Experience (Years)</p>
                  <ExperienceRangeFilter
                    key={`ai-exp-${drawerResetKey}-${browserState.query.min_experience ?? ""}-${browserState.query.max_experience ?? ""}`}
                    minExperience={browserState.query.min_experience ?? ""}
                    maxExperience={browserState.query.max_experience ?? ""}
                  />
                </div>

                <div className="h-px bg-(--site-border)" />

                <label className="block">
                  <span className="block text-[11px] font-bold uppercase tracking-[0.08em] text-(--site-title)">Skills</span>
                  <input
                    value={skillsDraft}
                    onChange={(event) => setSkillsDraft(event.target.value)}
                    className="site-field mt-2 h-10 w-full rounded-lg border px-3 text-sm focus:outline-none"
                    placeholder="React, Node, TypeScript"
                  />
                </label>
              </div>

              <div className="site-border flex items-center gap-2.5 border-t p-5">
                <button
                  type="button"
                  onClick={resetDrawerFilters}
                  className="site-border site-field flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:border-(--site-accent)"
                >
                  Reset
                </button>
                <button
                  type="submit"
                  className="site-button flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition"
                >
                  Apply Filters
                </button>
              </div>
            </form>
          </aside>
        </div>
      ) : null}

      <JobsResults
        initialJobs={browserState.jobs}
        initialPagination={browserState.pagination}
        initialBody={browserState.isLoading ? {} : browserState.body}
        initialOk={browserState.isLoading ? true : browserState.isOk}
        query={browserState.query}
        totalItems={totalItems}
        search={browserState.query.search ?? ""}
        useSmartMatch={browserState.smartMatch}
        isRefreshing={browserState.isLoading}
        hasMore={Boolean(browserState.pagination?.next)}
        isLoadingMore={browserState.isLoadingMore}
        onLoadMore={loadMoreJobs}
        onClearAll={clearAllFilters}
        onSelectSmartMatch={setDiscoveryMode}
      />
    </div>
  );
}
