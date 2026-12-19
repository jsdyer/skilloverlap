"""Refresh the fixed-edition skill matrix from the four O*NET CSV files."""
import argparse
import csv
from decimal import Decimal, ROUND_HALF_UP
import hashlib
import json
from pathlib import Path
import re
from urllib.request import urlopen
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
SOURCE = "https://www.onetcenter.org/dl_files/database/db_31_1_csv/"
FILES = ("essential_skills", "transferable_skills", "task_statements", "content_model_reference")
VERSION = "31.1"
MONTH = "December 2026"


def score(x):
    v = Decimal(x)
    if not 1 <= v <= 5:
        raise ValueError("Invalid Importance rating")
    return int(((v - 1) * 25).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def convert(folder):
    def read(name):
        with (folder / (name + ".csv")).open(encoding="utf-8-sig", newline="") as f:
            yield from csv.DictReader(f)

    definitions = {row["Element ID"]:row for row in read("content_model_reference")}
    tasks = {}
    for row in read("task_statements"):
        if row["Task Type"] == "Core":
            sample = tasks.setdefault(row["O*NET-SOC Code"], [])
            if len(sample)<2:
                sample.append([row["Task ID"],row["Task"],row["Date"]])
    rows = {}
    skills = {}
    for file in FILES[:2]:
        for row in read(file):
            if row["Scale ID"] != "IM":
                continue
            code, key = row["O*NET-SOC Code"], row["Element ID"]
            if not re.fullmatch(r"\d{2}-\d{4}\.\d{2}", code):
                raise ValueError("Unknown occupation format")
            if row["Recommend Suppress"] != "N" or row["Not Relevant"] not in ("", "N"):
                raise ValueError("Review suppressed or irrelevant ratings")
            if definitions[key]["Element Name"] != row["Element Name"]:
                raise ValueError("Skill changed within release")
            skills[key] = dict(name=row["Element Name"], text=definitions[key]["Description"], id=key)
            role = rows.setdefault(code, dict(name=row["Title"], date=row["Date"], code=code,
                tasks=tasks.get(code,[]), values={}))
            if key in role["values"] or role["date"]!=row["Date"] or role["name"]!=row["Title"]:
                raise ValueError("Duplicate or inconsistent ratings")
            role["values"][key] = score(row["Data Value"])
    # This guard applies only to these specific source files, never to historical user selections.
    if len(rows) != 910 or len(skills) != 35 or any(r['values'].keys()!=skills.keys() for r in rows.values()):
        raise ValueError("Incomplete O*NET 31.1 release")
    for row in rows.values():
        row["values"]=[row["values"][k] for k in sorted(skills)]
    return dict(version=VERSION, month=MONTH, base=SOURCE,
        checksums={f+".csv":hashlib.sha256((folder/(f+".csv")).read_bytes()).hexdigest() for f in FILES},
        skills=[skills[k] for k in sorted(skills)], roles=sorted(rows.values(),key=lambda r:r["name"]))


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--from-dir", type=Path)
    args=parser.parse_args()
    with TemporaryDirectory() as temporary:
        folder=args.from_dir or Path(temporary)
        if not args.from_dir:
            for f in FILES:
                with urlopen(SOURCE+f+".csv",timeout=60) as response:
                    (folder/(f+".csv")).write_bytes(response.read())
        matrix=convert(folder)
        (ROOT/"web"/"skills.json").write_text(json.dumps(matrix, separators=(",",":"),ensure_ascii=False)+"\n")
