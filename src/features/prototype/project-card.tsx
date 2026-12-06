import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cachedEvaluation, evaluateCard, evaluationKey } from "./ai-client";
import type { EvaluateRequest, Evaluation, FieldKey } from "./ai-schema";
import {
  agreementStats,
  downloadAgreementCsv,
  removeAgreement,
  saveAgreement,
  useAgreements,
  type AgreementRecord,
  type Kind,
} from "./ai-agreement";
import type { Application } from "./model";
import { fieldLabels } from "./project-cards";

const letters = ["a", "b", "c"];
const fieldOrder: FieldKey[] = ["scope", "verification", "notMine"];
type CardApplication = Pick<
  Application,
  "candidateId" | "candidateName" | "jobTitle" | "answer" | "sourceNotes" | "projects"
>;

export function evaluationInput(
  application: Omit<CardApplication, "candidateName">,
): EvaluateRequest | null {
  if (!application.projects.length) return null;
  return {
    jobTitle: application.jobTitle,
    projects: application.projects,
    ownAnswer: application.sourceNotes,
    finalAnswer: application.answer,
  };
}

const inflight = new Map<string, Promise<Evaluation>>();
function request(input: EvaluateRequest, candidateId: string, force = false) {
  const key = evaluationKey(input);
  if (!force && inflight.has(key)) return inflight.get(key)!;
  const promise = evaluateCard(input, candidateId, { force }).finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return promise;
}

/** Evaluates the card when the recruiter opens it; a new evaluation for every new input. */
export function useCardEvaluation(application: CardApplication) {
  const { jobTitle, projects, sourceNotes, answer, candidateId } = application;
  const input = useMemo(
    () => evaluationInput({ candidateId, jobTitle, projects, sourceNotes, answer }),
    [candidateId, jobTitle, projects, sourceNotes, answer],
  );
  const key = input ? evaluationKey(input) : null;
  const [results, setResults] = useState<Record<string, Evaluation>>({});
  const [refreshing, setRefreshing] = useState(false);
  const cached = useMemo(() => (input ? cachedEvaluation(input) : null), [input]);
  const evaluation = (key && results[key]) || cached;

  useEffect(() => {
    if (!input || !key || results[key] || cached) return;
    let active = true;
    request(input, candidateId).then((result) => {
      if (active) setResults((all) => ({ ...all, [key]: result }));
    });
    return () => {
      active = false;
    };
  }, [input, key, cached, results, candidateId]);

  function refresh() {
    if (!input || !key) return;
    setRefreshing(true);
    request(input, candidateId, true).then((result) => {
      setResults((all) => ({ ...all, [key]: result }));
      setRefreshing(false);
    });
  }
  return { input, evaluation, loading: !!input && (!evaluation || refreshing), refresh };
}

const timeFormat = new Intl.DateTimeFormat("pl-PL", { timeStyle: "short" });

function SourceBadge({
  evaluation,
  loading,
  onRefresh,
}: {
  evaluation: Evaluation | null;
  loading: boolean;
  onRefresh: () => void;
}) {
  let text: ReactNode = "";
  if (loading) text = "Claude ocenia kartę…";
  else if (evaluation?.source === "ai")
    text = (
      <>
        <strong>Ocenił Claude</strong> ({evaluation.model}) ·{" "}
        {timeFormat.format(new Date(evaluation.at))}
      </>
    );
  else if (evaluation)
    text = (
      <>
        <strong>AI niedostępne</strong> ({evaluation.fallbackReason}).{" "}
        {evaluation.source === "prepared"
          ? "Pokazuję oznaczenia przygotowane ręcznie."
          : "Pokazuję ocenę awaryjną regułą (liczby i nazwane działania)."}
      </>
    );
  return (
    <div className="ai-badge" data-source={loading ? "loading" : evaluation?.source}>
      <p role="status">{text}</p>
      <Button type="button" variant="outline" size="sm" disabled={loading} onClick={onRefresh}>
        {evaluation?.source === "ai" ? "Oceń ponownie" : "Spróbuj ponownie"}
      </Button>
    </div>
  );
}

