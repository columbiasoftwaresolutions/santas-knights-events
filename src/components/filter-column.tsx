import Link from "next/link";

import { toggleHref } from "@/lib/events/params";
import type { Filters } from "@/lib/events/schema";

export interface Facet {
  key: keyof Filters;
  title: string;
  options: { value: string; label: string; count: number }[];
}

// idPrefix keeps element ids unique when the column is rendered twice (phone and desktop).
export function FilterColumn({
  facets,
  filters,
  idPrefix,
}: {
  facets: Facet[];
  filters: Filters;
  idPrefix: string;
}) {
  return (
    <div className="grid gap-7 sm:grid-cols-2">
      {facets
        .filter((f) => f.options.length > 0)
        .map((f) => (
          <section
            key={f.key}
            className={f.key === "time" ? "sm:col-span-2" : undefined}
            aria-labelledby={`${idPrefix}-${f.key}`}
          >
            <h2 id={`${idPrefix}-${f.key}`} className="type-label text-muted-foreground">
              {f.title}
            </h2>
            <ul
              className={
                f.key === "time"
                  ? "mt-2 grid gap-x-4 border-t border-rule sm:grid-cols-3"
                  : "mt-2 border-t border-rule"
              }
            >
              {f.options.map((o) => {
                const on = (filters[f.key] ?? "") === o.value;
                // An option that would come up empty is greyed, so the visitor knows before the tap.
                // The group is named: the column sits inside the Filters disclosure, itself a group,
                // and an unnamed one would underline every option when the panel is pointed at.
                const empty = o.count === 0 && !on;
                return (
                  <li key={o.value} className="border-b border-rule">
                    <Link
                      href={toggleHref(filters, f.key, o.value)}
                      aria-current={on ? "true" : undefined}
                      className={`group/option flex items-baseline justify-between gap-3 py-3 text-sm ${
                        empty ? "text-muted-foreground" : ""
                      }`}
                    >
                      <span className={`flex items-center gap-2 ${on ? "font-bold" : ""}`}>
                        {on && <span className="size-2 bg-primary" aria-hidden="true" />}
                        <span className="decoration-2 underline-offset-4 group-hover/option:underline group-active/option:underline">
                          {o.label}
                        </span>
                      </span>
                      <span className="text-muted-foreground">{o.count}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
    </div>
  );
}
