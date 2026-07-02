"""Parse rubric.md into a list of criteria: {id, name, description, max_marks}.

The rubric is a markdown table:
| Criterion | Marks | What it measures |
"""
import os
import re

# rubric.md lives at the repo root (two levels up from backend/)
RUBRIC_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "rubric.md")


def _slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")


def load_rubric(path: str = RUBRIC_PATH):
    """Parse the markdown table in rubric.md into a criteria list."""
    with open(path, "r", encoding="utf-8") as f:
        text = f.read()

    criteria = []
    for line in text.splitlines():
        line = line.strip()
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip("|").split("|")]
        if len(cells) < 3:
            continue
        name_cell, marks_cell, desc_cell = cells[0], cells[1], cells[2]
        # skip header + separator rows
        if name_cell.lower() in ("criterion", "") or set(name_cell) <= set("-: "):
            continue
        marks_match = re.search(r"\d+", marks_cell)
        if not marks_match:
            continue
        name = name_cell.replace("**", "").strip()
        criteria.append({
            "id": _slugify(name),
            "name": name,
            "description": desc_cell.replace("**", "").strip(),
            "max_marks": int(marks_match.group()),
        })
    if not criteria:
        raise RuntimeError(f"Could not parse any criteria from {path}")
    return criteria


if __name__ == "__main__":
    import json
    c = load_rubric()
    print(json.dumps(c, indent=2))
    print("Total marks:", sum(x["max_marks"] for x in c))
