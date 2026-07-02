"""Load the assignment question sheet (assignment.pdf) as authoritative context."""
import os
from pypdf import PdfReader

ASSIGNMENT_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "assignment.pdf")

_cache = None


def load_questions() -> str:
    global _cache
    if _cache is None:
        try:
            _cache = "".join(p.extract_text() or "" for p in PdfReader(ASSIGNMENT_PATH).pages).strip()
        except Exception:
            _cache = ""
    return _cache
