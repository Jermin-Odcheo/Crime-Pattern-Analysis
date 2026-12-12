import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import OneHotEncoder

from preprocessing import FEATURES, OFFENCE

SEED = 42
CLUSTERS = 4
N_INIT = 1
MODEL_FEATURES = [*FEATURES, OFFENCE]


def fit_clusters(frame: pd.DataFrame):
    encoder = OneHotEncoder(sparse_output=False)
    encoded = encoder.fit_transform(frame[MODEL_FEATURES])
    # Keep the notebook's dense Lloyd fit. Sparse K-means can break ties differently.
    model = KMeans(n_clusters=CLUSTERS, random_state=SEED, n_init=N_INIT,
                   copy_x=False).fit(encoded)
    return encoded, model, encoder


def project_clusters(vectors, weights, labels):
    # Each distinct feature vector contributes once per matching cohort row.
    centered = vectors - np.average(vectors, axis=0, weights=weights)
    covariance = centered.T @ (centered * weights[:, None])
    eigenvalues, basis = np.linalg.eigh(covariance)
    coordinates = centered @ basis[:, -1:-3:-1]
    variance = (eigenvalues[:-4:-1] / eigenvalues.sum()).tolist()

    locations = pd.DataFrame({"x": coordinates[:, 0], "y": coordinates[:, 1],
                              "cluster": labels, "count": weights}).round({"x": 4, "y": 4})
    locations = (locations.groupby(["x", "y", "cluster"], as_index=False)["count"].sum()
                 .sort_values(["count", "cluster", "x", "y"], ascending=[False, True, True, True]))
    return variance, locations.loc[locations["count"].ge(5)].head(1500).to_dict("records")
