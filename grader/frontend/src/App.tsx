import { useEffect, useState } from "react";
import {
  getAssignments,
  getQuestions,
  gradeAnswer,
  gradeAll,
  type Report,
  type Sample,
  type GradeAll,
} from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ReportView } from "@/components/ReportView";
import { Loader2 } from "lucide-react";

function App() {
  const [samples, setSamples] = useState<Sample[]>([]);
  const [questions, setQuestions] = useState("");
  const [answer, setAnswer] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [allResult, setAllResult] = useState<GradeAll | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingAll, setLoadingAll] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getAssignments()
      .then(setSamples)
      .catch(() => setError("Could not load sample answers. Is the backend running?"));
    getQuestions().then(setQuestions).catch(() => {});
  }, []);

  function pickSample(name: string | null) {
    if (!name || name === "__clear__") {
      setAnswer("");
      return;
    }
    const s = samples.find((x) => x.name === name);
    if (s) setAnswer(s.text);
  }

  async function handleGrade() {
    setError("");
    setReport(null);
    setAllResult(null);
    setLoading(true);
    try {
      setReport(await gradeAnswer(answer));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Grading failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleGradeAll() {
    setError("");
    setReport(null);
    setAllResult(null);
    setLoadingAll(true);
    try {
      setAllResult(await gradeAll());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Grade-all failed");
    } finally {
      setLoadingAll(false);
    }
  }

  const busy = loading || loadingAll;

  return (
    <div className="min-h-screen bg-muted/30 py-8 px-4">
      <div className="mx-auto max-w-[900px] space-y-6">
        {/* Header */}
        <header className="text-center space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">
            AI Assignment Grader
          </h1>
          <p className="text-muted-foreground">
            Grades a student answer to the 5 assignment questions against the
            rubric, using only the course book as evidence.
          </p>
        </header>

        {/* Assignment questions */}
        {questions && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Assignment Questions</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="whitespace-pre-wrap font-sans text-sm text-muted-foreground">
                {questions}
              </pre>
            </CardContent>
          </Card>
        )}

        {/* Input card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Student Answer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select onValueChange={pickSample}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Load a sample answer…" />
              </SelectTrigger>
              <SelectContent>
                {samples.map((s) => (
                  <SelectItem key={s.name} value={s.name}>
                    {s.name}
                  </SelectItem>
                ))}
                <SelectItem value="__clear__">Clear</SelectItem>
              </SelectContent>
            </Select>

            <Textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Paste or type the student's answer here…"
              className="min-h-[220px] font-mono text-sm"
            />

            <div className="flex flex-wrap gap-3">
              <Button onClick={handleGrade} disabled={busy || !answer.trim()}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Grade
              </Button>
              <Button
                variant="outline"
                onClick={handleGradeAll}
                disabled={busy}
              >
                {loadingAll && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Grade all samples
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Error */}
        {error && (
          <Alert variant="destructive">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Single report */}
        {report && <ReportView report={report} />}

        {/* Grade-all */}
        {allResult && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Summary — all samples</CardTitle>
              </CardHeader>
              <CardContent className="text-sm">{allResult.summary}</CardContent>
            </Card>
            <Accordion className="space-y-2">
              {allResult.reports.map((r) => (
                <AccordionItem
                  key={r.name}
                  value={r.name}
                  className="border rounded-lg px-4 bg-card"
                >
                  <AccordionTrigger className="hover:no-underline">
                    <span className="flex-1 text-left font-medium">
                      {r.name}
                    </span>
                    <span className="mr-2 text-muted-foreground">
                      {r.report.total} / {r.report.max_total} (
                      {r.report.percentage}%)
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <ReportView report={r.report} />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
