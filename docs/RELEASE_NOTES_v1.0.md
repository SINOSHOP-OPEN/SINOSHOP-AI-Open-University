# SINOSHOP Open University v1.0 Release Notes

This release completes full internationalization and end-to-end link verification for the SinoSFT floating tunnel open-source project.

## What we finished

- 52 HTML pages under a bilingual framework, with English as the default landing language. Every page supports one-click switching between English and Chinese.
- 8 public repositories refactored: English-first `README.md` paired with `README_CN.md`, with full bidirectional interlinking.
- Unified technical terminology aligned with `docs/Glossary.md`, covering tidal power, floating breakwater, LCS dynamic load cancellation, A/B/C data tiering and blind-hash attestation.
- Verified submission pipeline: the `verify_submission.py` entry point, sandbox preview and issue contribution form are all functional.
- Clean cookie-free, trace-free test passed; all link health was scanned by an automated check script. Broken links have been fixed.

## Limitations & Boundaries

To ensure full transparency and engineering integrity, we explicitly state:

1. The SV-001 teaching package is still in final security review and will be published only after that review is cleared. No release date is committed.
2. Wiki content will be migrated into the `docs/` directory for better bilingual management.
3. All simulations are idealized numerical demonstrations, not full-scale engineering certifications.

## Next Roadmap

1. Expand the marine engineering terminology glossary.
2. Migrate Wiki content into `docs/`.
3. Schedule automated broken-link health checks.
