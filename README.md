# CrimeLens

A static dashboard for exploring historical Colorado Springs arrest records, K-means clusters and case-level offence associations. It uses the archived dataset from *Clustering and Predictive Sequencing: Uncovering Criminal Profiles and Crime Type Connectivity*.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/` | React application, pages, components and data service |
| `public/` | Published JSON data and research paper served by Vite |
| `data/` | Raw and archived processed CSV inputs for offline research |
| `notebooks/` | Research notebooks and archived analysis |
| `scripts/` | Python data generation and research audit tools |
| `docs/` | Research provenance and reproducibility notes |

Build, deployment and dependency configuration stays at the repository root. Local dependencies, build output and notebook checkpoints are ignored.

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

The checked-in JSON files are ready to use. Run `npm run build` and `npm run preview` to serve the production build. Set `VITE_APP_NAME` before building to change the display name.

## Regenerate the research data

Use Python 3.12. Create a virtual environment with `python -m venv .venv`. Activate it with `.venv\Scripts\Activate.ps1` on Windows or `source .venv/bin/activate` on macOS and Linux.

```sh
python -m pip install -r requirements.txt
python scripts/generate_data.py
npm run build
```

The pipeline reads `data/raw/Arrest Data.csv` and `data/processed/Processed_Arrest_Data_Final.csv` and writes nine static JSON files to `public/data/`. Use `--raw`, `--reference` and `--output` to override paths. The source notebooks are preserved in `notebooks/`; see [notebook instructions](notebooks/README.md).

See [research reproducibility](docs/research.md) for dataset provenance, modelling choices and verified rule counts.

## Deploy to Vercel

Import the repository into Vercel with the repository root as the project directory. The checked-in configuration uses Vite, `npm run build`, the `dist` output directory and a React Router fallback. To update an existing deployment, regenerate the data, review the JSON changes, and push the updates to the Git branch connected to Vercel.

The frontend loads route-specific data through `src/services/data.ts`. An alternative service can implement the same JSON contract and be selected with `VITE_DATA_BASE_URL` at build time.

## Research credits

Jermin Odcheo, Helaena Mhaecaika Tadina, Greg Anthony Bangyay, Jan Michael Tugade, Jan Michael Villanueva and Joefrey Toriano.

[Original research repository](https://github.com/Jermin-Odcheo/Crime-Pattern-Analysis) · [MIT License](LICENSE)
