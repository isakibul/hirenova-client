"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@components/auth/AuthProvider";
import { getPanelLabel } from "@lib/adminRoutes";
import BrandLogo from "../BrandLogo";
import Icon from "../Icon";
import MessagesMenu from "../MessagesMenu";
import NotificationsMenu from "../NotificationsMenu";
import ThemeToggle from "../theme/ThemeToggle";

const overviewNav = [
  { label: "Dashboard", href: "/dashboard", icon: "chart" },
];

const hiringNav = [
  { label: "Manage Jobs", href: "/manage-jobs", icon: "briefcase" },
  { label: "Job Seekers", href: "/candidates", icon: "search" },
];

const adminOnlyNav = [
  { label: "Manage Users", href: "/manage-users", icon: "user" },
  { label: "Newsletter", href: "/manage-newsletter", icon: "mail" },
  { label: "Operations", href: "/operations", icon: "settings" },
  { label: "System Monitor", href: "/system-monitor", icon: "chart" },
];

function SidebarNavGroup({ title, items, pathname, onNavigate }) {
  return (
    <div>
      <p className="site-muted px-3 text-[11px] font-bold uppercase tracking-[0.14em]">
        {title}
      </p>
      <nav className="mt-2 space-y-1">
        {items.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? "site-badge font-semibold"
                  : "site-soft hover:bg-(--site-panel) hover:text-(--site-accent)"
              }`}
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                <Icon name={item.icon} />
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, logout, user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const role = user?.role;
  const isAdmin = role === "admin" || role === "superadmin";
  const panelLabel = getPanelLabel(role);
  const displayName = user?.username || user?.email || "Account";

  function closeMobile() {
    setMobileOpen(false);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="site-border flex items-center justify-between gap-2 border-b px-4 py-4">
        <BrandLogo className="h-8 text-lg" />
        <span className="site-badge rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
          {role === "superadmin"
            ? "Super Admin"
            : role === "admin"
              ? "Admin"
              : "Employer"}
        </span>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <SidebarNavGroup
          title="Overview"
          items={overviewNav}
          pathname={pathname}
          onNavigate={closeMobile}
        />
        <SidebarNavGroup
          title="Hiring"
          items={hiringNav}
          pathname={pathname}
          onNavigate={closeMobile}
        />
        {isAdmin ? (
          <SidebarNavGroup
            title="Administration"
            items={adminOnlyNav}
            pathname={pathname}
            onNavigate={closeMobile}
          />
        ) : null}
      </div>

      <div className="site-border space-y-2 border-t p-3">
        <Link
          href="/jobs"
          onClick={closeMobile}
          className="site-border site-panel flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition hover:border-(--site-accent) hover:text-(--site-accent)"
        >
          <span>Switch to User View</span>
          <span aria-hidden="true">→</span>
        </Link>

        <div className="flex items-center justify-between gap-2 px-1 pt-1">
          <Link
            href="/profile"
            onClick={closeMobile}
            className="min-w-0 flex-1 truncate text-xs font-semibold hover:text-(--site-accent)"
          >
            {displayName}
          </Link>
          <button
            type="button"
            onClick={async () => {
              closeMobile();
              await logout();
              router.replace("/");
            }}
            className="site-muted inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition hover:bg-(--site-panel) hover:text-(--site-accent)"
            title="Sign Out"
          >
            <Icon name="logOut" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full">
      {/* Desktop Sidebar */}
      <aside className="site-border site-card sticky top-0 hidden h-screen w-64 shrink-0 border-r lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
        >
          <div
            className="fixed inset-0 bg-black/50"
            onClick={closeMobile}
          />
          <aside className="site-border site-card relative z-10 h-full w-64 max-w-[82vw] border-r shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="site-border sticky top-0 z-30 flex items-center justify-between gap-3 border-b bg-(--site-nav) px-4 py-3 backdrop-blur-md md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="site-border site-panel inline-flex h-9 w-9 items-center justify-center rounded-lg border lg:hidden"
              aria-label="Open admin menu"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="h-4 w-4"
              >
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <span className="text-sm font-semibold tracking-tight">
              {panelLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/jobs"
              className="site-border site-panel hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:border-(--site-accent) hover:text-(--site-accent) sm:inline-flex"
            >
              <span>User View</span>
              <span aria-hidden="true">→</span>
            </Link>
            <ThemeToggle />
            <NotificationsMenu
              enabled={isAuthenticated}
              currentUserId={user?.id}
            />
            <MessagesMenu
              enabled={isAuthenticated}
              currentUserId={user?.id}
            />
            <Link
              href="/profile"
              className="site-border site-panel inline-flex h-9 w-9 items-center justify-center rounded-full border transition hover:border-(--site-accent) hover:text-(--site-accent)"
              aria-label="Profile"
              title="Profile"
            >
              <Icon name="user" />
            </Link>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
