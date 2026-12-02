import type { Activity } from "@/lib/events/schema";

const MARTIAL_DISCIPLINES = [
  ["tai-chi", "Tai chi"],
  ["qigong", "Qigong"],
  ["self-defense", "Self-defense"],
  ["boxing", "Boxing"],
  ["muay-thai", "Muay Thai"],
  ["kickboxing", "Kickboxing"],
  ["karate", "Karate"],
  ["judo", "Judo"],
  ["taekwondo", "Taekwondo"],
  ["kung-fu", "Kung fu"],
  ["brazilian-jiu-jitsu", "Brazilian jiu-jitsu"],
  ["mixed-martial-arts", "Mixed martial arts"],
  ["fencing", "Fencing"],
  ["medieval-combat", "Medieval combat"],
  ["wrestling", "Wrestling"],
  ["capoeira", "Capoeira"],
] as const;

export type DisciplineSlug = (typeof MARTIAL_DISCIPLINES)[number][0];

// Order matters: the first match wins, so specific styles come before general ones
// ("kickboxing" before "boxing", "tai chi" before generic "martial").
const RULES: ReadonlyArray<readonly [DisciplineSlug, RegExp]> = [
  ["kickboxing", /\bkick[- ]?boxing\b/i],
  ["muay-thai", /\bmuay[- ]?thai\b/i],
  ["boxing", /\bboxing\b/i],
  ["tai-chi", /\btai[- ]?chi\b/i],
  ["qigong", /\b(qi[- ]?gong|chi[- ]?kung)\b/i],
  ["brazilian-jiu-jitsu", /\b(bjj|brazilian jiu[- ]?jitsu|jiu[- ]?jitsu|jujutsu|ju-jitsu)\b/i],
  ["judo", /\bjudo\b/i],
  ["karate", /\bkarate\b/i],
  ["taekwondo", /\b(taekwondo|tae kwon do)\b/i],
  ["kung-fu", /\b(kung[- ]?fu|wushu|wing chun)\b/i],
  ["mixed-martial-arts", /\b(mma|mixed martial arts)\b/i],
  ["fencing", /\bfencing\b/i],
  ["medieval-combat", /\b(medieval combat|gladiator|armored (combat|practice)|hema|longsword)\b/i],
  ["wrestling", /\bwrestling\b/i],
  ["capoeira", /\bcapoeira\b/i],
  ["self-defense", /\b(self[- ]?defen[cs]e|krav maga)\b/i],
];

export function classifyDiscipline(text: string): DisciplineSlug | null {
  for (const [slug, pattern] of RULES) if (pattern.test(text)) return slug;
  return null;
}

// Slugs are seeded by the ingest runner before it writes any listings.
const FITNESS_RULES = [
  ["martial-arts", "Martial arts", /\bmartial arts\b/i],
  ["yoga", "Yoga", /\b(yoga|hatha flow)\b/i],
  ["pilates", "Pilates", /\bpilates\b/i],
  [
    "running",
    "Running",
    /\b(running|jogging|[0-9]+k run|5k|parkrun|(?:open|fun|night|trail|group) run)\b/i,
  ],
  [
    "walking-and-hiking",
    "Walking and hiking",
    /\b(walking|fitness walk|power walk|hike|hiking)\b/i,
  ],
  ["dance", "Dance", /\b(danc(?:e|ing)|zumba|ballet|bollyx|ballroom|bodyroll|lablast)\b/i],
  ["cycling", "Cycling", /\b(cycling|biking|bike ride|learn to ride|spin class)\b/i],
  ["swimming", "Swimming", /\b(swimming|swim|aquatics|aqua aerobics|water aerobics)\b/i],
  [
    "team-sports",
    "Team sports",
    /\b(basketball|soccer|football|volleyball|baseball|softball|rugby|hockey|lacrosse|netball|cricket|futsal|kickball)\b/i,
  ],
  [
    "strength-and-conditioning",
    "Strength and conditioning",
    /\b(strength|conditioning|bodyweight|cardio|circuit training|boot ?camp|aerobics|fitness class|total body|forest fitness|strong nation|weight ?lifting|calisthenics|hiit)\b/i,
  ],
  ["other", "Other", /\b(tennis|pickleball|badminton|double dutch|ice skating|gymnastics)\b/i],
] as const satisfies ReadonlyArray<readonly [string, Activity, RegExp]>;

export const DISCIPLINES = [
  ...MARTIAL_DISCIPLINES,
  ...FITNESS_RULES.map(([slug, name]) => [slug, name] as const),
];

// The event title identifies the activity. A class description can mention
// several other activities, and Parks categories can include unrelated tags.
export function classifyFitnessTitle(title: string): (typeof DISCIPLINES)[number][0] | null {
  if (
    /\b(story[ -]?time|book club|crafts?|concert|recital|performance|showcase|screening|viewing party|watch party|parade|talks?|lectures?|panels?|seminars?|film|movie|piping plover|(?:walking|history|historic) tours?)\b/i.test(
      title,
    )
  )
    return null;

  return (
    classifyDiscipline(title) ??
    FITNESS_RULES.find(([, , pattern]) => pattern.test(title))?.[0] ??
    null
  );
}

export function activityForDiscipline(name: string | null): Activity {
  const fitness = FITNESS_RULES.find(([, activity]) => activity === name);
  if (fitness) return fitness[1];
  const martial = MARTIAL_DISCIPLINES.find(([, discipline]) => discipline === name)?.[0];
  if (martial === "boxing" || martial === "kickboxing") return "Boxing";
  if (martial === "tai-chi" || martial === "qigong") return "Tai chi";
  return martial ? "Martial arts" : "Other";
}
