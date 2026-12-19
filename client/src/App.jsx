
import { useState, useEffect } from "react";
import "./App.css";

const API_URL = "http://localhost:5000/api/transactions";

function App() {
  const [transactions, setTransactions] = useState([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("expense");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [page, setPage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  async function loadTransactions() {
    try {
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error("Could not load transactions.");
      setTransactions(await response.json());
    } catch {
      setError("Cannot connect to backend. Check your server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTransactions();
  }, []);

  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const expenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const money = (value) =>
    "₹" + Number(value).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });

  async function saveTransaction(event) {
    event.preventDefault();
    if (!title.trim() || !amount || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setError("Enter a name and a valid positive amount.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const editing = editingId !== null;
      const response = await fetch(
        editing ? `${API_URL}/${editingId}` : API_URL,
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: title.trim(), amount: Number(amount), type }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Save failed.");

      if (editing) {
        setTransactions((old) => old.map((t) => t.id === editingId ? data : t));
      } else {
        setTransactions((old) => [data, ...old]);
      }
      cancelEdit();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(t) {
    setEditingId(t.id);
    setTitle(t.title);
    setAmount(String(t.amount));
    setType(t.type);
    setPage("Dashboard");
    setError("");
  }

  function cancelEdit() {
    setEditingId(null);
    setTitle("");
    setAmount("");
    setType("expense");
  }

  async function deleteTransaction(id) {
    if (!window.confirm("Delete this transaction?")) return;
    setError("");
    try {
      const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete transaction.");
      setTransactions((old) => old.filter((t) => t.id !== id));
      if (editingId === id) cancelEdit();
    } catch (err) {
      setError(err.message);
    }
  }

  const filtered = transactions.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (filter === "all" || t.type === filter);
  });

  function transactionList(list) {
    if (loading) return <p>Loading transactions...</p>;
    if (!list.length) return <p className="empty-state">No transactions found.</p>;

    return (
      <div className="transaction-list">
        {list.map((t) => (
          <div className="transaction-item" key={t.id}>
            <div className="transaction-icon">{t.type === "income" ? "↙" : "↗"}</div>
            <div className="transaction-info">
              <strong>{t.title}</strong>
              <span>{t.type} · {t.date ? new Date(t.date).toLocaleDateString() : ""}</span>
            </div>
            <strong className={t.type === "income" ? "income-text" : "expense-text"}>
              {t.type === "income" ? "+" : "-"}{money(t.amount)}
            </strong>
            <button className="edit-button" onClick={() => startEdit(t)}>Edit</button>
            <button className="delete-button" onClick={() => deleteTransaction(t.id)}>Delete</button>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>◈ ExpenseFlow</h2>
        <p className="menu-label">MENU</p>
        {["Dashboard", "Transactions", "Reports", "Settings"].map((item) => (
          <button
            key={item}
            className={`nav-button ${page === item ? "active-menu" : ""}`}
            onClick={() => { setPage(item); setError(""); }}
          >
            {item === "Dashboard" ? "▦" : item === "Transactions" ? "↔" : item === "Reports" ? "▥" : "⚙"} {item}
          </button>
        ))}
        <div className="sidebar-bottom">Your money, organized.</div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">PERSONAL FINANCE</p>
            <h1>{page}</h1>
            <p className="subtitle">
              {page === "Dashboard" ? "Welcome back! Here's your financial overview." :
               page === "Transactions" ? "Search, filter and manage your transactions." :
               page === "Reports" ? "Understand where your money goes." :
               "Manage your finance preferences."}
            </p>
          </div>
          <span className="profile">V</span>
        </header>

        {error && <p role="alert" className="error-message">{error}</p>}

        {page !== "Settings" && (
          <section className="summary-grid">
            <div className="summary-card balance-card">
              <p>Total Balance</p><h2>{money(income - expenses)}</h2>
              <span>Income minus expenses</span>
            </div>
            <div className="summary-card">
              <p>Total Income</p><h2 className="income-text">+{money(income)}</h2>
              <span>Money received</span>
            </div>
            <div className="summary-card">
              <p>Total Expenses</p><h2 className="expense-text">-{money(expenses)}</h2>
              <span>Money spent</span>
            </div>
          </section>
        )}

        {page === "Dashboard" && (
          <section className="content-grid">
            <div className="panel">
              <h2>{editingId ? "Edit Transaction" : "Add Transaction"}</h2>
              <p className="subtitle">{editingId ? "Update transaction details." : "Record income or expenses."}</p>
              <form onSubmit={saveTransaction}>
                <label htmlFor="transaction-title">Transaction name</label>
                <input id="transaction-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Groceries" required />
                <label htmlFor="transaction-amount">Amount (₹)</label>
                <input id="transaction-amount" type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" required />
                <label htmlFor="transaction-type">Transaction type</label>
                <select id="transaction-type" value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="expense">Expense</option><option value="income">Income</option>
                </select>
                <button type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Save Changes" : "+ Add Transaction"}</button>
                {editingId && <button type="button" className="delete-button" onClick={cancelEdit}>Cancel Edit</button>}
              </form>
            </div>
            <div className="panel">
              <div className="panel-heading"><h2>Recent Transactions</h2><span>{transactions.length} total</span></div>
              {transactionList(transactions.slice(0, 5))}
              <button onClick={() => setPage("Transactions")}>View All Transactions →</button>
            </div>
          </section>
        )}

        {page === "Transactions" && (
          <section className="panel">
            <h2>All Transactions</h2>
            <div className="filter-row">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search transaction..." />
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">All types</option>
                <option value="income">Income</option>
                <option value="expense">Expenses</option>
              </select>
            </div>
            {transactionList(filtered)}
          </section>
        )}

        {page === "Reports" && (
          <section className="panel">
            <h2>Financial Reports</h2>
            <p className="subtitle">Income versus expenses</p>
            <div className="report-bars">
              <div className="report-row">
                <span>Income</span>
                <div className="bar-track"><div className="bar income-bar" style={{ width: `${income + expenses ? income / (income + expenses) * 100 : 0}%` }} /></div>
                <strong>{money(income)}</strong>
              </div>
              <div className="report-row">
                <span>Expenses</span>
                <div className="bar-track"><div className="bar expense-bar" style={{ width: `${income + expenses ? expenses / (income + expenses) * 100 : 0}%` }} /></div>
                <strong>{money(expenses)}</strong>
              </div>
            </div>
            <h3>Report Summary</h3>
            <p>Total transactions: <strong>{transactions.length}</strong></p>
            <p>Average transaction: <strong>{money(transactions.length ? transactions.reduce((sum, t) => sum + Number(t.amount), 0) / transactions.length : 0)}</strong></p>
            <p>Largest expense: <strong>{money(Math.max(0, ...transactions.filter((t) => t.type === "expense").map((t) => Number(t.amount))))}</strong></p>
            <p>Income covers expenses: <strong>{income >= expenses ? "Yes" : "Not yet"}</strong></p>
          </section>
        )}

        {page === "Settings" && (
          <section className="panel">
            <h2>Settings</h2>
            <p>Application: <strong>ExpenseFlow</strong></p>
            <p>Currency: <strong>Indian Rupee (₹)</strong></p>
            <p>Storage: <strong>Local JSON backend</strong></p>
            <p>Total saved transactions: <strong>{transactions.length}</strong></p>
            <button onClick={loadTransactions}>Refresh Transactions</button>
          </section>
        )}

        <footer>ExpenseFlow · Manage your money with confidence.</footer>
      </main>
    </div>
  );
}

export default App;
