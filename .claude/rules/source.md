---
paths:
  - 'src/**/*.ts'
  - 'src/**/*.tsx'
---

# Application source

- Follow the neighboring component and cart-context conventions; avoid unrelated refactors.
- Keep price and eligibility rules independent of presentation when practical, and test calculations at boundary values.
- Preserve accessible labels, keyboard behavior, and existing responsive styling.
- Keep displayed prices at two decimal places. Confirm the approved requirements before choosing calculation order or rounding behavior.