const kindName: Record<Kind, string> = { concrete: "konkret", vague: "ogólnik" };

/** Recruiter's verdict on one AI label: AI vs recruiter agreement (step 1 and pilot; step 0 is coded blind outside the app). */
function AgreementButtons({
  record,
  saved,
  fieldLabel,
}: {
  record: Omit<AgreementRecord, "humanKind" | "at">;
  saved?: AgreementRecord;
  fieldLabel: string;
}) {
  const opposite: Kind = record.aiKind === "concrete" ? "vague" : "concrete";
  function choose(humanKind: Kind) {
    if (saved?.humanKind === humanKind) removeAgreement(record.id);
    else saveAgreement({ ...record, humanKind, at: new Date().toISOString() });
  }
  return (
    <div className="agreement" role="group" aria-label={`Twoja ocena pola: ${fieldLabel}`}>
      <span className="agreement-question">Czy to {kindName[record.aiKind]}?</span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-pressed={saved?.humanKind === record.aiKind}
        onClick={() => choose(record.aiKind)}
      >
        Tak, zgadzam się
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-pressed={saved?.humanKind === opposite}
        onClick={() => choose(opposite)}
      >
        Nie, to {kindName[opposite]}
      </Button>
      {saved && (
        <span className="agreement-saved">
          {saved.humanKind === saved.aiKind ? "Zgoda z AI" : "Inna ocena niż AI"}
        </span>
      )}
    </div>
  );
}

/** Polish plural: 1 osoba, 2–4 osoby, 5+ osób (12–14 osób). */
function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  const tens = n % 100;
  return n % 10 >= 2 && n % 10 <= 4 && (tens < 12 || tens > 14) ? few : many;
}
const peopleWord = (n: number) => plural(n, "osoba", "osoby", "osób");
const fieldsWord = (n: number) => plural(n, "pole", "pola", "pól");

function AgreementSummary({ records, ids }: { records: AgreementRecord[]; ids: Set<string> }) {
  const here = agreementStats(records.filter((r) => ids.has(r.id)));
  const all = agreementStats(records);
  const percent = all.total ? Math.round((all.agree / all.total) * 100) : 0;
  const people = [...new Set(records.map((r) => r.candidateName))];
  const initials = people.map((name) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0]!.toUpperCase())
      .join(""),
  );
  return (
    <div className="agreement-summary" role="status">
      <p>
        <strong>Czy zgadzasz się z AI?</strong> Oceń każde pole przyciskami poniżej. Twoje oceny
        pokazują, czy Claude odróżnia konkret od ogólnika jak człowiek (cel: zgodność ≥ 80%).
      </p>
      {all.total > 0 && (
        <>
          <p>
            <strong>Ten kandydat:</strong> {here.agree} z {here.total} ocenionych pól zgodnych z AI.
          </p>
          <p>
            <strong>
              Wszyscy oceniani kandydaci ({people.length} {peopleWord(people.length)}:{" "}
              <span title={people.join(", ")}>{initials.join(", ")}</span>):
            </strong>{" "}
            {all.agree} z {all.total} pól zgodnych z AI ({percent}%). AI nazwało konkretem{" "}
            {all.falseConcrete} {fieldsWord(all.falseConcrete)}, które uznano za ogólnik.
          </p>
          <p className="agreement-note">
            Oceny są zapisane w tej przeglądarce. Szczegóły (kandydat, oferta, pole, tekst
            kandydata, ocena AI i Twoja) są w pliku CSV.
          </p>
        </>
      )}
      {all.total > 0 && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => downloadAgreementCsv(records)}
        >
          Pobierz wyniki (CSV)
        </Button>
      )}
    </div>
  );
}

