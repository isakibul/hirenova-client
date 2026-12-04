"use client";

import { Suspense } from "react";
import { RowListSkeleton } from "@components/Skeleton";
import MessagesClient from "./MessagesClient";

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <section className="site-section py-4">
          <div className="site-container">
            <div className="site-border site-card divide-y divide-[var(--site-border)] overflow-hidden rounded-lg border">
              <RowListSkeleton count={6} />
            </div>
          </div>
        </section>
      }
    >
      <MessagesClient />
    </Suspense>
  );
}
