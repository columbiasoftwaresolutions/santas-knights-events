import { nyInstant } from "@/lib/dates";
import { isIsoDate } from "@/lib/listings/schema";
import { normalizeSourceUrl } from "@/lib/listings/url";

import { listingPayload, occurrence } from "../build";
import { fetchText, type FetchImpl } from "../http";
import { containsQuote, htmlToText } from "../quote";
import { stringRow } from "../rows";
import { classifyFitnessTitle } from "../taxonomy";
import type { Candidate, Source, SourceDef, SourceResult } from "../types";

// NYC Parks public events (next 14 days), read through the NYC Open Data copy.
// Parks' own /xml/ feed carries the same rows but its robots.txt disallows /xml/.
const ROW_LIMIT = 2000;
export const PARKS_EVENTS_URL = `https://data.cityofnewyork.us/resource/w3wp-dpdi.json?$limit=${ROW_LIMIT}`;

const SHAPE_UP_POLICY_URL = "https://portal.311.nyc.gov/article/?kanumber=KA-02732";
const SHAPE_UP_QUOTE =
  "Through Shape Up NYC, the Department of Parks and Recreation offers free fitness classes every week at recreation centers and other locations across the five boroughs.";

const DEF: SourceDef = {
  slug: "parks-events",
  name: "NYC Parks events",
  url: "https://data.cityofnewyork.us/d/w3wp-dpdi",
  method: "feed",
  cadence: "daily",
};

interface ParksRow {
  title?: string;
  guid?: string;
  description?: string;
  link?: { url?: string } | string;
  registration_url?: { url?: string } | string;
  registration_description?: string;
  parkids?: string;
  parknames?: string;
  location?: string;
  starttime?: string;
  endtime?: string;
  coordinates?: string;
  categories?: string;
}

const BOROUGH_BY_PARK_PREFIX = {
  M: "Manhattan",
  B: "Brooklyn",
  Q: "Queens",
  X: "Bronx",
  R: "Staten Island",
} as const;

const urlOf = (v: ParksRow["link"]) => (typeof v === "string" ? v : v?.url) ?? null;

// Require an affirmative participation claim. Ambiguous fees, trials, negation,
// and incidental freebies cannot establish that the ongoing class is free.
function hasAmbiguousCost(text: string): boolean {
  const rest = text.replace(/\b(?:no (?:cost|charge|fees?)|cost:\s*free)\b/gi, "");
  return /\$|\b(?:costs?|charges?|fees?|paid|trial|first|not|never|except|only|donations?|members?|membership)\b/i.test(
    rest,
  );
}

export function freeSentence(description: string): string | null {
  if (hasAmbiguousCost(description)) return null;
  if (/^(?:cost:\s*)?free[.!]?$/i.test(description.trim())) return description.trim();

  const sentences = description.replace(/\s+/g, " ").match(/[^.!?]+[.!?]?/g) ?? [];
  return (
    sentences
      .map((s) => s.trim())
      .find((s) =>
        /^(?:free to (?:join|attend|participate)[.!]?|(?:this |the |all )?(?:class(?:es)?|event(?:s)?|session(?:s)?|admission|participation) (?:is|are) (?:completely |100% )?(?:free(?: with registration)?|at no cost|at no charge)[.!]?)$/i.test(
          s,
        ),
      ) ?? null
  );
}

// Some program descriptions use a recurring free-participation sentence.
// Require the matching event title before that wording can establish cost.
const PARTICIPATION_WORDING = [
  [/^NYRR Open Run\b/i, /\bThe program is free and open to runners and walkers[^.!?]*\./i],
  [
    /^Forest Fitness$/i,
    /^Join us for a free, year-round [“"]Fitness at the Fort[”"] exercise program[^.!?]*!/i,
  ],
  [
    /^Harlem Run\b/i,
    /^Harlem Run brings free weekly and inclusive pacer-led runs and walks throughout Harlem\./i,
  ],
  [/^Walking Group$/i, /\bThis free walking program [^.!?]+[.!]/i],
] as const;

function localInstant(floating: string | undefined) {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}):[0-5]\d(?:\.\d+)?$/.exec(floating ?? "");
  return m && isIsoDate(m[1]!) ? nyInstant(m[1]!, m[2]!) : null;
}

