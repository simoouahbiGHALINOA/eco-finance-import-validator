# Architecture

## Validation pipeline

`validateActivityBatch` accepts unknown JSON and returns normalized accepted rows plus row-indexed rejection reasons. It verifies exact object keys, string identifiers, supported portfolio activity types, calendar-valid ISO dates, uppercase currency codes, and non-negative safe integer minor-unit amounts. A valid event ID may appear only once in the accepted batch.

## Service boundary

`POST /portfolio-activity/import` returns the validation report and a synthetic-data marker. It does not persist rows or forward them to financial systems. Request bodies are size limited, and fields outside the schema (including credential-like fields) are rejected. `GET /health` is a liveness endpoint.

## Determinism

Input order is preserved in accepted and rejected rows; errors are emitted in stable field-check order. The service uses no current-time values, network calls, or numeric floating-point conversions.
