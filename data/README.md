# Research datasets

- `raw/Arrest Data.csv`: original arrest dataset, preserved as supplied.
- `processed/Processed_Arrest_Data_Final.csv`: archived model input; preserve its row order and contents.
- `processed/Regenerated_Arrest_Data.csv`: optional local output from the preprocessing notebook, ignored by Git. Replaying preprocessing produces a different row count, so this output does not replace the archive.

These CSVs are offline research inputs. The website serves aggregate JSON from `public/data/`. Generate those exports with `python scripts/generate_data.py` from the repository root. See [research provenance](../docs/research.md).
