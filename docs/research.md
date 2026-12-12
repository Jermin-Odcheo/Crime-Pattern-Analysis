# Research reproducibility

- The model uses the 145,319 records from the archived processed CSV in their original order. Replaying the preprocessing notebook on the raw snapshot yields 145,767 rows. The source does not document the 448-row difference. The pipeline recovers years by matching the full preprocessed row and its occurrence number for duplicates. All archived rows matched. Where identical keys span several years, every raw occurrence has a corresponding archived row.
- The date window runs from 4 October 2018 to 3 October 2023. The boundary years are partial. Counts describe arrest rows and enforcement activity. Multiple rows can share a case.
- The supplied [SPM-Clustering-Model-Application.ipynb](../notebooks/SPM-Clustering-Model-Application.ipynb) is the source for this four-cluster analysis. It fits all 145,319 archived rows using dense one-hot encoding of age category, age range, race, gender, ethnicity and offence description. The pipeline uses seed 42 and one k-means++ initialisation. The [archived repository notebook](../notebooks/archive/SPM-Clustering-Model-Application.ipynb) contains a separate three-cluster analysis.
- The full-cohort silhouette is 0.12277417 and Davies-Bouldin is 2.54241340, matching the supplied notebook and the paper's rounded scores. To keep offline evaluation practical, the pipeline computes silhouette and Davies-Bouldin with weighted counts of identical encoded rows. It computes the website's PCA projection from the same weighted cohort.
- Apriori groups offences into unordered case transactions at 0.1% minimum support and 10% minimum confidence. Mining across all cases separately yields 482 itemsets and 406 dataset-wide rules. Rule direction defines the confidence calculation and carries no chronological or causal meaning.
- For the four-cluster analysis, Apriori mines case transactions separately within each cluster. A case can contribute rows to multiple clusters. The publication floor of five co-occurring cases removes no rules from this verified run. The regenerated rules match the notebook's saved tables. The paper's Section 3.2.1 gives different totals.
- The PCA export groups coordinates rounded to four decimal places and omits locations shared by fewer than five records. Cluster characteristics are modes. Public assets omit case IDs, exact dates, locations and demographic rows. The dashboard provides no individual risk scoring.

| Cluster | Rules in the paper | Rules in the notebook and website |
| --- | ---: | ---: |
| 0 | 375 | 449 |
| 1 | 279 | 378 |
| 2 | 449 | 565 |
| 3 | 553 | 289 |

