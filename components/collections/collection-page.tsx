import { cn } from "cn";
import { type ReactNode, Suspense } from "react";

import { CollectionViewedTracker } from "@/components/analytics/trackers";
import { CollectionActiveFilters } from "@/components/collections/active-filters";
import { BrowseResultsFallback } from "@/components/collections/browse";
import { BrowseGridSkeleton } from "@/components/collections/browse-grid";
import { CollectionBrowseFrame } from "@/components/collections/collection-browse-provider";
import { CollectionFiltersSkeleton } from "@/components/collections/filters";
import { PublishedCollectionFilters } from "@/components/collections/filters-client";
import { CollectionScrollMemory } from "@/components/collections/scroll-memory";
import { BrowseToolbar, BrowseToolbarFallback } from "@/components/collections/toolbar";
import { BreadcrumbSchema } from "@/components/schema/breadcrumb-schema";
import { CollectionSchema } from "@/components/schema/collection-schema";
import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import { Page } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";
import { PRODUCTS_PER_PAGE } from "@/lib/collections";
import { getCollectionProductCounts } from "@/lib/collections/server";
import type { Collection, SortValue } from "@/lib/collections/types";
import { getCollectionTabs } from "@/lib/nav";

interface CollectionLayoutProps {
  children: ReactNode;
  collection: Collection;
  handle: string;
  sortExclude?: SortValue[];
}

// The static and refine routes share this layout, so the toolbar and filter sheet stay mounted when a filter switches between them.
export function CollectionLayout({
  children,
  collection,
  handle,
  sortExclude,
}: CollectionLayoutProps) {
  return (
    <>
      {collection.id ? (
        <CollectionViewedTracker collection={{ handle: collection.handle, id: collection.id }} />
      ) : null}
      <Page className="flex flex-1 flex-col pt-6">
        <CollectionScrollMemory />
        <CollectionBrowseFrame handle={handle} path={`/collections/${handle}`}>
          <CollectionHeader collection={collection} handle={handle} homeLabel="Home" />
          <Container>
            <CollectionTabs activeHandle={handle} />
          </Container>
          <div
            className="sticky top-(--header-offset,var(--header-bar-h)) z-(--z-mega) mt-6 border-b border-rule bg-paper py-2 transition-[top] duration-(--motion-base) ease-(--ease-standard) in-[[data-header-hidden]]:transition-none motion-reduce:transition-none"
            data-slot="browse-controls"
          >
            <Container>
              <div className="grid gap-2">
                <BrowseToolbar
                  filters={<PublishedCollectionFilters fallback={<CollectionFiltersSkeleton />} />}
                  sortExclude={sortExclude}
                />
                <CollectionActiveFilters />
              </div>
            </Container>
          </div>
          <div className="mt-2 flex flex-1 flex-col desktop:mt-4">{children}</div>
        </CollectionBrowseFrame>
      </Page>
    </>
  );
}

interface CollectionBrowseBoundaryProps {
  children: ReactNode;
}

// Wraps every collection page's results; the first filter from the default view shows this grid skeleton while the refine route loads, and later changes keep the current grid.
export function CollectionBrowseBoundary({ children }: CollectionBrowseBoundaryProps) {
  return <Suspense fallback={<BrowseResultsFallback />}>{children}</Suspense>;
}

// The static default view otherwise renders from the client cache for any search string; reading search params makes the router ask the server, which proxy.ts rewrites to the refine route.
export function SearchParamsProbe({ searchParams }: { searchParams: Promise<unknown> }) {
  return (
    <Suspense fallback={null}>
      <SearchParamsRead searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchParamsRead({ searchParams }: { searchParams: Promise<unknown> }) {
  await searchParams;
  return null;
}

export function CollectionDetailSkeleton() {
  return (
    <Page aria-busy="true" className="flex flex-1 flex-col pt-6">
      <Container>
        <div className="flex flex-nowrap gap-x-6 overflow-hidden">
          {[56, 44, 38, 48, 42, 60, 66, 48, 82, 38, 42].map((width, index) => (
            <Skeleton className="h-9" key={index} style={{ width }} />
          ))}
        </div>
      </Container>
      <div className="mt-6 border-b border-rule bg-paper pb-2">
        <Container>
          <BrowseToolbarFallback />
        </Container>
      </div>
      <div className="mt-2 flex flex-1 flex-col desktop:mt-4">
        <BrowseGridSkeleton count={PRODUCTS_PER_PAGE} />
      </div>
    </Page>
  );
}

async function CollectionTabs({ activeHandle }: { activeHandle: string }) {
  const tabs = getCollectionTabs(activeHandle);
  const counts = await getCollectionProductCounts(
    tabs.map((tab) => tab.href.slice("/collections/".length)),
  );
  const activeHref = `/collections/${activeHandle}`;

  return (
    <nav
      aria-label="Collections"
      className="relative flex min-w-0 flex-nowrap items-center gap-x-6 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((tab) => {
        const handle = tab.href.slice("/collections/".length);
        const count = counts[handle];
        const active = tab.href === activeHref;
        if (count === 0 && !active) return null;
        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={cn(
              "type-caption focus-ring flex min-h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 transition-colors",
              active ? "text-ink-strong" : "text-ink-muted hover:text-ink",
            )}
            href={tab.href}
            key={tab.href}
          >
            <span className={active ? "underline decoration-1 underline-offset-4" : undefined}>
              {tab.label}
            </span>
            {count !== null && count !== undefined ? (
              <span className="type-label tabular-nums text-ink-muted">
                {count}
                <span className="sr-only"> products</span>
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function CollectionHeader({
  collection,
  handle,
  homeLabel,
}: {
  collection: Collection;
  handle: string;
  homeLabel: string;
}) {
  const { title, description, updatedAt } = collection;

  const breadcrumbItems = [
    { name: homeLabel, path: "/" },
    { name: title, path: `/collections/${handle}` },
  ];

  return (
    <>
      <BreadcrumbSchema items={breadcrumbItems} />
      <CollectionSchema collection={{ handle, title, description, updatedAt }} />
      <h1 className="sr-only type-h2">{title}</h1>
    </>
  );
}
