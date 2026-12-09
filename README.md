# eco-finance-import-validator

A typed batch validator for portfolio cash-activity and position-snapshot import rows.

## What it does

`validateActivityBatch` accepts a JSON array with the exact documented schema, normalizes identifiers, validates activity type/date/currency/minor-unit values, and returns accepted records alongside row-numbered rejection reasons. Duplicate IDs within a batch, extra fields, invalid calendar dates, unsupported operations, and unsafe or negative amounts are rejected. The HTTP service exposes this at `POST /portfolio-activity/import`; it validates but never imports into an external account system.

## Run and validate

```powershell
npm ci
npm run check
npm run build
npm test
npm start
```

The API listens on `127.0.0.1:4173`; `GET /health` is available. Examples are synthetic. Do not include credentials or personal data in import rows. This project does not trade, initiate payments, or provide investment or credit advice.

See the [architecture](docs/architecture.md) and [project overview](docs/index.html).
