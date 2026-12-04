"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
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

const allNavItems = [...overviewNav, ...hiringNav, ...adminOnlyNav];

const accountMenuItems = [
  { label: "Profile", href: "/profile", icon: "user" },
  { label: "Settings", href: "/settings", icon: "settings" },
  { label: "Help", href: "/help", icon: "help" },
];

function getCurrentPageTitle(pathname = "") {
  const match = allNavItems.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return match?.label || "Dashboard";
}

function SidebarNavGroup({ title, items, pathname, onNavigate }) {
  return (
    <div>
      <p className="site-muted px-3 text-[10px] font-bold uppercase tracking-[0.14em]">
        {title}
      </p>
      <nav className="mt-1.5 space-y-0.5">
        {items.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? "site-badge font-semibold"
                  : "site-soft hover:bg-(--site-panel) hover:text-(--site-accent)"
              }`}
            >
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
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
  const [profileOpen, setProfileOpen] = useState(false);
  const profileMenuRef = useRef(null);

  const role = user?.role;
  const isAdmin = role === "admin" || role === "superadmin";
  const panelLabel = getPanelLabel(role);
  const currentPageTitle = getCurrentPageTitle(pathname);
  const userEmail = user?.email;
  const userName = user?.username || user?.name;
  const displayName =
    userName && userName !== userEmail ? userName : (userEmail ?? "Account");

  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const closeProfile = useCallback(() => setProfileOpen(false), []);

  useEffect(() => {
    if (!profileOpen) {
      return;
    }
    function handlePointerDown(event) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        closeProfile();
      }
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closeProfile();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeProfile, profileOpen]);

  async function handleSignOut() {
    closeMobile();
    closeProfile();
    await logout();
    router.replace("/");
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="site-border flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4">
        <BrandLogo className="h-8 text-lg" />
        <span className="site-badge rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
          {role === "superadmin"
            ? "Super Admin"
            : role === "admin"
              ? "Admin"
              : "Employer"}
        </span>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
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

      <div className="site-border shrink-0 space-y-2.5 border-t p-3">
        <Link
          href="/jobs"
          onClick={closeMobile}
          className="site-border site-panel flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition hover:border-(--site-accent) hover:text-(--site-accent)"
        >
          <span>Switch to User View</span>
          <span aria-hidden="true">→</span>
        </Link>

        <div className="flex items-center justify-between gap-2 px-1">
          <Link
            href="/profile"
            onClick={closeMobile}
            className="flex min-w-0 flex-1 items-center gap-2 hover:text-(--site-accent)"
          >
            <span className="site-badge flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
              <Icon name="user" />
            </span>
            <span className="truncate text-xs font-semibold">{displayName}</span>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="site-muted inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition hover:bg-(--site-panel) hover:text-(--site-accent)"
            aria-label="Sign Out"
            title="Sign Out"
          >
            <Icon name="logOut" />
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
        <header className="site-border sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b bg-(--site-nav) px-4 backdrop-blur-md md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="site-border site-panel inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border lg:hidden"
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
            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-2 text-sm"
            >
              <span className="site-muted hidden truncate font-medium sm:inline">
                {panelLabel}
              </span>
              <span
                aria-hidden="true"
                className="site-muted hidden text-xs sm:inline"
              >
                /
              </span>
              <span className="truncate font-semibold tracking-tight">
                {currentPageTitle}
              </span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/jobs"
              className="site-border site-panel hidden h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition hover:border-(--site-accent) hover:text-(--site-accent) sm:inline-flex"
            >
              <span>User View</span>
              <span aria-hidden="true">→</span>
            </Link>

            <span
              aria-hidden="true"
              className="hidden h-5 w-px bg-(--site-border) sm:block"
            />

            <NotificationsMenu
              enabled={isAuthenticated}
              currentUserId={user?.id}
            />
            <MessagesMenu
              enabled={isAuthenticated}
              currentUserId={user?.id}
            />

            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                className="site-border site-panel inline-flex h-9 w-9 items-center justify-center rounded-full border transition hover:border-(--site-accent) hover:text-(--site-accent)"
                aria-label="Open account menu"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <Icon name="user" />
              </button>

              {profileOpen ? (
                <div
                  className="site-border site-card absolute right-0 mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-lg border py-2 shadow-lg"
                  role="menu"
                >
                  <div className="border-b border-(--site-border) px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="site-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
                        <Icon name="user" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {displayName}
                        </p>
                        {userEmail && displayName !== userEmail ? (
                          <p className="site-muted mt-0.5 truncate text-xs">
                            {userEmail}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/jobs"
                      onClick={closeProfile}
                      className="group mx-2 flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition hover:bg-(--site-panel) hover:text-(--site-accent)"
                      role="menuitem"
                    >
                      <span className="site-border site-panel flex h-8 w-8 items-center justify-center rounded-md border transition group-hover:border-(--site-accent)">
                        <Icon name="briefcase" />
                      </span>
                      Switch to User View
                    </Link>

                    <div className="mx-4 my-1 border-t border-(--site-border)" />

                    {accountMenuItems.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeProfile}
                        className="group mx-2 flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition hover:bg-(--site-panel) hover:text-(--site-accent)"
                        role="menuitem"
                      >
                        <span className="site-border site-panel flex h-8 w-8 items-center justify-center rounded-md border transition group-hover:border-(--site-accent)">
                          <Icon name={item.icon} />
                        </span>
                        {item.label}
                      </Link>
                    ))}

                    <ThemeToggle variant="menu" />
                  </div>

                  <div className="border-t border-(--site-border) pt-1">
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="group mx-2 flex w-[calc(100%-1rem)] items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-medium transition hover:bg-(--site-panel) hover:text-(--site-accent)"
                      role="menuitem"
                    >
                      <span className="site-border site-panel flex h-8 w-8 items-center justify-center rounded-md border transition group-hover:border-(--site-accent)">
                        <Icon name="logOut" />
                      </span>
                      Sign Out
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
