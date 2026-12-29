"""Find mobile interaction guides from 21ar/open-ui using only Python's standard library."""

import argparse
import csv
import io
import re
import sys
from pathlib import Path
from urllib.request import urlopen

INVENTORY = (
    "https://raw.githubusercontent.com/21ar/open-ui/main/library/index/inventory.csv"
)
GUIDES = "https://github.com/21ar/open-ui/blob/main/guides/references"


def search(stream, terms, app):
    rows = csv.DictReader(stream)
    needed = {"reference_code", "title", "app", "section", "interaction", "video"}
    if not needed.issubset(rows.fieldnames or []):
        raise ValueError("Unrecognized Open UI inventory columns")
    matches = []
    for row in rows:
        # A truncated CSV record can have missing fields even with valid headers.
        if any(row[key] is None for key in needed):
            continue
        code = row["reference_code"]
        if (
            row["section"] != "shots"
            or not row["video"]
            or not re.fullmatch(r"[0-9]{10}", code)
        ):
            continue
        if app and row["app"].casefold() != app:
            continue
        title = row["title"].casefold()
        tags = {tag.strip().casefold() for tag in row["interaction"].split(",")}
        fields = [code, title, row["app"].casefold(), *tags]
        detail = (row.get("description") or "").casefold()
        score = 0
        for term in terms:
            if term == code:
                score += 100
            elif term in title:
                score += 8
            elif term in tags:
                score += 5
            elif any(term in field for field in fields):
                score += 2
            elif term not in detail:
                break
        else:
            matches.append((-score, len(tags), row["title"], code))
    return sorted(matches)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "terms", nargs="*", help="English words, phrases or a reference code"
    )
    parser.add_argument("--app", help="Exact app name, case insensitive")
    parser.add_argument("--limit", type=int, default=6)
    parser.add_argument(
        "--inventory", type=Path, help="Local inventory.csv for offline use"
    )
    args = parser.parse_args()
    if not (args.terms or args.app) or args.limit < 1:
        parser.error("Provide terms or --app and a positive limit")
    try:
        source = (
            args.inventory.open("rb")
            if args.inventory
            else urlopen(INVENTORY, timeout=15)
        )
        with io.TextIOWrapper(source, encoding="utf-8-sig", newline="") as stream:
            matches = search(
                stream, [t.casefold() for t in args.terms], (args.app or "").casefold()
            )
    except (OSError, ValueError, csv.Error) as exc:
        parser.exit(
            1, f"Open UI lookup failed ({exc}). Try --inventory or browse the tags.\n"
        )
    if not matches:
        print("No matching mobile recordings. Try fewer terms or remove --app.")
    for _, _, title, code in matches[: args.limit]:
        print(f"{code}  {' '.join(title.split())}\n{GUIDES}/{code}/DESIGN.md")


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    main()
