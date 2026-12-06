import { z } from "zod";

/**
 * Shared contract between the browser and the Netlify functions (v2 certification build).
 * Kept free of JSON/data imports so the server bundle stays small.
 */
export const AI_MODEL = "claude-opus-5-5";
export const FIELD_KEYS = ["scope", "verification", "notMine"] as const;
export type FieldKey = (typeof FIELD_KEYS)[number];
export const MIN_PROJECT_FIELD_LENGTH = 15;
export const MAX_PROJECT_FIELD_LENGTH = 1500;

export const projectEntrySchema = z.object({
  title: z.string().trim().min(3).max(200),
  period: z.string().trim().max(100),
  scope: z.string().trim().min(MIN_PROJECT_FIELD_LENGTH).max(MAX_PROJECT_FIELD_LENGTH),
  verification: z.string().trim().min(MIN_PROJECT_FIELD_LENGTH).max(MAX_PROJECT_FIELD_LENGTH),
  notMine: z.string().trim().min(MIN_PROJECT_FIELD_LENGTH).max(MAX_PROJECT_FIELD_LENGTH),
  portfolio: z.string().trim().max(300),
});
export type ProjectEntry = z.infer<typeof projectEntrySchema>;

export const evaluateRequestSchema = z.object({
  jobTitle: z.string().trim().min(1).max(200),
  projects: z.array(projectEntrySchema).min(1).max(2),
  ownAnswer: z.string().trim().max(12000),
  finalAnswer: z.string().trim().max(12000),
});
export type EvaluateRequest = z.infer<typeof evaluateRequestSchema>;

/** Output format requested from the model (structured outputs). */
export const evaluationOutputSchema = z.object({
  fields: z.array(
    z.object({
      project: z.number().int(),
      key: z.enum(FIELD_KEYS),
      kind: z.enum(["concrete", "vague"]),
      reason: z.string(),
      ask: z.string(),
    }),
  ),
  scopeChanges: z.array(
    z.object({
      own: z.string(),
      final: z.string(),
      comment: z.string(),
    }),
  ),
  summary: z.string(),
});
export type EvaluationOutput = z.infer<typeof evaluationOutputSchema>;

export type EvaluationSource = "ai" | "prepared" | "rules";
export type Evaluation = EvaluationOutput & {
  source: EvaluationSource;
  model?: string;
  at: string;
  /** Short reason why the AI result is not shown, for fallback sources. */
  fallbackReason?: string;
};

/** The card may still be incomplete when the candidate asks the assistant, so no minimum lengths. */
export const assistProjectSchema = z.object({
  title: z.string().trim().max(200),
  period: z.string().trim().max(100),
  scope: z.string().trim().max(MAX_PROJECT_FIELD_LENGTH),
  verification: z.string().trim().max(MAX_PROJECT_FIELD_LENGTH),
  notMine: z.string().trim().max(MAX_PROJECT_FIELD_LENGTH),
  portfolio: z.string().trim().max(300),
});
export type AssistProject = z.infer<typeof assistProjectSchema>;

export const assistRequestSchema = z.object({
  jobTitle: z.string().trim().min(1).max(200),
  answer: z.string().trim().min(20).max(12000),
  projects: z.array(assistProjectSchema).max(2).default([]),
});
export const assistOutputSchema = z.object({ answer: z.string() });
