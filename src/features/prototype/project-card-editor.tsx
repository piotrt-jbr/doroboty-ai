import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MAX_PROJECT_FIELD_LENGTH, MIN_PROJECT_FIELD_LENGTH } from "./ai-schema";
import type { DraftProject } from "./model";

type Key = keyof DraftProject;
const textFields: { key: "scope" | "verification" | "notMine"; label: string; hint: string }[] = [
  {
    key: "scope",
    label: "Twój własny zakres",
    hint: "Co zrobił(a)ś sam(a): decyzje, elementy, które przygotował(a)ś.",
  },
  {
    key: "verification",
    label: "Jak sprawdził(a)ś, że działa",
    hint: "Liczba, użytkownicy, porównanie przed i po, sposób pomiaru.",
  },
  {
    key: "notMine",
    label: "Czego nie robił(a)ś sam(a)",
    hint: "Kto zrobił resztę projektu.",
  },
];

/** Returns the error for one field, or "" when valid. Project 1 is required, project 2 only once started. */
export function projectFieldError(project: DraftProject, key: Key, required: boolean) {
  if (!required) return "";
  const value = project[key].trim();
  if (key === "title") return value.length < 3 ? "Podaj nazwę projektu (min. 3 znaki)." : "";
  if (key === "scope" || key === "verification" || key === "notMine")
    return value.length < MIN_PROJECT_FIELD_LENGTH
      ? `Wpisz co najmniej ${MIN_PROJECT_FIELD_LENGTH} znaków (obecnie: ${value.length}).`
      : "";
  return "";
}
export function projectRequired(project: DraftProject, index: number) {
  return index === 0 || Object.values(project).some((value) => value.trim());
}
export function firstInvalidProjectField(projects: DraftProject[]) {
  for (const [index, project] of projects.entries()) {
    const required = projectRequired(project, index);
    for (const key of ["title", "scope", "verification", "notMine"] as const)
      if (projectFieldError(project, key, required)) return `project-${index}-${key}`;
  }
  return null;
}

/** Candidate side of solution A: one required and one optional project. */
export function ProjectCardEditor({
  projects,
  onChange,
  attempted,
  disabled,
}: {
  projects: DraftProject[];
  onChange: (index: number, key: Key, value: string) => void;
  attempted: boolean;
  disabled: boolean;
}) {
  return (
    <section
      className="application-form-section project-editor"
      aria-labelledby="application-projects-title"
    >
      <h3 id="application-projects-title">Dwa największe projekty</h3>
      <p className="project-card-notice">
        <strong>Odpowiedzi zostaną zweryfikowane na jednym z kolejnych etapów.</strong> Podczas
        rozmowy na żywo padną dodatkowe pytania o te projekty.
      </p>
      <p className="application-help">
        Opisz co najmniej jeden projekt. Pracodawca zobaczy kartę obok Twojej odpowiedzi.
      </p>
      {projects.map((project, index) => {
        const required = projectRequired(project, index);
        const error = (key: Key) => (attempted ? projectFieldError(project, key, required) : "");
        return (
          <fieldset className="project-editor-block" key={index} disabled={disabled}>
            <legend>
              Projekt {index + 1}
              {index > 0 && <small> (opcjonalnie)</small>}
            </legend>
            <div className="project-editor-row">
              <EditorField
                id={`project-${index}-title`}
                label="Nazwa projektu"
                error={error("title")}
              >
                <Input
                  id={`project-${index}-title`}
                  maxLength={200}
                  value={project.title}
                  aria-invalid={!!error("title") || undefined}
                  aria-describedby={error("title") ? `project-${index}-title-error` : undefined}
                  onChange={(e) => onChange(index, "title", e.target.value)}
                />
              </EditorField>
              <EditorField id={`project-${index}-period`} label="Kiedy i jak długo">
                <Input
                  id={`project-${index}-period`}
                  maxLength={100}
                  placeholder="np. 2025, 6 miesięcy"
                  value={project.period}
                  onChange={(e) => onChange(index, "period", e.target.value)}
                />
              </EditorField>
            </div>
            {textFields.map((field) => (
              <EditorField
                key={field.key}
                id={`project-${index}-${field.key}`}
                label={field.label}
                hint={field.hint}
                error={error(field.key)}
              >
                <Textarea
                  id={`project-${index}-${field.key}`}
                  maxLength={MAX_PROJECT_FIELD_LENGTH}
                  value={project[field.key]}
                  aria-invalid={!!error(field.key) || undefined}
                  aria-describedby={`project-${index}-${field.key}-${error(field.key) ? "error" : "hint"}`}
                  onChange={(e) => onChange(index, field.key, e.target.value)}
                />
              </EditorField>
            ))}
            <EditorField
              id={`project-${index}-portfolio`}
              label="Portfolio lub potwierdzenie (opcjonalnie)"
              hint="Link do repozytorium, slajdów albo osoba, która potwierdzi Twój zakres."
            >
              <Input
                id={`project-${index}-portfolio`}
                maxLength={300}
                value={project.portfolio}
                aria-describedby={`project-${index}-portfolio-hint`}
                onChange={(e) => onChange(index, "portfolio", e.target.value)}
              />
            </EditorField>
          </fieldset>
        );
      })}
    </section>
  );
}

function EditorField({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="field project-editor-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="error-message" role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="application-help">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
