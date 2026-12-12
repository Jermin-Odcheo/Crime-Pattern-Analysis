"""Audit rule-count sensitivity on raw arrest data without changing site exports."""
import argparse
import unicodedata
from pathlib import Path

import numpy as np
import pandas as pd
from mlxtend.frequent_patterns import apriori, association_rules
from mlxtend.preprocessing import TransactionEncoder
from sklearn.cluster import KMeans
from sklearn.preprocessing import OneHotEncoder
from threadpoolctl import threadpool_limits

from association_rules import MIN_CONFIDENCE, MIN_SUPPORT
from clustering import CLUSTERS, N_INIT, SEED, fit_clusters
from preprocessing import CASE, DATE, FEATURES, OFFENCE, PROCESSED, load_research

ROOT = Path(__file__).resolve().parents[1]
ARREST = "Arrest Number"


def mine_transactions(rows, group, supports, dense=False):
    baskets = rows.groupby(group, dropna=True)[OFFENCE].agg(set)
    encoder = TransactionEncoder().fit(baskets)
    encoded = encoder.transform(baskets, sparse=not dense)
    matrix = (pd.DataFrame(encoded, columns=encoder.columns_) if dense else
              pd.DataFrame.sparse.from_spmatrix(encoded.astype("uint8"), columns=encoder.columns_)
              .astype(pd.SparseDtype(bool, False)))
    results = {}
    itemsets = apriori(matrix, min_support=min(supports), use_colnames=True)
    for support in supports:
        filtered = itemsets.loc[itemsets.support >= support]
        rules = association_rules(filtered, num_itemsets=len(baskets), metric="confidence",
                                  min_threshold=MIN_CONFIDENCE) if not filtered.empty else filtered
        results[support] = (len(baskets), len(filtered), len(rules),
                            *(int(rules.confidence.ge(c).sum()) if len(rules) else 0 for c in (.2, .5)),
                            int(rules.lift.gt(1).sum()) if len(rules) else 0)
    return results


