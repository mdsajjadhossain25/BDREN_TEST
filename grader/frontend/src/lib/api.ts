const BASE = "http://localhost:8000";

export interface Criterion {
  id: string;
  name: string;
  max_marks: number;
  score: number;
  reason: string;
  source_reference: string;
  book_supports: boolean;
  unsupported_claims: string[];
  evidence_sufficient: boolean;
}

export interface Report {
  criteria: Criterion[];
  total: number;
  max_total: number;
  percentage: number;
  overall_feedback: string;
  manipulation_detected: boolean;
  checker: { approved: boolean; notes: string };
}

export interface Sample {
  name: string;
  text: string;
}

export interface GradeAll {
  summary: string;
  reports: { name: string; report: Report }[];
}

export async function getQuestions(): Promise<string> {
  const r = await fetch(`${BASE}/questions`);
  if (!r.ok) throw new Error("Failed to load questions");
  return (await r.json()).questions as string;
}

export async function getAssignments(): Promise<Sample[]> {
  const r = await fetch(`${BASE}/assignments`);
  if (!r.ok) throw new Error("Failed to load assignments");
  return r.json();
}

export async function gradeAnswer(answer: string): Promise<Report> {
  const r = await fetch(`${BASE}/grade`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answer }),
  });
  if (!r.ok) throw new Error((await r.json()).detail || "Grading failed");
  return r.json();
}

export async function gradeAll(): Promise<GradeAll> {
  const r = await fetch(`${BASE}/grade-all`, { method: "POST" });
  if (!r.ok) throw new Error("Grade-all failed");
  return r.json();
}
