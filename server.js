const express = require("express");
const path = require("path");

const app = express();
const PORT = 5000;

app.use(express.urlencoded({ extended: true }));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

let users = [];

// 🔹 Form page
app.get("/", (req, res) => {
  res.render("index", { error: null });
});

// 🔹 Result page (IMPORTANT FIX)
app.get("/result", (req, res) => {
  res.render("result", { users: users });
});

// 🔹 Handle form
app.post("/submit", (req, res) => {
  const { name, email, age } = req.body;

  if (!name || !email || !age) {
    return res.render("index", { error: "All fields are required" });
  }

  if (age < 18) {
    return res.render("index", { error: "Age must be 18+" });
  }

  users.push({ name, email, age });

  res.redirect("/result");   // ✅ redirect instead of render
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});