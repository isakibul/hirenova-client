"use client";

import ConfirmDialog from "@components/ConfirmDialog";
import Icon from "@components/Icon";
import { CardListSkeleton, MetricSkeleton } from "@components/Skeleton";
import StatusNotice from "@components/StatusNotice";
import { requestJson } from "@lib/clientApi";
import { formatDate } from "@lib/ui";
import Link from "next/link";
import { useEffect, useState } from "react";

function getStatusClass(status) {
  if (status === "hired" || status === "shortlisted") return "site-success";
  if (status === "rejected") return "site-danger";
  return "site-badge";
}

export default function ApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingWithdraw, setPendingWithdraw] = useState(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  useEffect(() => {
    async function loadApplications() {
      setIsLoading(true);
      try {
        const body = await requestJson(
          "/applications/me",
          {},
          "Unable to load applications.",
        );
        setApplications(body.data ?? []);
      } catch (caughtError) {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Unable to load applications.",
        );
      } finally {
        setIsLoading(false);
      }
    }

    void loadApplications();
  }, []);

  async function handleConfirmWithdraw() {
    const applicationId = pendingWithdraw?.id ?? pendingWithdraw?._id;
    if (!applicationId) {
      return;
    }

    setIsWithdrawing(true);
    setError("");
    setNotice("");
    try {
      await requestJson(
        `/applications/${applicationId}`,
        { method: "DELETE" },
        "Unable to withdraw application.",
      );
      setApplications((current) =>
        current.filter((item) => (item.id ?? item._id) !== applicationId),
      );
      setPendingWithdraw(null);
      setNotice("Application withdrawn.");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to withdraw application.",
      );
    } finally {
      setIsWithdrawing(false);
    }
  }

  const activeCount = applications.filter(
    (application) => !["rejected", "hired"].includes(application.status),
  ).length;

  return (
    <section className="site-section py-12">
      <div className="site-container">
        <p className="site-accent text-xs font-semibold uppercase tracking-widest">
          Jobseeker
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Applications
        </h1>
        <p className="site-muted mt-2 max-w-2xl text-sm leading-6">
          Follow each role from submission through final decision.
        </p>

        <div className="mt-6 grid items-stretch gap-3 sm:grid-cols-3">
          {isLoading ? (
            <MetricSkeleton count={3} />
          ) : (
            <>
              <div className="site-border site-panel h-full rounded-lg border p-4">
                <p className="site-muted text-xs font-medium">Total</p>
                <p className="mt-2 text-2xl font-semibold">{applications.length}</p>
              </div>
              <div className="site-border site-panel h-full rounded-lg border p-4">
                <p className="site-muted text-xs font-medium">Active</p>
                <p className="mt-2 text-2xl font-semibold">{activeCount}</p>
              </div>
              <div className="site-border site-panel h-full rounded-lg border p-4">
                <p className="site-muted text-xs font-medium">Latest</p>
                <p className="mt-2 text-2xl font-semibold">
                  {applications[0] ? formatDate(applications[0].createdAt) : "None"}
                </p>
              </div>
            </>
          )}
        </div>

        <StatusNotice>{error}</StatusNotice>
        <StatusNotice tone="success">{notice}</StatusNotice>

        <div className="mt-6 grid items-stretch gap-4 md:grid-cols-2">
          {isLoading ? (
            <CardListSkeleton count={4} />
          ) : applications.length === 0 ? (
            <div className="site-border site-card rounded-lg border p-6 md:col-span-2">
              <div className="site-badge inline-flex h-10 w-10 items-center justify-center rounded-md">
                <Icon name="file" />
              </div>
              <p className="mt-4 font-semibold">No applications yet</p>
              <p className="site-muted mt-2 text-sm leading-6">
                Apply to roles that match your profile and they will appear here.
              </p>
            </div>
          ) : (
            applications.map((application) => {
              const job = application.job ?? {};
              const jobId = job._id ?? job.id;
              const applicationId = application.id ?? application._id;
              const canWithdraw = ["submitted", "reviewing"].includes(
                application.status ?? "submitted",
              );

              return (
                <article
                  key={applicationId}
                  className="site-border site-card flex h-full flex-col justify-between gap-4 rounded-lg border p-5 transition hover:border-[var(--site-accent)]"
                >
                  <div className="grid gap-4 md:grid-cols-[1fr_140px] md:items-start">
                    <div>
                      {jobId ? (
                        <Link
                          href={`/jobs/${jobId}`}
                          className="site-link text-lg font-semibold hover:text-(--site-accent)"
                        >
                          {job.title ?? "Untitled job"}
                        </Link>
                      ) : (
                        <p className="text-lg font-semibold">
                          {job.title ?? "Untitled job"}
                        </p>
                      )}
                      <p className="site-muted mt-1 text-sm">
                        {job.location ?? "Location not set"} · Applied{" "}
                        {formatDate(application.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-md border px-3 py-2 text-center text-xs font-semibold capitalize ${getStatusClass(application.status)}`}
                    >
                      {application.status ?? "submitted"}
                    </span>
                  </div>

                  {canWithdraw ? (
                    <div className="site-border flex items-center justify-end border-t pt-3">
                      <button
                        type="button"
                        onClick={() => setPendingWithdraw(application)}
                        className="site-border site-field inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:border-red-400 hover:bg-red-50"
                      >
                        Withdraw Application
                      </button>
                    </div>
                  ) : null}
                </article>
              );
            })
          )}
        </div>

        {pendingWithdraw ? (
          <ConfirmDialog
            title="Withdraw application?"
            icon="trash"
            tone="danger"
            confirmLabel="Withdraw"
            pendingLabel="Withdrawing"
            isPending={isWithdrawing}
            onCancel={() => setPendingWithdraw(null)}
            onConfirm={handleConfirmWithdraw}
          >
            Withdraw your application for{" "}
            <strong>{pendingWithdraw.job?.title ?? "this role"}</strong>? You
            can re-apply later if the role is still open.
          </ConfirmDialog>
        ) : null}
      </div>
    </section>
  );
}