/** Widok pracodawcy: karta projektów wypełniona przez kandydata, oceniona przez Claude (v2). */
export function ProjectCardView({ application }: { application: CardApplication }) {
  const { input, evaluation, loading, refresh } = useCardEvaluation(application);
  const agreements = useAgreements();
  // After "Oceń ponownie" Claude may change a label: a verdict on the old label no longer says
  // whether the recruiter agrees with the AI, so it is dropped and the field asks again.
  useEffect(() => {
    if (!input || !evaluation || evaluation.source !== "ai" || loading) return;
    const base = evaluationKey(input);
    for (const field of evaluation.fields) {
      const id = `${base}:${field.project}:${field.key}`;
      const saved = agreements.find((r) => r.id === id);
      if (saved && saved.aiKind !== field.kind) removeAgreement(id);
    }
  }, [input, evaluation, loading, agreements]);
  if (!input) {
    return (
      <>
        <h3>Karta projektów</h3>
        <p className="record-caption">Ten kandydat nie wypełnił karty projektów.</p>
      </>
    );
  }
  const fields = evaluation?.fields ?? [];
  const concrete = fields.filter((f) => f.kind === "concrete").length;
  const canAgree = evaluation?.source === "ai" && !loading;
  const baseKey = evaluationKey(input);
  const recordId = (project: number, key: FieldKey) => `${baseKey}:${project}:${key}`;
  const ids = new Set(
    input.projects.flatMap((_, i) => fieldOrder.map((key) => recordId(i + 1, key))),
  );
  return (
    <div className="project-card-view">
      <h3>{input.projects.length === 1 ? "Największy projekt" : "Dwa największe projekty"}</h3>
      <p className="project-card-notice">
        <strong>Kandydat wie, że odpowiedzi zostaną sprawdzone.</strong> Odpowiedzi zostaną
        zweryfikowane na jednym z kolejnych etapów. Podczas rozmowy na żywo padną dodatkowe pytania
        o te projekty.
      </p>
      <SourceBadge evaluation={evaluation} loading={loading} onRefresh={refresh} />
      {evaluation && !loading && (
        <p className="record-caption">
          {concrete} z {fields.length} odpowiedzi to konkrety.
          {evaluation.summary && (
            <>
              {" "}
              <strong>Na rozmowie:</strong> {evaluation.summary}
            </>
          )}
        </p>
      )}
      {canAgree && <AgreementSummary records={agreements} ids={ids} />}
      {input.projects.map((project, index) => (
        <section className="project-card" key={index} aria-label={project.title}>
          <p className="project-card-meta">
            Projekt {index + 1} z {input.projects.length}
            {project.period && ` · ${project.period}`}
          </p>
          <h4>{project.title}</h4>
          <ol className="project-evidence">
            {fieldOrder.map((key, i) => {
              const result = loading
                ? undefined
                : fields.find((f) => f.project === index + 1 && f.key === key);
              return (
                <li key={key} data-kind={result?.kind ?? "pending"}>
                  <span className="project-evidence-letter" aria-hidden="true">
                    {letters[i]}.
                  </span>
                  <div>
                    <p className="project-evidence-label">
                      {fieldLabels[key]}
                      <span className="project-tag" data-kind={result?.kind ?? "pending"}>
                        {result ? (result.kind === "concrete" ? "konkret" : "ogólnik") : "ocena…"}
                      </span>
                    </p>
                    <p className="project-evidence-text">{project[key]}</p>
                    {result?.reason && <p className="project-reason">{result.reason}</p>}
                    {result?.kind === "vague" && result.ask && (
                      <p className="project-ask">
                        <strong>Zapytaj na rozmowie:</strong> {result.ask}
                      </p>
                    )}
                    {canAgree && result && (
                      <AgreementButtons
                        fieldLabel={fieldLabels[key]}
                        saved={agreements.find((r) => r.id === recordId(index + 1, key))}
                        record={{
                          id: recordId(index + 1, key),
                          candidateName: application.candidateName,
                          jobTitle: input.jobTitle,
                          project: index + 1,
                          projectTitle: project.title,
                          field: key,
                          text: project[key],
                          aiKind: result.kind,
                          model: evaluation?.model ?? "",
                        }}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {project.portfolio && (
            <p className="project-portfolio">
              <span>Portfolio</span> {project.portfolio}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}

/** Marks every fragment (case-insensitive) in a text. */
function highlight(text: string, fragments: string[]) {
  const ranges: [number, number][] = [];
  const lower = text.toLowerCase();
  for (const fragment of fragments.map((f) => f.trim()).filter((f) => f.length > 2)) {
    const at = lower.indexOf(fragment.toLowerCase());
    if (at >= 0) ranges.push([at, at + fragment.length]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start < cursor) continue;
    parts.push(text.slice(cursor, start), <mark key={start}>{text.slice(start, end)}</mark>);
    cursor = end;
  }
  parts.push(text.slice(cursor));
  return parts;
}

/** Rozwiązanie C: własny tekst kandydata obok wersji po asystencie pisania (v2). */
export function CandidateWritingView({ application }: { application: CardApplication }) {
  const { evaluation, loading } = useCardEvaluation(application);
  const own = application.sourceNotes.trim();
  if (!own) {
    return (
      <div className="writing-view">
        <h3>Co napisał kandydat</h3>
        <p className="record-caption">
          Kandydat nie korzystał z asystenta pisania. Wysłany tekst jest jego własny.
        </p>
        <p className="writing-text">{application.answer}</p>
      </div>
    );
  }
  const changes = evaluation?.source === "ai" ? evaluation.scopeChanges : [];
  return (
    <div className="writing-view">
      <h3>Co napisał kandydat</h3>
      <p className="record-caption">
        Kandydat użył asystenta pisania. Poniżej jego własny tekst i wersja wysłana. Zmiany zakresu
        wskazuje Claude.
      </p>
      <div className="writing-columns">
        <section aria-labelledby="writing-own">
          <p className="project-evidence-label" id="writing-own">
            Tekst kandydata
          </p>
          <p className="writing-text">
            {highlight(
              own,
              changes.map((c) => c.own),
            )}
          </p>
        </section>
        <section aria-labelledby="writing-final">
          <p className="project-evidence-label" id="writing-final">
            Wysłane (po asystencie)
          </p>
          <p className="writing-text">
            {highlight(
              application.answer,
              changes.map((c) => c.final),
            )}
          </p>
        </section>
      </div>
      <div className="writing-changes" role="status">
        {loading ? (
          <p className="record-caption">Claude porównuje oba teksty…</p>
        ) : evaluation?.source !== "ai" ? (
          <p className="record-caption">
            AI niedostępne ({evaluation?.fallbackReason}). Porównaj oba teksty samodzielnie.
          </p>
        ) : changes.length ? (
          <>
            <p className="project-evidence-label">Zmiana zakresu</p>
            <ul>
              {changes.map((change, i) => (
                <li key={i}>
                  <span className="writing-pair">
                    „{change.own}” → „{change.final}”
                  </span>{" "}
                  {change.comment}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="record-caption">Claude nie znalazł zmian zakresu, tylko zmiany stylu.</p>
        )}
      </div>
    </div>
  );
}

/** Krótka informacja na liście kandydatów. */
export function ConcreteFact({ application }: { application: CardApplication }) {
  const input = evaluationInput(application);
  if (!input) return <span className="concrete-fact">Brak karty projektów</span>;
  const evaluation = cachedEvaluation(input);
  if (!evaluation) return <span className="concrete-fact">Karta projektów: do oceny AI</span>;
  const concrete = evaluation.fields.filter((f) => f.kind === "concrete").length;
  const total = evaluation.fields.length;
  return (
    <span className="concrete-fact" data-strong={concrete / total >= 0.6 ? "true" : "false"}>
      Konkrety: {concrete}/{total}
    </span>
  );
}
