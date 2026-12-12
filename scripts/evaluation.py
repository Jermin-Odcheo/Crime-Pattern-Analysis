import numpy as np
from scipy.sparse import csr_matrix
from sklearn.cluster import KMeans
from sklearn.metrics import pairwise_distances, pairwise_distances_chunked

from clustering import CLUSTERS, MODEL_FEATURES, N_INIT, SEED, project_clusters


def silhouette_by_vector(vectors, labels, weights, cluster_sizes):
    """Calculate exact Euclidean silhouettes using counts of identical rows."""
    sparse_vectors = csr_matrix(vectors)
    membership = np.eye(CLUSTERS)[labels] * weights[:, None]

    def reduce(distances, start):
        local_labels = labels[start:start + len(distances)]
        index = np.arange(len(distances))
        sizes = cluster_sizes[local_labels]
        sums = distances @ membership
        within = sums[index, local_labels] / np.maximum(sizes - 1, 1)
        means = sums / cluster_sizes
        means[index, local_labels] = np.inf
        nearest = means.min(axis=1)
        denominator = np.maximum(within, nearest)
        return np.divide(nearest - within, denominator, out=np.zeros_like(within),
                         where=(denominator > 0) & (sizes > 1))

    return np.concatenate(list(pairwise_distances_chunked(
        sparse_vectors, reduce_func=reduce, working_memory=64,
    )))


def evaluate(frame, encoded, model, encoder):
    grouped = (frame.assign(cluster=model.labels_)
               .groupby([*MODEL_FEATURES, "cluster"], sort=False, dropna=False)
               .size().rename("count").reset_index())
    vectors = encoder.transform(grouped[MODEL_FEATURES])
    labels = grouped["cluster"].to_numpy()
    weights = grouped["count"].to_numpy()
    sizes = np.bincount(labels, weights=weights, minlength=CLUSTERS)
    silhouettes = silhouette_by_vector(vectors, labels, weights, sizes)

    # Davies–Bouldin uses the mean distance to each cluster's centroid.
    centers = np.eye(CLUSTERS)[labels].T @ (vectors * weights[:, None]) / sizes[:, None]
    distances = np.linalg.norm(vectors - centers[labels], axis=1)
    scatter = np.bincount(labels, weights=distances * weights) / sizes
    separation = pairwise_distances(centers)
    separation[separation == 0] = np.inf
    davies_bouldin = ((scatter[:, None] + scatter[None, :]) / separation).max(axis=1).mean()
    variance, points = project_clusters(vectors, weights, labels)
    elbow = [
        {"k": k, "inertia": model.inertia_ if k == CLUSTERS else
         KMeans(n_clusters=k, random_state=SEED, n_init=N_INIT, copy_x=False).fit(encoded).inertia_}
        for k in range(1, min(5, len(encoded)) + 1)
    ]
    evaluation = {
        "silhouette": np.average(silhouettes, weights=weights),
        "clusterSilhouettes": [
            {"cluster": label, "score": np.average(silhouettes[labels == label],
                                                    weights=weights[labels == label])}
            for label in range(CLUSTERS)
        ],
        "daviesBouldin": davies_bouldin,
        "inertia": model.inertia_,
        "elbow": elbow,
        "elbowSample": len(encoded),
        "variance": variance,
        "parameters": {"Clusters": CLUSTERS, "Seed": SEED, "Fitted records": len(encoded),
                       "Initialisations": N_INIT, "Initialisation": "k-means++"},
    }
    return evaluation, points
