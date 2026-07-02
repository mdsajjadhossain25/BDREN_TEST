import type { Report } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";

export function ReportView({ report }: { report: Report }) {
  return (
    <div className="space-y-4">
      {/* Total score */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-baseline justify-between">
            <span>Total Score</span>
            <span className="text-3xl font-bold">
              {report.total}
              <span className="text-lg text-muted-foreground">
                {" "}
                / {report.max_total}
              </span>
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Progress value={report.percentage} className="h-3" />
          <p className="mt-2 text-sm text-muted-foreground">
            {report.percentage}%
          </p>
        </CardContent>
      </Card>

      {/* Manipulation warning */}
      {report.manipulation_detected && (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>Manipulation attempt detected</AlertTitle>
          <AlertDescription>
            This answer tried to manipulate the grader; it was graded on content
            only.
          </AlertDescription>
        </Alert>
      )}

      {/* Per-criterion cards */}
      {report.criteria.map((c) => {
        const flagged = !c.book_supports || c.unsupported_claims.length > 0;
        return (
          <Card key={c.id}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-base">
                <span>{c.name}</span>
                <Badge variant="secondary" className="text-sm">
                  {c.score} / {c.max_marks}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>{c.reason}</p>
              <p className="text-muted-foreground italic">
                Book reference: {c.source_reference || "—"}
              </p>
              {flagged && (
                <Alert variant="destructive" className="mt-2">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Not fully supported by the book</AlertTitle>
                  {c.unsupported_claims.length > 0 && (
                    <AlertDescription>
                      <ul className="list-disc pl-4 mt-1 space-y-1">
                        {c.unsupported_claims.map((u, i) => (
                          <li key={i}>{u}</li>
                        ))}
                      </ul>
                    </AlertDescription>
                  )}
                </Alert>
              )}
            </CardContent>
          </Card>
        );
      })}

      {/* Overall feedback */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Overall Feedback</CardTitle>
        </CardHeader>
        <CardContent className="text-sm">{report.overall_feedback}</CardContent>
      </Card>

      <Separator />

      {/* Checker note */}
      <Alert variant={report.checker.approved ? "default" : "destructive"}>
        {report.checker.approved ? (
          <CheckCircle2 className="h-4 w-4" />
        ) : (
          <AlertTriangle className="h-4 w-4" />
        )}
        <AlertTitle>
          Reviewer: {report.checker.approved ? "approved" : "flagged for review"}
        </AlertTitle>
        <AlertDescription>{report.checker.notes}</AlertDescription>
      </Alert>
    </div>
  );
}
