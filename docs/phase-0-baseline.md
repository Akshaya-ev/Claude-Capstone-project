Status: Pending human review

# Phase 0 baseline (captured 2026-12-04, branch `main`, HEAD 069c143)

All results below were observed by running the commands in this repository. No `src/` file was edited.

## Environment

- Node v26.12.0, npm 11.20.0. The repo pins Node 14.17.3 (`.nvmrc`, `engines`). This is a mismatch, so results may differ from the intended environment.
- `npm ci` FAILED: `package-lock.json` is out of sync with `package.json` (for example, ajv/json-schema-traverse entries). I installed with `npm install --no-package-lock --no-audit --no-fund`, which did not change the lockfile. The installed versions are therefore resolved fresh and not the locked ones: styled-components 5.3.11, react 18.3.1, typescript 4.9.5.
- `git status` after the install is unchanged: only the untracked SDLC files.

## 1. `npm run typecheck` - NOT RUNNABLE

`npm error Missing script: "typecheck"`. `package.json` has no `typecheck` script, but `CLAUDE.md` and the post-edit hook both call it.

Substitute run (not the official command): `npx tsc --noEmit -p .` exited 2 with 10 errors:

- `src/contexts/cart-context/__tests__/useCartProducts.test.tsx`: 6 errors (TS2540, assigning to read-only `default`).
- `src/index.tsx`: 3 errors (missing types for `react-dom/client`; `ThemeProvider` and `GlobalStyle` not valid JSX components).
- `src/utils/test/test-utils.tsx`: 1 error (`ThemeProvider` not a valid JSX component).

These look like type-version conflicts: `@types/react-dom` ^17 and a nested `@types/react` under `@testing-library/react`. I have not confirmed the cause.

## 2. `npm run lint` (`eslint ./src`) - FAILED, exit 1

9 problems: 7 errors and 2 warnings. The errors are `testing-library/*` rules in `Checkbox.test.tsx`, `CartProducts.test.tsx`, `Filter.test.tsx`, and `ProductsContextProvider.test.tsx`. The warnings are unused vars in `src/commons/style/index.d.ts`.

## 3. `npm test -- --coverage --watchAll=false` (run with `CI=true`) - FAILED, exit 1

- Test Suites: 9 failed, 9 passed, 18 total.
- Tests: 9 failed, 19 passed, 28 total.
- Snapshots: 9 failed, 3 passed.
- All 9 failures are "should render correctly" snapshot tests. They fail in Filter, CartProduct, CartProducts, Cart, Product, Products, GithubCorner, Loader, and App.
- The sampled diff (Filter) shows only changed styled-components class hashes (for example `cVDNWF` vs `gmZMUe`). This is consistent with the styled-components version drift above. It is not confirmed for all 9, and the snapshots were NOT updated.

### Coverage vs thresholds

| Metric     | Actual | Threshold | Result  |
| ---------- | ------ | --------- | ------- |
| Statements | 90.68% | 90%       | Met     |
| Branches   | 51.72% | 64%       | NOT MET |
| Functions  | 88.65% | 90%       | NOT MET |
| Lines      | 91.51% | 90%       | Met     |

Jest reported the branches and functions thresholds as not met.

Coverage was measured while the 9 snapshot tests were failing, so it may not represent a clean baseline.

## Conclusion

The baseline is NOT green. Typecheck cannot be run as specified, lint fails, 9 tests fail, and two coverage thresholds are missed. Thresholds were not changed. The human must decide how to treat this (for example, fix the environment or lockfile, add a `typecheck` script, or accept the known failures as the pre-existing baseline) before Phase 1.
