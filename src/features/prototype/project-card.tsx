import { concreteCount, fieldLabels, type ProjectCard } from "./project-cards";

const letters = ["a", "b", "c"];

/** Widok pracodawcy: dwa projekty kandydata z oznaczeniem konkret/ogólnik (prototyp Case Forge). */
export function ProjectCardView({ card }: { card: ProjectCard | undefined }) {
  if (!card) {
    return (
      <>
        <h3>Karta projektów</h3>
        <p className="record-caption">
          Ten kandydat nie wypełnił karty dwóch największych projektów.
        </p>
      </>
    );
  }
  const count = concreteCount(card);
  return (
    <div className="project-card-view">
      <h3>Dwa największe projekty</h3>
      <p className="project-card-notice">
        <strong>Kandydat wie, że odpowiedzi zostaną sprawdzone.</strong> Odpowiedzi zostaną
        zweryfikowane na jednym z kolejnych etapów. Podczas rozmowy na żywo padną dodatkowe pytania
        o te projekty.
      </p>
      <p className="record-caption">
        {count.concrete} z {count.total} odpowiedzi to konkrety. Oznaczenia konkret/ogólnik są
        przygotowaną symulacją w tym prototypie.
      </p>
      {card.projects.map((project, index) => (
        <section className="project-card" key={project.title} aria-label={project.title}>
          <p className="project-card-meta">
            Projekt {index + 1} z {card.projects.length} · {project.period}
          </p>
          <h4>{project.title}</h4>
          <ol className="project-evidence">
            {project.fields.map((field, i) => (
              <li key={field.key} data-kind={field.kind}>
                <span className="project-evidence-letter" aria-hidden="true">
                  {letters[i]}.
                </span>
                <div>
                  <p className="project-evidence-label">
                    {fieldLabels[field.key]}
                    <span className="project-tag" data-kind={field.kind}>
                      {field.kind === "concrete" ? "konkret" : "ogólnik"}
                    </span>
                  </p>
                  <p className="project-evidence-text">{field.text}</p>
                  {field.kind === "vague" && field.ask && (
                    <p className="project-ask">
                      <strong>Zapytaj na rozmowie:</strong> {field.ask}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <p className="project-portfolio">
            <span>Portfolio</span> {project.portfolio.label}
            {project.portfolio.note && <small>{project.portfolio.note}</small>}
          </p>
        </section>
      ))}
    </div>
  );
}

/** Krótka informacja na liście kandydatów. */
export function ConcreteFact({ card }: { card: ProjectCard | undefined }) {
  if (!card) return <span className="concrete-fact">Brak karty projektów</span>;
  const { concrete, total } = concreteCount(card);
  return (
    <span className="concrete-fact" data-strong={concrete / total >= 0.6 ? "true" : "false"}>
      Konkrety: {concrete}/{total}
    </span>
  );
}
