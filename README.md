# CIN Checker

[Open CIN Checker](https://cin-checker-liard.vercel.app/) · [Check a company](https://cin-checker-liard.vercel.app/check) · [Data coverage](https://cin-checker-liard.vercel.app/data)

Search Indian companies and limited liability partnerships by name, Corporate Identification Number (CIN), or LLP Identification Number (LLPIN). Try `L17110MH1973PLC019786` to see the record for Reliance Industries Limited.

## What you can check

- Search by name and choose a suggested match to see its registration details.
- Decode a CIN into listing status, industry code, state, incorporation year, company type, and registration number.
- Paste one identifier per line to check a list in your browser. Single searches and name suggestions use the server.

The hosted app uses a **preview of 24,845 records**. Coverage and status dates vary. A valid format alone cannot confirm registration, and a missing result may reflect a gap in the dataset. Check the [source notes](docs/SOURCES.md) before relying on a result.

## Run locally

Use Node.js 22.13 or later with npm. The app uses built-in Node modules, including SQLite, and needs no external database or API key for the preview.

```sh
git clone https://github.com/varadmore23/CIN-Checker.git
cd CIN-Checker
npm start
```

Open [localhost:4173](http://localhost:4173). Set `HOST` or `PORT` to change the listening address. Run `npm test` to execute the test suite.

## How it works

The Node server renders HTML from `public/` and `views/`. On startup it opens `data/register.db` if present. Otherwise it loads `data/sample.json` into an in-memory SQLite database.

| GET request | Response |
| --- | --- |
| [`/api/meta`](https://cin-checker-liard.vercel.app/api/meta) | Dataset source, date, and record counts |
| [`/api/suggest?q=Reliance`](https://cin-checker-liard.vercel.app/api/suggest?q=Reliance) | Search suggestions |
| [`/api/lookup?q=L17110MH1973PLC019786`](https://cin-checker-liard.vercel.app/api/lookup?q=L17110MH1973PLC019786) | Lookup result for a name or identifier |

## Deploy on Vercel

The Vercel project `cin-checker` is connected to this GitHub repository. Pushes to `main` trigger production deployments. Run `npm test` before merging changes and check the deployment status on GitHub or Vercel.

`vercel.json` routes requests to `api/index.js`, which reuses the Node server and its in-memory register across warm requests. After deployment, check `/api/meta` and the example lookup above.

## License

[MIT](LICENSE)
