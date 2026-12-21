# Zoho / Odoo CRM Integration — adapter lab

A portfolio middleware demo that normalizes Zoho-shaped and Odoo-shaped CRM records, validates required fields, maps between provider field shapes, and creates a deterministic synchronization plan. A mock adapter demonstrates idempotent contact upserts and isolated failures.

```mermaid
flowchart LR
 A[Source CRM fixture] --> B[Normalize and validate]
 B --> C[Deduplicate]
 C --> D[Target field mapping]
 D --> E[Dry-run plan]
 E --> F[Mock adapter]
 F --> G[Sync report]
```

## Usage

Node.js 20+, no dependencies, account credentials or external requests needed.

```bash
node integration.mjs
node --test integration.test.mjs
```

## What is demonstrated

- Zoho-shaped and Odoo-shaped contact normalization
- Stable deduplication and mapping keys
- Dry-run by default
- Idempotent mock upsert and per-record error states
- Unit tests with fictional records

This is a simulated integration, not production Zoho/Odoo connectivity. To deploy it, implement authenticated provider adapters using the official APIs for the target account/version; add secure secret storage, pagination, rate-limit retries, durable deduplication, reconciliation and audit logs. Do not put real customer data or tokens in Git.

**Portfolio:** [talhasiddiqui.dev](https://talhasiddiqui.dev)
