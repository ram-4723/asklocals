# Testing strategy

Backend
- Unit (JUnit 5 + Mockito): reputation rules, vote toggle, token rotation and reuse detection.
- Integration: `@SpringBootTest` + Testcontainers MongoDB; MockMvc incl. 401/403 and Problem Details shape.
- `@DataMongoTest` for geo queries and indexes.
- Parity tests: replay the same requests to Express and Spring, compare status + JSON (ignore volatile fields). Required before switching a route.
- JaCoCo ≥ 80% on services.

Frontend
- Vitest + Testing Library; MSW for API mocks; `vitest-axe`.
- Playwright E2E: register, login, refresh after expiry, ask, answer, vote, accept, report, nearby feed.
- Lighthouse CI: performance ≥ 90, accessibility ≥ 95.

Security: OWASP ZAP baseline against staging; dependency scans in CI.
