import { useSyncExternalStore } from "react";
import type { FieldKey } from "./ai-schema";

/**
 * Recruiter feedback on AI labels (does the AI tell concrete from vague like a person does?;
 * step 1 and pilot, step 0 is coded blind outside the app). Kept outside the scenario state, in this browser.
 */
const STORAGE_KEY = "doroboty-ai-zgodnosc:v1";

export type Kind = "concrete" | "vague";
export type AgreementRecord = {
  /** Evaluation key + project + field: a new candidate text is a new record. */
  id: string;
  candidateName: string;
  jobTitle: string;
  project: number;
  projectTitle: string;
  field: FieldKey;
  text: string;
  aiKind: Kind;
  humanKind: Kind;
  model: string;
  at: string;
};

const listeners = new Set<() => void>();
let cache: AgreementRecord[] | null = null;

function read(): AgreementRecord[] {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    cache = raw ? (JSON.parse(raw) as AgreementRecord[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}
function write(records: AgreementRecord[]) {
  cache = records;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    /* storage unavailable: feedback stays for this visit only */
  }
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAgreements() {
  return useSyncExternalStore(subscribe, read, () => []);
}
export function saveAgreement(record: AgreementRecord) {
  write([...read().filter((r) => r.id !== record.id), record]);
}
export function removeAgreement(id: string) {
  write(read().filter((r) => r.id !== id));
}
export function clearAgreements() {
  write([]);
}

export function agreementStats(records: AgreementRecord[]) {
  const agree = records.filter((r) => r.aiKind === r.humanKind).length;
  const falseConcrete = records.filter(
    (r) => r.aiKind === "concrete" && r.humanKind === "vague",
  ).length;
  const humanVague = records.filter((r) => r.humanKind === "vague").length;
  return { total: records.length, agree, falseConcrete, humanVague };
}

const kindLabel = { concrete: "konkret", vague: "ogólnik" } as const;
function cell(value: string | number) {
  const text = String(value);
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
/** Semicolon-separated with BOM, so Polish Excel opens it with the right columns and letters. */
export function agreementCsv(records: AgreementRecord[]) {
  const header = [
    "kandydat",
    "oferta",
    "projekt",
    "tytul_projektu",
    "pole",
    "tekst_kandydata",
    "ocena_ai",
    "ocena_rekrutera",
    "zgodnosc",
    "model",
    "data",
  ];
  const rows = records.map((r) => [
    r.candidateName,
    r.jobTitle,
    r.project,
    r.projectTitle,
    r.field,
    r.text,
    kindLabel[r.aiKind],
    kindLabel[r.humanKind],
    r.aiKind === r.humanKind ? "tak" : "nie",
    r.model,
    r.at,
  ]);
  return "﻿" + [header, ...rows].map((row) => row.map(cell).join(";")).join("\r\n");
}
export function downloadAgreementCsv(records: AgreementRecord[]) {
  const blob = new Blob([agreementCsv(records)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `zgodnosc-ai-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
