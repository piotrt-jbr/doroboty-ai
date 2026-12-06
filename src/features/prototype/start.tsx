import { useEffect } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { usePrototype } from "./store";
import { publishedJobs } from "./model";

/**
 * Hidden entry links for certification reviewers, used only in the PDF instructions:
 * #/start/rekruter signs in as the BrightLabs recruiter and opens Marek Nowak's record with the
 * AI-rated card; #/start/kandydat signs in as Anna Kowalska and opens an application form.
 * Nothing in the interface links here.
 */
export function StartPage() {
  const { role } = useParams();
  const { state, run } = usePrototype();
  const navigate = useNavigate();
  const known = role === "rekruter" || role === "kandydat";

  useEffect(() => {
    if (role === "rekruter") {
      run({ type: "select_person", id: "employer-brightlabs" });
      const example = state.applications.find((a) => a.id === "application-example");
      navigate(example ? `/app/kandydaci/${example.id}` : "/app/kandydaci", { replace: true });
    } else if (role === "kandydat") {
      run({ type: "select_person", id: "candidate-anna" });
      const applied = new Set(
        state.applications.filter((a) => a.candidateId === "candidate-anna").map((a) => a.jobId),
      );
      const open = publishedJobs(state).filter((job) => !applied.has(job.id));
      const job = open.find((j) => j.slug === "ai-operations-specialist") ?? open[0];
      navigate(job ? `/aplikuj/${job.slug}` : "/app/aplikacje", { replace: true });
    }
    // Runs once per entry link; later state changes must not redirect again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  return known ? null : <Navigate to="/" replace />;
}
