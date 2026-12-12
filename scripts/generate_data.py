import argparse
import json
from pathlib import Path

import pandas as pd
from threadpoolctl import threadpool_limits

from association_rules import MIN_CONFIDENCE, MIN_SUPPORT, mine
from clustering import fit_clusters
from evaluation import evaluate
from preprocessing import DATE, FEATURES, OFFENCE, load_research

ROOT = Path(__file__).resolve().parents[1]


def counts(series):
    return [{"name": str(name), "count": int(count)} for name, count in series.value_counts().items()]


def generate(frame):
    encoded, model, encoder = fit_clusters(frame)
    rules, cases, itemsets = mine(frame)
    evaluation, points = evaluate(frame, encoded, model, encoder)
    del encoded
    cluster_details = []
    scoped_rules = []
    for cluster, rows in frame.assign(cluster=model.labels_).groupby("cluster"):
        scoped, cluster_cases, cluster_itemsets = mine(rows, int(cluster))
        scoped_rules.extend(scoped)
        cluster_details.append({
            "cluster": int(cluster), "count": len(rows), "cases": cluster_cases,
            "itemsets": cluster_itemsets, "rules": len(scoped),
            "offences": [row for row in counts(rows[OFFENCE]) if row["count"] >= 5][:10],
            "characteristics": [
                {"feature": name, **counts(rows[name])[0]} for name in FEATURES
            ],
        })

    dates = frame[DATE]
    categories = counts(frame[OFFENCE])
    grouped = (frame.assign(year=dates.dt.year, name=frame[OFFENCE].fillna(""))
               .groupby(["year", "name"], sort=True).size().rename("count").reset_index())
    return {
        "overview": {
            "records": len(frame), "categories": len(categories), "clusters": len(cluster_details),
            "rules": len(rules), "cases": cases, "itemsets": itemsets,
            "highlights": sorted((rule for rule in rules if rule["lift"] > 1),
                                 key=lambda rule: -rule["support"])[:5],
        },
        "crime-categories": categories,
        "crime-trends": grouped.groupby("year")["count"].sum().reset_index().to_dict("records"),
        "crime-distribution": grouped.to_dict("records"),
        "clusters": cluster_details,
        "pca-points": points,
        "association-rules": [*rules, *scoped_rules],
        "model-evaluation": evaluation,
        "metadata": {
            "place": "Colorado Springs", "start": dates.min().date().isoformat(),
            "end": dates.max().date().isoformat(),
            "missingOffences": int(frame[OFFENCE].isna().sum()),
            "supportFloor": MIN_SUPPORT, "confidenceFloor": MIN_CONFIDENCE,
        },
    }


def main():
    parser = argparse.ArgumentParser(description="Generate static CrimeLens research data")
    parser.add_argument("--raw", type=Path, default=ROOT / "data" / "raw" / "Arrest Data.csv")
    parser.add_argument("--reference", type=Path, default=ROOT / "data" / "processed" / "Processed_Arrest_Data_Final.csv",
                        help="Archived processed CSV used by the model notebook")
    parser.add_argument("--output", type=Path, default=ROOT / "public" / "data")
    args = parser.parse_args()
    frame = load_research(args.raw, args.reference)
    with threadpool_limits(limits=2):
        data = generate(frame)
    args.output.mkdir(parents=True, exist_ok=True)
    for name, payload in data.items():
        (args.output / f"{name}.json").write_text(
            json.dumps(payload, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )
    print(f"{len(frame):,} records, {data['overview']['rules']} global rules")
    print(data["model-evaluation"])


if __name__ == "__main__":
    main()
