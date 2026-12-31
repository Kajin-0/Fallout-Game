"""Print a self-contained assignment or list ready work from accepted task IDs."""
import argparse
import re
import sys

sys.dont_write_bytecode = True
import check

# Cross-cutting roles review these pages in addition to primary ownership in tasks.tsv.
RELATED = {
    "R00": [2, 22], "R01": [8, 13, 37], "R02": [8, 13, 38], "R03": [3, 8, 29, 33, 34],
    "R04": [5, 9, 16, 31, 36], "R05": [3, 10, 38], "R06": [9, 10, 11, 29],
    "R09": [6, 7, 9], "R10": [5, 11], "R11": [10, 13], "R12": [12, 19],
    "R13": [13, 28], "R14": [5, 12, 20], "R15": [10, 21, 38], "R16": [20, 29],
    "R17": [3, 5, 8, 9, 10, 11, 12, 13, 14, 15, 20, 29, 38],
    "R18": [13, 14, 36], "R19": [25, 35], "R20": [14, 23, 39],
    "R21": [4, 15, 40, 43, 44, 45, 46], "R22": [11, 27], "R23": [32, 38],
    "R24": [23, 37], "R25": [8, 30, 43], "R26": [3, 24, 37], "R27": [34, 35, 38],
    "R28": [5, 8, 16, 31, 36, 38], "R29": [8, 13, 35, 38], "R30": [2, 22],
}


def dependencies(row):
    return set(row["needs"].split(",")) - {"-"}


def section(book, page):
    part = re.split(r"(?m)^## " + page + r" ", book)
    if len(part) < 2:
        return ""
    return "## " + page + " " + part[1].split("\n## P", 1)[0].strip()


def render(task, tasks):
    name = task["id"]
    direct = set(task["pages"].split(",")) - {"-"}
    review = {f"P{i:02}" for i in RELATED.get(name, [])} - direct
    story = check.pages()
    books = {s: check.read(s + ".md") for s in check.BOOKS}
    rows = {n: list(check.tsv(n + ".tsv")) for n in ("locations", "dialogue", "branches", "legacy")}
    voices = [r for r in check.lines("voices.md") if r.startswith("| V")]
    deps = sorted(dependencies(task))
    print(f"# {name} · {task['owner']}\n")
    print(task["assignment"] + "\n")
    print("**Acceptance** · " + task["acceptance"] + "\n")
    print("**First read** · AGENTS.md, MASTER_PLAN.md, PROGRESS.md, docs/story/README.md and docs/story/r16/PLAN.md.")
    print("Confirm actual dependency commits, single-writer ownership and the baseline save before touching anything.")
    print("This is a work brief. It does not authorize changes beyond the assigned row.")
    print("\n## Dependency checks\n")
    for dep in deps:
        print("- " + dep + " · " + tasks[dep]["acceptance"])
    if not deps:
        print("Entry task. Record main SHA and agree scope.")
    print("\n## Existing files to inspect\n")
    for path in task["baseline_paths"].split(","):
        print("- `" + path + "`")
    print("\n**Primary pages** · " + (", ".join(sorted(direct)) or "Cross-cutting task. Follow the whole assignment."))
    print("\n**Related context** · " + (", ".join(sorted(review)) or "See adjacent pages."))
    print("\nRelated pages are context only. For cross-cutting roles these examples never restrict the scope of review.")
    print("Read the staging guidance in questions.md and the evidence in continuity.md. Check legacy.tsv against the planning baseline. Use the record contract in state.md and test book in validation.md. Text outside the manuscript is draft implementation copy.")
    for page in sorted(direct | review):
        print("\n---\n\n**" + page + (" · assigned" if page in direct else " · context") + "**\n")
        print(story[page].strip() + "\n")
        if page not in direct:
            continue
        print("### Implementation and local test\n")
        for book, content in books.items():
            s = section(content, page)
            if s:
                print(f"Read {book}.md for the scene’s shared rules.\n")
                print(s + "\n")
        print("### Player challenges · demonstrate in play\n")
        print(section(check.read("questions.md"), page) + "\n")
        for key, records in rows.items():
            subset = [r for r in records if r.get("page", r.get("id", "")[:3]) == page]
            if not subset:
                continue
            print("### " + key + ".tsv\n")
            for row in subset:
                print("- " + " · ".join(str(v) for k, v in row.items() if k != "baseline_sha256"))
            print()
        selected = [v for v in voices if f"| {page} |" in v]
        if selected:
            print("### Proposed additional lines\n")
            print("| ID | Page | Speaker | Guard | Draft text |\n| --- | --- | --- | --- | --- |")
            print("\n".join(selected))
            print("\nCheck voices.md for placeholder and pairing constraints.")
    print("\n## Before handoff\n")
    print("Run the applicable tests from validation.md, including reentry, missing actors and invalid transitions.")
    print("Provide exact changes, evidence and outstanding risks using PLAN.md’s handoff form.")
    print("\n**Direct dependents** · " + (", ".join(i for i, r in tasks.items() if name in dependencies(r)) or "No later task."))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("task", nargs="?", help="Example R10")
    group.add_argument("--ready", nargs="*", metavar="ACCEPTED", help="List tasks ready after these accepted IDs")
    args = parser.parse_args()
    check.assignments()
    tasks = {r["id"]: r for r in check.tsv("tasks.tsv")}
    if args.ready is None:
        if args.task not in tasks:
            parser.error("Choose R00 through R30")
        render(tasks[args.task], tasks)
        return
    accepted = set(args.ready)
    if not accepted <= set(tasks):
        parser.error("Unknown accepted ID")
    for i in sorted(accepted):
        missing = dependencies(tasks[i]) - accepted
        if missing:
            parser.error(f"{i} missing accepted predecessors {sorted(missing)}")
    for i, task in tasks.items():
        if i not in accepted and dependencies(task) <= accepted:
            print(i, task["owner"], task["assignment"], sep="\t")


if __name__ == "__main__":
    main()
