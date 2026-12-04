import type { ReactNode } from "react";

import type { SortValue } from "@/lib/collections/types";

import { CardDensityToggle } from "./card-density-toggle";
import { CardViewToggle } from "./card-view-toggle";
import { FilterTrigger } from "./filter-trigger";
import { FilterSheet } from "./filters-client";
import { CollectionsSortOptions } from "./sort-options";

interface BrowseToolbarProps {
  filters: ReactNode;
  sortExclude?: SortValue[];
}

export function BrowseToolbar({ filters, sortExclude }: BrowseToolbarProps) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3" data-slot="browse-toolbar">
      <div className="flex min-w-0 items-center gap-1">
        <CardDensityToggle />
        <CardViewToggle />
      </div>
      <FilterSheet label="Filter" trigger={<FilterTrigger />}>
        <div className="grid gap-2 py-4">
          <p className="type-h4">Sort</p>
          <CollectionsSortOptions exclude={sortExclude} />
        </div>
        {filters}
      </FilterSheet>
    </div>
  );
}

export function BrowseToolbarFallback() {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3" data-slot="browse-toolbar">
      <div className="flex min-w-0 items-center gap-1">
        <CardDensityToggle />
        <CardViewToggle />
      </div>
      <span className="type-caption flex h-9 items-center">Filter</span>
    </div>
  );
}
