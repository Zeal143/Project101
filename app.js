/* Irish International Student Hub - shared app logic
   Everything is stored in localStorage so the demo works fully offline,
   with no backend required. Replace the Hub.* functions with real fetch()
   calls to the Flask REST API described in the SRS when the backend exists. */

const Hub = {
  /* ---------------- storage helpers ---------------- */
  KEYS: {
    user: 'hub_user',
    expenses: 'hub_expenses',
    budgets: 'hub_budgets',
    goal: 'hub_savings_goal',
    bins: 'hub_bin_info'
  },

  get(key, fallback) {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    try { return JSON.parse(raw); } catch { return fallback; }
  },

  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },

  categories: ['Groceries', 'Rent', 'Transport', 'Entertainment', 'Utilities', 'Other'],

  providers: ['Panda', 'Greyhound', 'Thorntons'],

  /* ---------------- seed data (first run only) ---------------- */
  seed() {
    if (!this.get(this.KEYS.expenses)) {
      const today = new Date();
      const d = (offset) => {
        const dt = new Date(today);
        dt.setDate(dt.getDate() - offset);
        return dt.toISOString().slice(0, 10);
      };
      this.set(this.KEYS.expenses, [
        { id: 1, date: d(1), category: 'Groceries', description: 'Tesco shop', amount: 32.40 },
        { id: 2, date: d(2), category: 'Transport', description: 'Leap card top-up', amount: 20.00 },
        { id: 3, date: d(3), category: 'Entertainment', description: 'Cinema', amount: 14.50 },
        { id: 4, date: d(4), category: 'Rent', description: 'Monthly rent share', amount: 450.00 },
        { id: 5, date: d(6), category: 'Groceries', description: 'Lidl shop', amount: 27.80 },
        { id: 6, date: d(8), category: 'Utilities', description: 'Electricity top-up', amount: 25.00 }
      ]);
    }
    if (!this.get(this.KEYS.budgets)) {
      this.set(this.KEYS.budgets, {
        Groceries: 200, Rent: 500, Transport: 60, Entertainment: 70, Utilities: 50, Other: 40
      });
    }
    if (!this.get(this.KEYS.goal)) {
      this.set(this.KEYS.goal, { name: 'Summer trip', target: 600, current: 320 });
    }
  },

  /* ---------------- auth (mock - no backend yet) ---------------- */
  currentUser() { return this.get(this.KEYS.user, null); },

  login(name, email) {
    this.set(this.KEYS.user, { name, email });
  },

  logout() {
    localStorage.removeItem(this.KEYS.user);
    window.location.href = 'index.html';
  },

  requireAuth() {
    if (!this.currentUser()) {
      window.location.href = 'index.html';
    }
  },

  /* ---------------- expenses ---------------- */
  getExpenses() {
    return this.get(this.KEYS.expenses, []).sort((a, b) => b.date.localeCompare(a.date));
  },

  addExpense(expense) {
    const list = this.get(this.KEYS.expenses, []);
    expense.id = Date.now();
    list.push(expense);
    this.set(this.KEYS.expenses, list);
  },

  deleteExpense(id) {
    const list = this.get(this.KEYS.expenses, []).filter(e => e.id !== id);
    this.set(this.KEYS.expenses, list);
  },

  spendingByCategory() {
    const totals = {};
    this.getExpenses().forEach(e => {
      totals[e.category] = (totals[e.category] || 0) + Number(e.amount);
    });
    return totals;
  },

  spendingByWeek(weeks = 4) {
    const labels = [];
    const totals = [];
    const now = new Date();
    for (let i = weeks - 1; i >= 0; i--) {
      const end = new Date(now);
      end.setDate(end.getDate() - i * 7);
      const start = new Date(end);
      start.setDate(start.getDate() - 6);
      const sum = this.getExpenses()
        .filter(e => {
          const d = new Date(e.date);
          return d >= start && d <= end;
        })
        .reduce((s, e) => s + Number(e.amount), 0);
      labels.push(`${start.getDate()}/${start.getMonth() + 1}`);
      totals.push(Math.round(sum * 100) / 100);
    }
    return { labels, totals };
  },

  /* ---------------- budgets ---------------- */
  getBudgets() { return this.get(this.KEYS.budgets, {}); },

  setBudget(category, amount) {
    const budgets = this.getBudgets();
    budgets[category] = Number(amount);
    this.set(this.KEYS.budgets, budgets);
  },

  budgetProgress() {
    const budgets = this.getBudgets();
    const spent = this.spendingByCategory();
    return Object.entries(budgets).map(([category, limit]) => {
      const used = spent[category] || 0;
      const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
      let status = 'progress-ok';
      if (pct >= 100) status = 'progress-over';
      else if (pct >= 80) status = 'progress-warn';
      return { category, limit, used, pct, status };
    });
  },

  /* ---------------- savings goal ---------------- */
  getGoal() { return this.get(this.KEYS.goal, { name: '', target: 0, current: 0 }); },

  setGoal(goal) { this.set(this.KEYS.goal, goal); },

  /* ---------------- bin schedule ---------------- */
  getBinInfo() { return this.get(this.KEYS.bins, null); },

  setBinInfo(eircode, provider) {
    this.set(this.KEYS.bins, { eircode, provider });
  },

  /* Mock seed-data schedules per provider: weekday (0=Sun) and frequency
     in weeks for each bin type. Mirrors the "seed data from providers"
     approach described in the SRS - swap for real seed data + DB lookup
     once the backend exists. */
  PROVIDER_SCHEDULES: {
    Panda:      { general: { weekday: 1, every: 1 }, recycling: { weekday: 1, every: 2 }, organic: { weekday: 4, every: 1 } },
    Greyhound:  { general: { weekday: 2, every: 2 }, recycling: { weekday: 2, every: 1 }, organic: { weekday: 5, every: 1 } },
    Thorntons:  { general: { weekday: 3, every: 1 }, recycling: { weekday: 3, every: 2 }, organic: { weekday: 1, every: 1 } }
  },

  BIN_LABELS: {
    general: { label: 'General waste', icon: 'ti-trash', cls: 'general' },
    recycling: { label: 'Recycling', icon: 'ti-recycle', cls: 'recycling' },
    organic: { label: 'Organic / food', icon: 'ti-leaf', cls: 'organic' }
  },

  /* Returns the next `count` collections (mixed types, sorted by date) */
  nextCollections(provider, count = 4) {
    const schedule = this.PROVIDER_SCHEDULES[provider];
    if (!schedule) return [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const results = [];

    Object.entries(schedule).forEach(([type, rule]) => {
      let date = new Date(today);
      const diff = (rule.weekday - date.getDay() + 7) % 7;
      date.setDate(date.getDate() + (diff === 0 ? 7 : diff));
      // generate enough future occurrences to cover `count` overall
      for (let i = 0; i < count; i++) {
        const d = new Date(date);
        d.setDate(d.getDate() + i * 7 * rule.every);
        results.push({ type, date: d });
      }
    });

    results.sort((a, b) => a.date - b.date);
    return results.slice(0, count);
  },

  formatDate(date) {
    return date.toLocaleDateString('en-IE', { weekday: 'short', day: 'numeric', month: 'short' });
  },

  /* ---------------- navbar ---------------- */
  renderNavbar(active) {
    const user = this.currentUser();
    const initials = user ? user.name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase() : '?';
    const links = [
      { href: 'dashboard.html', label: 'Dashboard', key: 'dashboard' },
      { href: 'expenses.html', label: 'Expenses', key: 'expenses' },
      { href: 'bins.html', label: 'Bins', key: 'bins' },
      { href: 'account.html', label: 'Account', key: 'account' }
    ];
    const linkHtml = links.map(l =>
      `<a class="nav-link ${l.key === active ? 'active' : ''}" href="${l.href}">${l.label}</a>`
    ).join('');

    const el = document.getElementById('navbar');
    if (!el) return;
    el.innerHTML = `
      <nav class="hub-navbar navbar navbar-expand-md py-2">
        <div class="container-fluid px-3 px-md-4">
          <a class="brand" href="dashboard.html">
            <span class="brand-mark">SH</span>
            Student hub
          </a>
          <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#hubNav">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="hubNav">
            <div class="navbar-nav ms-md-auto d-flex flex-md-row gap-1 mt-2 mt-md-0 align-items-md-center">
              ${linkHtml}
              <div class="d-flex align-items-center gap-2 ms-md-3 mt-2 mt-md-0">
                <span class="hub-user-pill">${initials}</span>
                <button class="btn btn-sm btn-hub-outline" onclick="Hub.logout()">
                  <i class="ti ti-logout-2" style="font-size:14px; vertical-align:-2px;"></i> Log out
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>`;
  }
};

Hub.seed();
