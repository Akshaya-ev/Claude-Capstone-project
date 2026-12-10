---
description: Propose a codebase-grounded architecture for approved requirements.
---

Use the `architect` subagent. Read the approved requirements and inspect the current cart context, total calculation, formatter, and relevant UI. Propose components, responsibilities, Mermaid diagram, data flow, and technology choices in `docs/architecture.md`.

Prefer pure pricing functions with the cart context extended as needed. Cite files actually inspected, avoid over-engineering, and do not invent rules. Start with `Status: Pending human review`; stop for human approval before Phase 3.