function parksEventToCandidate(
  row: ParksRow,
  fetchedAt: string,
  shapeUpVerified: boolean,
): Candidate | null {
  const title = htmlToText(row.title ?? "").trim();
  const guid = row.guid?.trim();
  const categories = (row.categories ?? "").split("|").map((category) => category.trim());
  if (categories.includes("Virtual/Online Events") || /^virtual\b/i.test(title)) return null;
  const cancelled = /^cancel(?:l?ed|lation)\b/i.test(title);
  const discipline = classifyFitnessTitle(title);
  const sourceUrl = normalizeSourceUrl(urlOf(row.link) ?? "");
  const startsAt = localInstant(row.starttime);
  if (!title || !guid || !discipline || !sourceUrl || !startsAt) return null;

  const end = localInstant(row.endtime);
  const endsAt = end && Date.parse(end) > Date.parse(startsAt) ? end : null;
  const registrationUrl = normalizeSourceUrl(urlOf(row.registration_url) ?? "");
  const description = htmlToText(row.description ?? "").trim();
  const registrationNotes = htmlToText(row.registration_description ?? "").trim();
  const unambiguous = !cancelled && !hasAmbiguousCost(`${description} ${registrationNotes}`);
  const wording = PARTICIPATION_WORDING.find(([pattern]) => pattern.test(title))?.[1];
  const eventQuote = unambiguous
    ? (freeSentence(description) ??
      freeSentence(registrationNotes) ??
      wording?.exec(description)?.[0])
    : null;
  // The Parks tag establishes program membership. Only the current NYC311
  // wording establishes that participation in those classes is free.
  const programQuote =
    unambiguous && shapeUpVerified && registrationUrl && categories.includes("Shape Up NYC")
      ? SHAPE_UP_QUOTE
      : null;
  const quote = eventQuote ?? programQuote;
  const [lat, lng] = (row.coordinates ?? "").split(",").map((n) => Number(n.trim() || NaN));
  const hasPoint =
    lat !== undefined &&
    lng !== undefined &&
    lat !== 0 &&
    lng !== 0 &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;
  const prefix = (row.parkids ?? "")
    .trim()
    .charAt(0)
    .toUpperCase() as keyof typeof BOROUGH_BY_PARK_PREFIX;

  const registered = registrationUrl !== null || /\bwith registration\b/i.test(quote ?? "");
  const cost = quote ? (registered ? "free_with_registration" : "free") : "unverified";
  return {
    listing: listingPayload({
      dedupe_key: `parks-event:${guid}`,
      external_id: guid,
      title,
      description,
      discipline_slug: discipline,
      venue: [row.location, row.parknames].filter(Boolean).join(", ") || null,
      borough: BOROUGH_BY_PARK_PREFIX[prefix] ?? null,
      latitude: hasPoint ? lat : null,
      longitude: hasPoint ? lng : null,
      source_url: sourceUrl,
      registration_url: registrationUrl,
      registration_notes: registrationNotes || null,
      cost_status: cost,
      status: cancelled ? "hidden" : "active",
    }),
    occurrences: [{ ...occurrence(startsAt, endsAt, guid), cancelled }],
    evidence: quote
      ? [
          {
            quote,
            url: eventQuote ? sourceUrl : SHAPE_UP_POLICY_URL,
            captured_at: fetchedAt,
            method: eventQuote ? "feed" : "html",
            supports_cost_status: cost,
          },
        ]
      : [],
  };
}

export function parseParksEvents(
  json: string,
  fetchedAt: string,
  shapeUpVerified = false,
): SourceResult {
  const parsed: unknown = JSON.parse(json);
  if (!Array.isArray(parsed)) throw new Error("Unexpected response from NYC Open Data");
  const rows = parsed as unknown[];
  const candidates = new Map<string, Candidate>();
  for (const row of rows) {
    const fields = stringRow(row, [
      "title",
      "guid",
      "description",
      "registration_description",
      "parkids",
      "parknames",
      "location",
      "starttime",
      "endtime",
      "coordinates",
      "categories",
    ]);
    if (!fields || typeof row !== "object" || row === null) continue;
    const raw = row as Record<string, unknown>;
    const link = (v: unknown): string | { url: string } | undefined => {
      if (typeof v === "string") return v;
      if (typeof v === "object" && v !== null && "url" in v && typeof v.url === "string")
        return { url: v.url };
      return undefined;
    };
    const c = parksEventToCandidate(
      { ...fields, link: link(raw.link), registration_url: link(raw.registration_url) },
      fetchedAt,
      shapeUpVerified,
    );
    if (!c) continue;
    const key = c.listing.dedupe_key;
    if (!candidates.has(key) || c.listing.status === "hidden") candidates.set(key, c);
  }
  return {
    fetched: rows.length,
    rejected: rows.length - candidates.size,
    candidates: [...candidates.values()],
    fetchedAt,
    incomplete: rows.length >= ROW_LIMIT,
  };
}

export function parksEvents(fetchImpl: FetchImpl = fetch): Source {
  return {
    def: DEF,
    collect: async () => {
      const fetchedAt = new Date().toISOString();
      const body = await fetchText(PARKS_EVENTS_URL, { fetchImpl, accept: "application/json" });
      const policy = await fetchText(SHAPE_UP_POLICY_URL, { fetchImpl, accept: "text/html" })
        .then((html) => containsQuote(htmlToText(html), SHAPE_UP_QUOTE))
        .catch(() => false);
      const result = parseParksEvents(body, fetchedAt, policy);
      return { ...result, incomplete: result.incomplete || !policy };
    },
  };
}
