import {
  AI_MODEL,
  FIELD_KEYS,
  evaluationOutputSchema,
  type EvaluateRequest,
  type Evaluation,
  type EvaluationOutput,
  type AssistProject,
  type ProjectEntry,
} from "./ai-schema";
import { projectCardFor } from "./project-cards";

const CACHE_PREFIX = "doroboty-ai-ocena:v1:";
const REQUEST_TIMEOUT_MS = 60_000;

/** Stable key for an exact input: any change in the candidate's text triggers a new evaluation. */
export function evaluationKey(input: EvaluateRequest) {
  const raw = JSON.stringify(input);
  let hash = 5381;
  for (let i = 0; i < raw.length; i++) hash = ((hash << 5) + hash + raw.charCodeAt(i)) | 0;
  return `${CACHE_PREFIX}${(hash >>> 0).toString(36)}-${raw.length}`;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function cachedEvaluation(input: EvaluateRequest): Evaluation | null {
  try {
    const raw = storage()?.getItem(evaluationKey(input));
    return raw ? (JSON.parse(raw) as Evaluation) : null;
  } catch {
    return null;
  }
}

function remember(input: EvaluateRequest, evaluation: Evaluation) {
  try {
    storage()?.setItem(evaluationKey(input), JSON.stringify(evaluation));
  } catch {
    /* storage unavailable: the evaluation stays in memory only */
  }
}

const failureMessages: Record<string, string> = {
  ai_unavailable: "brak klucza API na serwerze",
  rate_limited: "przekroczony limit zapytań, spróbuj za chwilę",
  invalid_input: "nieprawidłowe dane karty",
  timeout: "AI nie odpowiedziało w czasie",
  network: "brak połączenia z funkcją AI",
};

async function post(path: string, body: unknown) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data: unknown = await response.json().catch(() => ({}));
    if (!response.ok) {
      const code = (data as { error?: string }).error ?? `http_${response.status}`;
      throw new Error(failureMessages[code] ?? `błąd funkcji AI (${code})`);
    }
    return data;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError")
      throw new Error(failureMessages.timeout);
    if (error instanceof TypeError) throw new Error(failureMessages.network);
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
}

/** Calls the AI function; on any failure returns a labelled fallback instead of throwing. */
export async function evaluateCard(
  input: EvaluateRequest,
  candidateId: string,
  { force = false } = {},
): Promise<Evaluation> {
  if (!force) {
    const cached = cachedEvaluation(input);
    if (cached?.source === "ai") return cached;
  }
  try {
    const data = (await post("/api/ocen-karte", input)) as EvaluationOutput & { model?: string };
    const parsed = evaluationOutputSchema.parse(data);
    const evaluation: Evaluation = {
      ...normalize(parsed, input.projects),
      source: "ai",
      model: data.model ?? AI_MODEL,
      at: new Date().toISOString(),
    };
    remember(input, evaluation);
    return evaluation;
  } catch (error) {
    return fallbackEvaluation(input, candidateId, (error as Error).message);
  }
}

/** Keeps exactly one entry per field, in card order, even if the model skipped or repeated one. */
function normalize(output: EvaluationOutput, projects: ProjectEntry[]): EvaluationOutput {
  const fields = projects.flatMap((project, index) =>
    FIELD_KEYS.map((key) => {
      const found = output.fields.find((f) => f.project === index + 1 && f.key === key);
      return (
        found ?? {
          project: index + 1,
          key,
          ...ruleField(project[key]),
        }
      );
    }),
  );
  return { ...output, fields };
}

const CONCRETE_PATTERNS = [
  /\d/,
  /\bprzed\b.*\bpo\b/i,
  /\b(zaprojektował|napisał|zbudował|przygotował|przeprowadził|zdefiniował|porównał|zmierzył|policzył|ustawił|wdrożył)\w*/i,
  /\b(zespół|dział|analityk|programist)\w*\b.*\b(zrobił|przygotował|napisał|odpowiadał)\w*/i,
];
const VAGUE_PATTERNS = [
  /\b(znacząc|wyraźnie|bardzo dobrze|zadowolon|uczestniczył|byłe?m zaangażowan|pomagał|usprawnił)\w*/i,
];

function ruleField(text: string) {
  const concrete =
    CONCRETE_PATTERNS.some((p) => p.test(text)) &&
    !(VAGUE_PATTERNS.some((p) => p.test(text)) && !/\d/.test(text));
  return concrete
    ? {
        kind: "concrete" as const,
        reason: "Reguła awaryjna: jest liczba albo nazwane działanie.",
        ask: "",
      }
    : {
        kind: "vague" as const,
        reason: "Reguła awaryjna: brak liczby, porównania i nazwanego własnego działania.",
        ask: "co dokładnie zrobił(a) Pan/Pani sam(a) i jak sprawdził(a) efekt?",
      };
}

/** Prepared labels for the seeded scenario card, otherwise a transparent rule-based fallback. */
export function fallbackEvaluation(
  input: EvaluateRequest,
  candidateId: string,
  fallbackReason: string,
): Evaluation {
  const at = new Date().toISOString();
  const prepared = projectCardFor(candidateId);
  const matchesPrepared =
    prepared &&
    prepared.projects.length === input.projects.length &&
    prepared.projects.every((p, i) =>
      p.fields.every((f) => input.projects[i][f.key].trim() === f.text.trim()),
    );
  if (prepared && matchesPrepared) {
    return {
      source: "prepared",
      at,
      fallbackReason,
      summary: "",
      scopeChanges: [],
      fields: prepared.projects.flatMap((project, index) =>
        project.fields.map((f) => ({
          project: index + 1,
          key: f.key,
          kind: f.kind,
          reason: "Oznaczenie przygotowane ręcznie (wersja v1).",
          ask: f.ask ?? "",
        })),
      ),
    };
  }
  return {
    source: "rules",
    at,
    fallbackReason,
    summary: "",
    scopeChanges: [],
    fields: input.projects.flatMap((project, index) =>
      FIELD_KEYS.map((key) => ({ project: index + 1, key, ...ruleField(project[key]) })),
    ),
  };
}

/** The assistant also gets the project card typed so far, to keep the answer consistent with it. */
export async function assistAnswer(
  jobTitle: string,
  answer: string,
  projects: AssistProject[] = [],
) {
  const data = (await post("/api/asystent-pisania", { jobTitle, answer, projects })) as {
    answer?: string;
  };
  if (!data.answer) throw new Error("asystent nie zwrócił tekstu");
  return data.answer;
}
