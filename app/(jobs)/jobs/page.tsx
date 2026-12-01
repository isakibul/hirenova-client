import { queryDummyJobs } from "@lib/dummyJobs";
import { requestServerBackend } from "@lib/serverApi";
import { toSearchParams } from "@lib/url";

import JobsBrowser from "./JobsBrowser";
const jobTypes = [
  { value: "full-time", label: "Full Time" },
  { value: "part-time", label: "Part Time" },
  { value: "remote", label: "Remote" },
  { value: "contract", label: "Contract" },
];
const sortOptions = [
  { value: "createdAt:dsc", label: "Newest" },
  { value: "createdAt:asc", label: "Oldest" },
  { value: "salary:dsc", label: "Highest Salary" },
  { value: "salary:asc", label: "Lowest Salary" },
  { value: "experienceMin:asc", label: "Entry Friendly" },
  { value: "title:asc", label: "Title A-Z" },
];
function getParam(params, key) {
  const value = params[key];
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}
function getParamList(params, key) {
  const value = params[key];
  if (!value) {
    return [];
  }
  return (Array.isArray(value) ? value : [value])
    .flatMap((item) => item.split(","))
    .map((item) => item.trim())
    .filter(Boolean);
}
function getPositiveNumber(value, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }
  return parsed;
}
async function getJobs(params) {
  const query = toSearchParams(params);
  return requestServerBackend(`/jobs?${query.toString()}`);
}
export default async function JobsPage({ searchParams }) {
  const params = (await searchParams) ?? {};
  const search = getParam(params, "search").trim();
  const location = getParam(params, "location").trim();
  const skills = getParam(params, "skills").trim();
  const minSalary = getParam(params, "min_salary").trim();
  const maxSalary = getParam(params, "max_salary").trim();
  const minExperience = getParam(params, "min_experience").trim();
  const maxExperience = getParam(params, "max_experience").trim();
  const author = getParam(params, "author").trim();
  const selectedJobTypes = getParamList(params, "job_type");
  const page = 1;
  const limit = Math.min(getPositiveNumber(getParam(params, "limit"), 10), 50);
  const smartMatch = ["1", "true", "on"].includes(
    getParam(params, "smart_match").toLowerCase(),
  );
  const requestedSortValue = getParam(params, "sort") || "createdAt:dsc";
  const sortValue = sortOptions.some((option) => option.value === requestedSortValue)
    ? requestedSortValue
    : "createdAt:dsc";
  const [sortBy = "createdAt", sortType = "dsc"] = sortValue.split(":");
  const jobsQuery = {
      search: search || undefined,
      location: location || undefined,
      skills: skills || undefined,
      job_type: selectedJobTypes.length
        ? selectedJobTypes.join(",")
        : undefined,
      min_salary: minSalary || undefined,
      max_salary: maxSalary || undefined,
      min_experience: minExperience || undefined,
      max_experience: maxExperience || undefined,
      author: author || undefined,
      limit,
      page,
  };
  const result = await getJobs({
      ...jobsQuery,
      sort_by: sortBy,
      sort_type: sortType,
  });
  const backendJobs = result.ok ? (result.body.data ?? []) : [];
  const hasFilters = Boolean(
    search ||
      location ||
      skills ||
      selectedJobTypes.length ||
      minSalary ||
      maxSalary ||
      minExperience ||
      maxExperience ||
      author,
  );
  let useDemoFallback = !result.ok;

  if (result.ok && backendJobs.length === 0) {
    if (!hasFilters) {
      useDemoFallback = true;
    } else {
      const dbCheck = await getJobs({ limit: 1, page: 1 });
      useDemoFallback = !dbCheck.ok || (dbCheck.body.data ?? []).length === 0;
    }
  }

  const fallbackPayload = useDemoFallback
    ? queryDummyJobs(jobsQuery, sortValue)
    : null;
  const jobs = fallbackPayload ? fallbackPayload.data : backendJobs;
  const pagination = fallbackPayload
    ? fallbackPayload.pagination
    : result.body.pagination;
  const initialBody = fallbackPayload ? fallbackPayload : result.body;
  const initialOk = fallbackPayload ? true : result.ok;

  return (
    <section className="site-section pb-14 pt-6 md:pb-16 md:pt-8">
      <div className="site-container">
        <JobsBrowser
          initialJobs={jobs}
          initialPagination={pagination}
          initialBody={initialBody}
          initialOk={initialOk}
          initialIsDemoData={useDemoFallback}
          initialQuery={jobsQuery}
          initialSortValue={sortValue}
          initialSmartMatch={smartMatch}
          jobTypes={jobTypes}
          sortOptions={sortOptions}
        />
      </div>
    </section>
  );
}
