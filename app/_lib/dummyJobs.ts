import dummyJobsData from "../_data/dummyJobs.json";

export function getAllDummyJobs() {
  return dummyJobsData;
}

export function getDummyJobById(id) {
  if (!id) {
    return null;
  }
  return (
    dummyJobsData.find((job) => job.id === id || job._id === id) ?? null
  );
}

export function queryDummyJobs(query = {}, sortValue = "createdAt:dsc") {
  const search = String(query.search ?? "").trim().toLowerCase();
  const location = String(query.location ?? "").trim().toLowerCase();
  const skills = String(query.skills ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const jobTypes = String(query.job_type ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const minSalary = Number(query.min_salary);
  const maxSalary = Number(query.max_salary);
  const minExp = Number(query.min_experience);
  const maxExp = Number(query.max_experience);

  let filtered = dummyJobsData.filter((job) => {
    if (search) {
      const haystack = [
        job.title,
        job.company?.name,
        job.location,
        job.description,
        ...(job.skillsRequired ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(search)) {
        return false;
      }
    }

    if (location) {
      const jobLocation = String(job.location ?? "").toLowerCase();
      if (!jobLocation.includes(location)) {
        return false;
      }
    }

    if (jobTypes.length > 0) {
      const currentType = String(job.jobType ?? "").toLowerCase();
      if (!jobTypes.includes(currentType)) {
        return false;
      }
    }

    if (skills.length > 0) {
      const jobSkills = (job.skillsRequired ?? []).map((item) =>
        String(item).toLowerCase(),
      );
      const matchesAnySkill = skills.some((skill) =>
        jobSkills.some((jobSkill) => jobSkill.includes(skill)),
      );
      if (!matchesAnySkill) {
        return false;
      }
    }

    if (query.min_salary !== undefined && query.min_salary !== "" && Number.isFinite(minSalary)) {
      if (typeof job.salary === "number" && job.salary < minSalary) {
        return false;
      }
    }

    if (query.max_salary !== undefined && query.max_salary !== "" && Number.isFinite(maxSalary)) {
      if (typeof job.salary === "number" && job.salary > maxSalary) {
        return false;
      }
    }

    if (query.min_experience !== undefined && query.min_experience !== "" && Number.isFinite(minExp)) {
      const jobMaxExp =
        typeof job.experienceMax === "number"
          ? job.experienceMax
          : (job.experienceMin ?? 0);
      if (jobMaxExp < minExp) {
        return false;
      }
    }

    if (query.max_experience !== undefined && query.max_experience !== "" && Number.isFinite(maxExp)) {
      const jobMinExp = job.experienceMin ?? 0;
      if (jobMinExp > maxExp) {
        return false;
      }
    }

    return true;
  });

  const [sortBy = "createdAt", sortType = "dsc"] = String(
    sortValue || "createdAt:dsc",
  ).split(":");
  const direction = sortType === "asc" ? 1 : -1;

  filtered = [...filtered].sort((a, b) => {
    if (sortBy === "salary") {
      return ((a.salary ?? 0) - (b.salary ?? 0)) * direction;
    }
    if (sortBy === "experienceMin") {
      return ((a.experienceMin ?? 0) - (b.experienceMin ?? 0)) * direction;
    }
    if (sortBy === "title") {
      return String(a.title ?? "").localeCompare(String(b.title ?? "")) * direction;
    }
    const timeA = new Date(a.createdAt ?? 0).getTime();
    const timeB = new Date(b.createdAt ?? 0).getTime();
    return (timeA - timeB) * direction;
  });

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.max(1, Number(query.limit) || 10);
  const totalItems = filtered.length;
  const totalPage = Math.ceil(totalItems / limit);
  const start = (page - 1) * limit;
  const data = filtered.slice(start, start + limit);

  return {
    data,
    pagination: {
      page,
      limit,
      totalItems,
      totalPage,
      next: page < totalPage ? page + 1 : undefined,
      prev: page > 1 ? page - 1 : undefined,
    },
  };
}
