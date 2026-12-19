
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, "transactions.json");

function readTransactions() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, "[]");
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function saveTransactions(transactions) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(transactions, null, 2));
}

app.get("/", (req, res) => {
  res.send("ExpenseFlow backend is running!");
});

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "ExpenseFlow API is running" });
});

app.get("/api/transactions", (req, res) => {
  res.json(readTransactions());
});

app.post("/api/transactions", (req, res) => {
  const { title, amount, type } = req.body;

  if (
    typeof title !== "string" ||
    !title.trim() ||
    !Number.isFinite(Number(amount)) ||
    Number(amount) <= 0 ||
    !["income", "expense"].includes(type)
  ) {
    return res.status(400).json({
      message: "Enter a title, a positive amount, and a valid type.",
    });
  }

  const transactions = readTransactions();

  const transaction = {
    id: Date.now().toString(),
    title: title.trim(),
    amount: Number(amount),
    type,
    date: new Date().toISOString(),
  };

  transactions.unshift(transaction);
  saveTransactions(transactions);

  res.status(201).json(transaction);
});

app.put("/api/transactions/:id", (req, res) => {
  const { title, amount, type } = req.body;

  if (
    typeof title !== "string" ||
    !title.trim() ||
    !Number.isFinite(Number(amount)) ||
    Number(amount) <= 0 ||
    !["income", "expense"].includes(type)
  ) {
    return res.status(400).json({
      message: "Enter a title, a positive amount, and a valid type.",
    });
  }

  const transactions = readTransactions();

  const index = transactions.findIndex(
    (item) => item.id === req.params.id
  );

  if (index === -1) {
    return res.status(404).json({
      message: "Transaction not found",
    });
  }

  transactions[index] = {
    ...transactions[index],
    title: title.trim(),
    amount: Number(amount),
    type,
  };

  saveTransactions(transactions);

  res.json(transactions[index]);
});

app.delete("/api/transactions/:id", (req, res) => {
  const transactions = readTransactions();

  const updatedTransactions = transactions.filter(
    (item) => item.id !== req.params.id
  );

  if (updatedTransactions.length === transactions.length) {
    return res.status(404).json({
      message: "Transaction not found",
    });
  }
    saveTransactions(updatedTransactions);

  res.json({
    message: "Transaction deleted successfully",
  });
});

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`ExpenseFlow server running on port ${PORT}`);
});
