Status: Pending human review

# T-01: Baseline snapshot failure evidence (before any promo-code change)

Task: T-01 in `docs/impl-plan.md`. Evidence only; no `src/` file was edited.
Run: 2026-12-04, `CI=true npm test -- --watchAll=false --colors=false`, Node v26.12.0 (repo pins 14.17.3), dependencies installed with `--no-package-lock` (see `docs/phase-0-baseline.md`).
Raw output: 1920 lines, kept outside the repo (`/tmp/t01-full.txt` on this machine, not committed). Re-run the command above to reproduce.

## Result (observed)

- Test Suites: 9 failed, 9 passed, 18 total
- Tests: 9 failed, 19 passed, 28 total
- Snapshots: 9 failed, 3 passed, 12 total
- Same totals as `docs/phase-0-baseline.md`.

## Per-snapshot classification

Method: every changed line (`-`/`+`) in each snapshot diff was checked by script. A diff is "class-hash drift" if every changed line is a `class="..."` attribute. The 4 snapshots marked (a) also show a changed `"container": <div>` line pair whose text is identical on both sides; I did not inspect why jest marks it changed, so it is not shown to be a real structural change, but it was not read line by line either.

| Snapshot (test file)                                                                                 | Result | Changed `class=` lines | Other changed lines | Classification   |
| ---------------------------------------------------------------------------------------------------- | ------ | ---------------------- | ------------------- | ---------------- |
| Cart (`src/components/Cart/Cart.test.tsx`)                                                           | FAIL   | 16                     | 2 (a)               | class-hash drift |
| Product (`src/components/Products/Product/Product.test.tsx`)                                         | FAIL   | 28                     | 0                   | class-hash drift |
| CartProducts (`src/components/Cart/CartProducts/CartProducts.test.tsx`)                              | FAIL   | 112                    | 0                   | class-hash drift |
| CartProduct (`src/components/Cart/CartProducts/CartProduct/CartProduct.test.tsx`)                    | FAIL   | 36                     | 0                   | class-hash drift |
| Products (`src/components/Products/Products.test.tsx`)                                               | FAIL   | 84                     | 0                   | class-hash drift |
| Filter (`src/components/Filter/Filter.test.tsx`)                                                     | FAIL   | 32                     | 2 (a)               | class-hash drift |
| Loader (`src/components/Loader/Loader.test.tsx`)                                                     | FAIL   | 4                      | 2 (a)               | class-hash drift |
| GithubCorner (`src/components/Github/GithubCorner/GithubCorder.test.tsx`)                            | FAIL   | 4                      | 2 (a)               | class-hash drift |
| App (`src/components/App/App.test.tsx`)                                                              | FAIL   | 88                     | 0                   | class-hash drift |
| CartContextProvider (`src/contexts/cart-context/__tests__/CartContextProvider.test.tsx`)             | PASS   | n/a                    | n/a                 | passes           |
| ProductsContextProvider (`src/contexts/products-context/__tests__/ProductsContextProvider.test.tsx`) | PASS   | n/a                    | n/a                 | passes           |
| GithubStarButton (`src/components/Github/GithubStarButton/GithubStarButton.test.tsx`)                | PASS   | n/a                    | n/a                 | passes           |

The 3 passing snapshots are the only clean regression signal for later tasks (DR-06). The pass/fail mapping comes from the run's PASS/FAIL lines; the 12 snapshot assertions are one per test file (grep of `toMatchSnapshot`).

## What this does and does not show

- Shown: all 9 failing snapshots differ only in `class=` attribute values (plus the 4 unexplained identical-text `container` lines). This fits styled-components class-hash drift from the freshly resolved version (5.3.11) instead of the locked one, as `docs/phase-0-baseline.md` suggested.
- Not shown: that the hash drift is caused by the version difference (cause not tested; the lockfile install was not attempted).
- Not shown: the exact `-`/`+` text of each diff is not reproduced here; it lives in the raw output only.
- For T-15 and T-19: after the promo change, the Cart snapshot should still differ only in `class=` values. Any added or removed element would be a structural change and needs review. Snapshots are not to be updated to make a run pass.

Not approved. A named human reviews this evidence with the rest of Phase 5.
