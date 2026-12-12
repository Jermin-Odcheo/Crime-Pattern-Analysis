from pathlib import Path

import pandas as pd

CASE = "Case Number"
OFFENCE = "Statute or Ordinance Description"
DATE = "Arrest Date Time"
FEATURES = ["Age Category", "Age Range", "Race", "Gender", "Ethnicity"]
PROCESSED = [CASE, "Age Category", OFFENCE, *FEATURES[1:]]


def load_research(raw: Path, reference: Path | None) -> pd.DataFrame:
    """Reproduce the preprocessing notebook while retaining dates for aggregates."""
    frame = pd.read_csv(raw, usecols=[*PROCESSED, DATE], dtype={CASE: str})
    frame[DATE] = pd.to_datetime(frame[DATE], format="%m/%d/%Y %I:%M:%S %p", errors="coerce")
    end = frame[DATE].max()
    frame = frame.loc[frame[DATE].ge(end - pd.Timedelta(days=5 * 365))]
    frame = frame.loc[~frame[CASE].str.contains("____-________", na=False)].copy()
    frame[OFFENCE] = frame[OFFENCE].str.split(" - ", n=1).str[0]
    frame = frame.dropna(subset=[CASE, *FEATURES]).reset_index(drop=True)
    if frame.empty:
        raise ValueError("No usable records were found in the research window.")
    if reference:
        expected = pd.read_csv(reference, dtype={CASE: str})
        # The archived processed CSV is the notebook's input and defines the cohort.
        # Match the nth occurrence of each complete row to recover its source year.
        occurrence = "_occurrence"
        def keyed(rows):
            return rows.assign(**{occurrence: rows.groupby(PROCESSED, dropna=False).cumcount()})

        frame = keyed(expected[PROCESSED]).merge(
            keyed(frame), on=[*PROCESSED, occurrence], how="left", validate="one_to_one",
        ).drop(columns=occurrence)
        if frame[DATE].isna().any():
            raise ValueError("Some archived records could not be matched to a source date.")
    return frame
