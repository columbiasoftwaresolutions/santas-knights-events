import { describe, expect, it } from "vitest";

import {
  activityForDiscipline,
  classifyDiscipline,
  classifyFitnessTitle,
  DISCIPLINES,
} from "./taxonomy";

describe("fitness titles", () => {
  it.each([
    ["Gentle Yoga", "Yoga"],
    ["NYRR Open Run: Canarsie Park", "Running"],
    ["Monthly Nature Exploration Hike Series", "Walking and hiking"],
    ["Strong & Balanced Circuit Training", "Strength and conditioning"],
    ["Zumba Gold", "Dance"],
    ["Mat Pilates", "Pilates"],
    ["Learn to Ride: Kids", "Cycling"],
    ["Children's Learn to Swim", "Swimming"],
    ["Holiday Volleyball Tournament", "Team sports"],
    ["Qigong for Beginners", "Tai chi"],
    ["Youth Kickboxing", "Boxing"],
    ["Open Mat Judo", "Martial arts"],
  ])("classifies %s as %s", (title, activity) => {
    const slug = classifyFitnessTitle(title);
    const name = DISCIPLINES.find(([key]) => key === slug)?.[1] ?? null;
    expect(activityForDiscipline(name)).toBe(activity);
  });

  it.each([
    "Toddler Storytime: Yoga and Movement",
    "Walking Tour of the Historic District",
    "Summer Dance Concert",
    "Basketball Film Screening",
    "Swimming Safety Talk",
    "Yoga-Inspired Crafts",
    "Piping Plover Fencing",
  ])("does not list %s as exercise", (title) => {
    expect(classifyFitnessTitle(title)).toBeNull();
  });
});

describe("classifyDiscipline", () => {
  it("recognizes the disciplines we list", () => {
    expect(classifyDiscipline("Kid's Karate")).toBe("karate");
    expect(classifyDiscipline("Youth Boxing Fitness")).toBe("boxing");
    expect(classifyDiscipline("Tai Chi for Beginners")).toBe("tai-chi");
    expect(classifyDiscipline("Brazilian Jiu-Jitsu drop-in")).toBe("brazilian-jiu-jitsu");
    expect(classifyDiscipline("Women's Medieval Combat & Fitness")).toBe("medieval-combat");
  });

  it("prefers the specific style", () => {
    expect(classifyDiscipline("Chelsea Cardio Kickboxing")).toBe("kickboxing");
    expect(classifyDiscipline("Striking: Boxing and Kickboxing")).toBe("kickboxing");
  });

  it("does not match inside other words", () => {
    expect(classifyDiscipline("Filmmaking workshop")).toBeNull();
    expect(classifyDiscipline("Shadowboxing with Jessie")).toBeNull();
    expect(classifyDiscipline("Zumba")).toBeNull();
  });
});
