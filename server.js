const express = require("express");
const bodyParser = require("body-parser");
const path = require("path");

const app = express();
const PORT = 5000;

// middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

// view engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// GET → render form page
app.get("/", (req, res) => {
  res.render("index");
});

// POST → handle form submission
app.post("/submit", (req, res) => {
  const { name, email } = req.body;

  // send data to result page
  res.render("result", { name, email });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});