def run(name, rows, fit=True, supports=(MIN_SUPPORT,), labels=None, group=CASE):
    if fit:
        encoded, model, encoder = fit_clusters(rows)
        labels = model.labels_
        del encoded
        print(name, "features", sum(map(len, encoder.categories_)), "cluster rows",
              np.bincount(labels).tolist(), flush=True)
    global_counts = mine_transactions(rows, group, (MIN_SUPPORT,))[MIN_SUPPORT]
    print(name, "global", global_counts, flush=True)
    if labels is None:
        return
    rows = rows.assign(cluster=labels)
    for label, cluster in rows.groupby("cluster"):
        print(name, "cluster", label, mine_transactions(cluster, group, supports), flush=True)
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw", type=Path, default=ROOT / "data" / "raw" / "Arrest Data.csv")
    parser.add_argument("--reference", type=Path, default=ROOT / "data" / "processed" / "Processed_Arrest_Data_Final.csv")
    args = parser.parse_args()
    raw = pd.read_csv(args.raw, dtype={CASE: str, ARREST: str})
    print("Raw shape", raw.shape, "exact duplicate rows beyond first", raw.duplicated().sum())
    print(pd.DataFrame({"dtype": raw.dtypes, "missing": raw.isna().sum()}).to_string())
    for key in (CASE, ARREST):
        values = raw[key].dropna()
        print(key, "distinct", values.nunique(), "repeated rows beyond first", values.duplicated().sum())

    raw[DATE] = pd.to_datetime(raw[DATE], format="%m/%d/%Y %I:%M:%S %p", errors="coerce")
    print("Dates", raw[DATE].min(), raw[DATE].max(), "unparsed", raw[DATE].isna().sum())
    cutoff = raw[DATE].max() - pd.Timedelta(days=1825)
    rolling = raw.loc[raw[DATE].ge(cutoff), [*PROCESSED, DATE, ARREST]].copy()
    calendar = raw.loc[raw[DATE].dt.year.between(2018, 2023), [*PROCESSED, DATE, ARREST]].copy()

    def clean(rows, name):
        print(name, "date-selected", len(rows), "cutoff", rows[DATE].min(), flush=True)
        rows = rows.loc[~rows[CASE].str.contains("____-________", na=False)].copy()
        print(name, "after placeholders", len(rows))
        rows = rows.dropna(subset=[CASE, *FEATURES]).copy()
        print(name, "after required fields", len(rows), "missing offence", rows[OFFENCE].isna().sum())
        print(name, "before simplified", rows[OFFENCE].nunique(), "after", rows[OFFENCE].str.split(" - ", n=1).str[0].nunique())
        rows[OFFENCE] = rows[OFFENCE].str.split(" - ", n=1).str[0]
        print(name, "duplicate projected rows beyond first", rows[PROCESSED].duplicated().sum(), flush=True)
        return rows

    rolling = clean(rolling, "rolling")
    calendar = clean(calendar, "calendar")
    pd.testing.assert_frame_equal(rolling[[*PROCESSED, DATE]].reset_index(drop=True),
                                  load_research(args.raw, None)[[*PROCESSED, DATE]])
    archived = load_research(args.raw, args.reference)
    print("Archive dates", archived[DATE].min(), archived[DATE].max(),
          "rows", len(archived), "offences", archived[OFFENCE].nunique(),
          "duplicate projected rows beyond first", archived[PROCESSED].duplicated().sum())
    extra_cases = rolling.loc[~rolling[CASE].isin(archived[CASE])]
    print("Rolling cases wholly absent from archive", extra_cases[CASE].nunique(),
          "rows", len(extra_cases), "by year", extra_cases[DATE].dt.year.value_counts().sort_index().to_dict())
    for col in PROCESSED:
        if col != CASE:
            print("Categories", col, "raw", raw[col].nunique(), "rolling", rolling[col].nunique())
    print("Results tuples: cases (or arrests), itemsets, rules at confidence >= .10 / .20 / .50, rules with lift > 1 and confidence >= .10", flush=True)
    with threadpool_limits(limits=2):
        baseline = run("archived", archived, supports=(.0005, MIN_SUPPORT, .002))
        rolling_fit = run("rolling", rolling)
        run("calendar", calendar)
        punct = rolling.assign(**{OFFENCE: rolling[OFFENCE].map(
            lambda value: " ".join("".join(" " if unicodedata.category(c).startswith("P") else c
                                          for c in value).split()) if pd.notna(value) else value)})
        print("Punctuation-normalised offence categories", punct[OFFENCE].nunique(), flush=True)
        run("rolling plus punctuation normalisation", punct)
        reduced = baseline.drop_duplicates(PROCESSED)
        run("archived deduplicated with fixed labels", reduced, fit=False, labels=reduced.cluster)
        # A case can belong to several clusters. This variant uses its full basket in each.
        for label, rows in baseline.groupby("cluster"):
            full = archived.loc[archived[CASE].isin(rows[CASE])]
            print("full case basket", label, mine_transactions(full, CASE, (MIN_SUPPORT,)), flush=True)
        run("rolling by arrest with fixed labels", rolling_fit, fit=False,
            labels=rolling_fit.cluster, group=ARREST)
        demographic = OneHotEncoder(sparse_output=False).fit_transform(archived[FEATURES])
        labels = KMeans(n_clusters=CLUSTERS, random_state=SEED, n_init=N_INIT).fit_predict(demographic)
        run("archived without offence in clustering", archived, fit=False, labels=labels)
        cluster = baseline.loc[baseline.cluster.eq(0)]
        dense = mine_transactions(cluster, CASE, (MIN_SUPPORT,), dense=True)
        sparse = mine_transactions(cluster, CASE, (MIN_SUPPORT,))
        assert dense == sparse
        print("Dense and sparse transaction count parity, archive cluster 0", dense, flush=True)


if __name__ == "__main__":
    main()
