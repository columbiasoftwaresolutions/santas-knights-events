import { shortDate } from "@/lib/dates";

import type { Filters } from "./schema";

export interface ActiveFilter {
  key: keyof Filters;
  label: string;
}

// The filters a visitor has set, in plain words. Drives the mobile summary and the
// empty-state "remove" links.
export function activeFilters(filters: Filters): ActiveFilter[] {
  const out: ActiveFilter[] = [];
  if (filters.q) out.push({ key: "q", label: `“${filters.q}”` });
  if (filters.borough) out.push({ key: "borough", label: filters.borough });
  if (filters.activity) out.push({ key: "activity", label: filters.activity });
  if (filters.day) out.push({ key: "day", label: shortDate(filters.day) });
  if (filters.time) out.push({ key: "time", label: filters.time });
  return out;
}

export function filterSummary(filters: Filters): string {
  return activeFilters(filters)
    .map((filter) => filter.label)
    .join(", ");
}
