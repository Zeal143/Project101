# Irish International Student Hub - frontend prototype

A static HTML/CSS/JS frontend (Bootstrap 5 + Chart.js) implementing the pages
from the Requirements Specification: registration/login, the unified
dashboard, the expense tracker, the bin schedule tracker, and account
settings.

This prototype has **no backend** - all data (user "session", expenses,
budgets, savings goal, bin info) is stored in the browser's `localStorage`
via the helper object `Hub` in `js/app.js`, so you can click through the
whole app and see it behave realistically before the Flask/MySQL API exists.

## Running it on localhost

Because the pages use `fetch`-style relative paths and ES modules-free
scripts, you can run them from any simple static server. From this folder:

**Python 3**
```bash
python3 -m http.server 8000
```
Then open http://localhost:8000

**Node (if you have it installed)**
```bash
npx serve .
```

You can also just double-click `index.html` to open it directly in a
browser, but a local server is recommended so relative paths behave the same
as a real deployment.

## File structure

```
student-hub/
├── index.html        # Registration / login page
├── dashboard.html     # Unified dashboard (Requirement 4)
├── expenses.html       # Expense tracker, budgets, savings goal (Req. 2 & 5)
├── bins.html            # Bin schedule tracker (Requirement 3)
├── account.html          # Account settings + demo data reset
├── css/style.css           # Shared design tokens and component styles
└── js/app.js                 # Shared data layer (Hub object), navbar, bin schedule logic
```

## How the data layer maps to the future API

`js/app.js` exposes a single `Hub` object. When the Flask REST API described
in section 4.2 of the SRS is ready, replace the body of these functions with
`fetch()` calls (keeping the same function names/signatures so the pages
don't need to change much):

| Hub function          | Future endpoint                          |
| ---------------------- | ----------------------------------------- |
| `login()` / `currentUser()` | `POST /api/auth/login`, JWT stored instead of `hub_user` |
| `getExpenses()` / `addExpense()` / `deleteExpense()` | `GET/POST/DELETE /api/expenses` |
| `getBudgets()` / `setBudget()` | `GET/POST /api/budgets` |
| `getGoal()` / `setGoal()` | `GET/POST /api/savings` |
| `getBinInfo()` / `setBinInfo()` / `nextCollections()` | `POST /api/bins` (save Eircode/provider), `GET /api/bins` (schedule lookup) |

## Notes

- The bin schedule is generated client-side from a small mock table
  (`Hub.PROVIDER_SCHEDULES`) using simple weekday/frequency rules per
  provider (Panda, Greyhound, Thorntons). This stands in for the seeded
  database schedule described in the SRS.
- The Eircode field is validated against a loose pattern
  (`[A-Z]\d{2}\s?[A-Z0-9]{4}`, e.g. `D01 F5P2`).
- "Demo mode" login does not check a password - entering any email creates
  a session so you can explore the rest of the app.
