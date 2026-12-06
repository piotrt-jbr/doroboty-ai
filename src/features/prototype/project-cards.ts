import { z } from "zod";
import cards from "./data/project-cards.json" with { type: "json" };

/**
 * Karta dwóch największych projektów kandydata (prototyp Case Forge).
 * v2: karta seedowanego kandydata (Marek) i ręczne oznaczenia z v1. Oznaczenia służą tylko
 * jako fallback, gdy funkcja AI jest niedostępna; zwykle ocenia je Claude (ai-client.ts).
 */
const fieldSchema = z.object({
  key: z.enum(["scope", "verification", "notMine"]),
  kind: z.enum(["concrete", "vague"]),
  text: z.string().trim().min(10).max(2000),
  ask: z.string().trim().min(5).max(500).optional(),
});
const projectSchema = z.object({
  title: z.string().trim().min(3).max(200),
  period: z.string().trim().min(3).max(100),
  fields: z.array(fieldSchema).length(3),
  portfolio: z.object({
    label: z.string().trim().min(3).max(200),
    note: z.string().trim().max(500),
  }),
});
const cardSchema = z.object({
  candidateId: z.string().min(1),
  projects: z.array(projectSchema).length(2),
});
export const projectCardsSchema = z.array(cardSchema);

export type ProjectCard = z.infer<typeof cardSchema>;
export type ProjectField = z.infer<typeof fieldSchema>;

const projectCards = projectCardsSchema.parse(cards);

export const fieldLabels: Record<ProjectField["key"], string> = {
  scope: "Własny zakres",
  verification: "Jak sprawdził(a), że działa",
  notMine: "Czego nie robił(a) sam(a)",
};

export function projectCardFor(candidateId: string): ProjectCard | undefined {
  return projectCards.find((card) => card.candidateId === candidateId);
}

export function concreteCount(card: ProjectCard) {
  const fields = card.projects.flatMap((project) => project.fields);
  return { concrete: fields.filter((f) => f.kind === "concrete").length, total: fields.length };
}
