import pandas as pd
from mlxtend.frequent_patterns import apriori, association_rules
from mlxtend.preprocessing import TransactionEncoder

from preprocessing import CASE, OFFENCE

MIN_SUPPORT = 0.001
MIN_CONFIDENCE = 0.10


def mine(frame: pd.DataFrame, cluster: int | None = None):
    transactions = frame.groupby(CASE)[OFFENCE].agg(lambda values: list(values.dropna()))
    encoder = TransactionEncoder()
    encoded = encoder.fit(transactions).transform(transactions, sparse=True)
    matrix = pd.DataFrame.sparse.from_spmatrix(encoded.astype("uint8"), columns=encoder.columns_)
    matrix = matrix.astype(pd.SparseDtype(bool, False))
    itemsets = apriori(matrix, min_support=MIN_SUPPORT, use_colnames=True)
    if itemsets.empty:
        return [], len(transactions), 0
    rules = association_rules(itemsets, num_itemsets=len(transactions),
                              metric="confidence", min_threshold=MIN_CONFIDENCE)
    result = []
    for row in rules.itertuples(index=False):
        # Suppress very rare combinations in the smaller, demographic-derived slices.
        if cluster is not None and round(row.support * len(transactions)) < 5:
            continue
        result.append({
            "antecedent": sorted(row.antecedents), "consequent": sorted(row.consequents),
            "support": row.support, "confidence": row.confidence, "lift": row.lift,
            "cluster": cluster,
        })
    result.sort(key=lambda r: (-r["confidence"], -r["support"], r["antecedent"], r["consequent"]))
    return result, len(transactions), len(itemsets)
