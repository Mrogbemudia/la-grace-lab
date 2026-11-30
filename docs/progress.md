# Progress

- Phase 1 Scope: DONE
- Phase 2 Plan: DONE
- Phase 3 Architecture: DONE (ADR-001 to ADR-012 accepted)
- Phase 4 Develop: IN PROGRESS
  - Scaffold + F01 Patient accounts: DONE (owner ran it)
  - F02 Test catalog: DONE (tests pass, /catalog works; placeholder seed data until real price list)
  - F06 Telegram admin core, Part A (website side): CODE WRITTEN, NOT YET RUN
  - F06 Part B (n8n on Oracle: Docker, Caddy, DuckDNS, workflows): NOT STARTED, owner has not created the VM yet
## Decisions added
- FIRST_ADMIN_PHONE read only from environment (owner tests with own number, switches to 0703 635 9661 before launch).
- Internal security = shared secret over HTTPS (ADR/architecture updated).
- ADR-012 DuckDNS + Caddy for HTTPS.
## Next
Run Part A checks, then F06 Part B setup guide + workflows, then F03 booking (uses sendAdminAlert).
## Open items
- Real price list (names and naira prices, general collection price).
- Real logo file.
- Duplicate ADR files in docs/decisions can be deleted by the owner.
