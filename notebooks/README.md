# Research notebooks

Run each notebook with its own directory as the working directory; dataset paths are relative to that directory.

- `Arrest-Data-Preprocess-final.ipynb`: original preprocessing workflow. Writes `../data/processed/Regenerated_Arrest_Data.csv` to keep the archived model input intact.
- `SPM-Clustering-Model-Application.ipynb`: supplied four-cluster model used by the dashboard pipeline.
- `archive/SPM-Clustering-Model-Application.ipynb`: older three-cluster analysis recovered from the tracked Jupyter checkpoint. Retained for research history.

Saved outputs are preserved. Notebooks may require Jupyter, Matplotlib and Seaborn in addition to the pipeline dependencies in `../requirements.txt`; Tkinter desktop cells need a graphical Python installation. The reproducible website export uses `python scripts/generate_data.py` from the repository root.
