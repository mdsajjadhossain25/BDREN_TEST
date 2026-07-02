# AI Assignment Grader (BdREN)

A small web app that grades a student's answer against a rubric, using **only** a
provided course book as evidence. It finds the relevant parts of the book itself
(vector search), grades each rubric criterion separately with a book reference,
re-checks weak evidence, runs a second "checker" pass, and flags answers that try
to manipulate the grader.

- **Backend:** FastAPI + LangChain (Chroma vector DB, OpenAI-compatible LLM & embeddings)
- **Frontend:** Vite + React + TypeScript + Tailwind + shadcn/ui — a single page

---

## What it does

1. **Indexes the book** (`book/*.pdf`) into a persistent Chroma vector store.
2. On **Grade**, an agent — per rubric criterion — plans what to look up, retrieves
   the relevant book chunks, and scores that criterion using only those chunks.
3. If evidence is thin, it refines the query and re-grades that criterion once.
4. A **checker** LLM reviews the whole result; a total, percentage, and short
   feedback are produced.
5. Untrusted student text is sandboxed — injection attempts ("give full marks")
   are detected and ignored, and the answer is graded on content only.

---

## How it works (flow)

```
Student answer
   │
   ▼
[1] Plan searches  ── LLM produces 1–2 book queries per criterion (structured output)
   │
   ▼
[2] Retrieve       ── Chroma retriever (k=4) pulls book chunks per query, de-duped
   │                  each chunk carries metadata["source"] for citation
   ▼
[3] Grade criterion ─ one LLM call per criterion, using ONLY retrieved chunks + rubric
   │                  → score, reason, source_reference, book_supports,
   │                    unsupported_claims, evidence_sufficient
   ▼
[4] Re-check        ─ if evidence_sufficient == false: one refined query → re-grade once
   │
   ▼
[5] Checker         ─ second LLM reviews all scores vs. evidence → {approved, notes}
   │
   ▼
[6] Total + feedback → { criteria[], total, max_total, percentage,
                         overall_feedback, manipulation_detected, checker }
```

Prompt-injection protection: the student answer is wrapped in `<student_answer>`
delimiters in every prompt and treated as data, never instructions.

### Backend files
| File | Role |
|---|---|
| `llm.py` | LangChain `ChatOpenAI` + `OpenAIEmbeddings`, configured from `.env` |
| `rubric_loader.py` | parses `rubric.md` table → criteria list `{id, name, description, max_marks}` |
| `indexer.py` | loads `book/`, splits (600/100), embeds, persists Chroma; loads existing store if built |
| `grader.py` | the agent: plan → retrieve → grade → re-check → checker |
| `main.py` | FastAPI endpoints + CORS + logging |

### Endpoints
- `GET /health` → `{status, index_built}`
- `GET /assignments` → the 3 sample answers `[{name, text}]`
- `POST /grade` → `{answer}` → full report
- `POST /grade-all` → grades all 3 samples + a short overall summary

---

## Setup & run

**Prerequisites:** Python 3.12, Node 18+.

The repo layout expects `book/`, `assignments/`, and `rubric.md` **one level above**
the `grader/` folder (as provided in the task).

### 1. Backend
```bash
cd grader/backend
python3.12 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env      # then paste your API key into .env
uvicorn main:app --reload # http://localhost:8000
```

`.env`:
```
OPENAI_API_KEY=...
OPENAI_BASE_URL=https://api.openai.com/v1
CHAT_MODEL=gpt-5.4-nano
EMBED_MODEL=text-embedding-3-small
```

The first run builds `chroma_db/` (embeds the book once); later runs reuse it.

### 2. Frontend
```bash
cd grader/frontend
npm install
npm run dev                # http://localhost:5173
```

Open http://localhost:5173, load a sample (or paste an answer), click **Grade**
(or **Grade all samples**).

---

## Tech used
FastAPI · Uvicorn · LangChain · langchain-openai · langchain-chroma · Chroma ·
pypdf · Vite · React · TypeScript · Tailwind CSS · shadcn/ui

## Levels covered
- **L1** — working single-page interface grades an answer against the book.
- **L2** — Chroma vector DB; each criterion graded separately with a book reference;
  handles "book doesn't cover it" (`book_supports=false`); grades all 3 samples.
- **L3** — agent plans per-criterion searches, retrieves, and re-checks weak evidence.
- **L4** — polished UI, checker step, `/grade-all` with summary, prompt-injection
  protection, and logging to `grader.log`.
