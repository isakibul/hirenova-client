"use client";

import Icon from "@components/Icon";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const quickLinks = [
  { label: "Remote", href: "/jobs?job_type=remote" },
  { label: "React", href: "/jobs?search=React" },
  { label: "Full-Stack", href: "/jobs?search=Full-Stack" },
  { label: "Product Designer", href: "/jobs?search=Designer" },
  { label: "AI / ML", href: "/jobs?search=AI" },
];

export default function HomeSearchBar() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) {
      params.set("search", search.trim());
    }
    if (location.trim()) {
      params.set("location", location.trim());
    }
    const qs = params.toString();
    router.push(qs ? `/jobs?${qs}` : "/jobs");
  }

  return (
    <div className="mx-auto mt-8 max-w-3xl">
      <form
        onSubmit={handleSubmit}
        className="site-border grid gap-3 rounded-2xl border bg-(--site-card) p-3 shadow-(--site-shadow) sm:grid-cols-[1fr_1fr_auto] sm:items-center sm:p-3.5"
      >
        <div className="relative flex items-center">
          <span className="site-muted pointer-events-none absolute left-0">
            <Icon name="search" />
          </span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="site-field h-10 w-full py-2 pl-6 pr-3 text-sm focus:outline-none"
            placeholder="Role, skill, or company..."
          />
        </div>

        <div className="relative flex items-center">
          <span className="site-muted pointer-events-none absolute left-0">
            <Icon name="mapPin" />
          </span>
          <input
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            className="site-field h-10 w-full py-2 pl-6 pr-3 text-sm focus:outline-none"
            placeholder="Location or remote..."
          />
        </div>

        <button
          type="submit"
          className="site-button h-10 rounded-xl px-6 text-sm font-semibold transition"
        >
          Find Jobs
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
        <span className="site-muted font-medium">Popular:</span>
        {quickLinks.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="site-border site-card rounded-full border px-3 py-1 font-semibold transition hover:border-(--site-accent) hover:text-(--site-accent)"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
