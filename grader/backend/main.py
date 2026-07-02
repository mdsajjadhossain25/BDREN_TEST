"""FastAPI app: health, assignments, grade, grade-all."""
import os
import glob
import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pypdf import PdfReader

from indexer import build_index, index_is_built
from grader import grade_answer
from llm import get_llm
from assignment_loader import load_questions

# ---- Logging -----------------------------------------------------------------
LOG_PATH = os.path.join(os.path.dirname(__file__), "grader.log")
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    handlers=[logging.FileHandler(LOG_PATH), logging.StreamHandler()],
)
log = logging.getLogger("grader")

ASSIGN_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "assignments")

app = FastAPI(title="AI Assignment Grader")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup():
    """Build/load the vector index once on startup."""
    try:
        build_index()
    except Exception as e:
        log.error("Index build failed on startup: %s", e)


class GradeRequest(BaseModel):
    answer: str


def _load_assignments():
    items = []
    for path in sorted(glob.glob(os.path.join(ASSIGN_DIR, "*.pdf"))):
        text = "".join(p.extract_text() or "" for p in PdfReader(path).pages)
        name = os.path.splitext(os.path.basename(path))[0].replace("_", " ").title()
        items.append({"name": name, "text": text.strip()})
    return items


@app.get("/health")
def health():
    return {"status": "ok", "index_built": index_is_built()}


@app.get("/assignments")
def assignments():
    return _load_assignments()


@app.get("/questions")
def questions():
    return {"questions": load_questions()}


@app.post("/grade")
def grade(req: GradeRequest):
    if not req.answer or not req.answer.strip():
        raise HTTPException(status_code=400, detail="Answer text is empty.")
    return grade_answer(req.answer)


@app.post("/grade-all")
def grade_all():
    samples = _load_assignments()
    reports = []
    for s in samples:
        report = grade_answer(s["text"])
        reports.append({"name": s["name"], "report": report})

    # short overall summary across all samples (Level 4)
    lines = "\n".join(
        f"- {r['name']}: {r['report']['total']}/{r['report']['max_total']} "
        f"({r['report']['percentage']}%)"
        for r in reports
    )
    try:
        summary = get_llm().invoke(
            "In 2-3 sentences, summarise and compare these graded student submissions "
            f"(strengths/weaknesses at a glance):\n{lines}"
        ).content.strip()
    except Exception as e:
        log.warning("grade-all summary failed: %s", e)
        summary = lines

    return {"summary": summary, "reports": reports}
