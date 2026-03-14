const express = require("express");
const path = require("path");

/* -------- TASK 6 IMPORTS -------- */

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("./models/User");

/* -------- TASK 7 IMPORTS -------- */

const axios = require("axios");
const rateLimit = require("express-rate-limit");

/* -------- TASK 8 IMPORTS -------- */

const morgan = require("morgan");
const NodeCache = require("node-cache");

const app = express();
const PORT = 5000;

const SECRET = "cognifyz_secret_key";

/* -------- TASK 8 CACHE -------- */

const cache = new NodeCache({ stdTTL: 300 }); // 5 minutes cache

/* -------- TASK 8 LOGGER MIDDLEWARE -------- */

app.use(morgan("dev"));

/* -------- RATE LIMITING (TASK 7) -------- */

const apiLimiter = rateLimit({
windowMs: 15 * 60 * 1000,
max: 100,
message: "Too many API requests, try again later"
});

app.use("/api/", apiLimiter);


/* -------- MONGODB CONNECTION -------- */

mongoose.connect("mongodb://127.0.0.1:27017/cognifyzDB")
.then(()=>console.log("MongoDB Connected"))
.catch(err=>console.log(err));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

let users = [];


/* ======================================================
   TASK 8 BACKGROUND JOB (SIMULATION)
====================================================== */

setInterval(()=>{

console.log("Background job running... Cleaning temporary data");

},60000);


/* --------------------------
   PAGE ROUTES (Task 3 & 4)
-------------------------- */

app.get("/", (req, res) => {
  res.render("index", { error: null });
});

app.get("/result", (req, res) => {
  res.render("result", { users: users });
});


/* ======================================================
   TASK 6 AUTHENTICATION
====================================================== */

app.post("/register", async (req,res)=>{

const {name,email,age,password}=req.body;

try{

const hashedPassword = await bcrypt.hash(password,10);

const newUser = new User({
name,
email,
age,
password:hashedPassword
});

await newUser.save();

res.json({message:"User registered in MongoDB"});

}catch(err){
res.status(500).json({error:err.message});
}

});


app.post("/login", async (req,res)=>{

const {email,password}=req.body;

const user = await User.findOne({email});

if(!user){
return res.status(404).json({message:"User not found"});
}

const validPassword = await bcrypt.compare(password,user.password);

if(!validPassword){
return res.status(401).json({message:"Invalid password"});
}

const token = jwt.sign({id:user._id},SECRET,{expiresIn:"1h"});

res.json({token});

});


function authMiddleware(req,res,next){

const token = req.headers["authorization"];

if(!token){
return res.status(403).json({message:"Access denied"});
}

try{

const verified = jwt.verify(token,SECRET);
req.user = verified;

next();

}catch(err){
res.status(401).json({message:"Invalid token"});
}

}


/* --------------------------
   REST API (Task 5)
-------------------------- */

app.post("/api/users", authMiddleware, (req, res) => {

  const { name, email, age } = req.body;

  if (!name || !email || !age) {
    return res.status(400).json({ message: "All fields required" });
  }

  const newUser = {
    id: users.length + 1,
    name,
    email,
    age
  };

  users.push(newUser);

  res.json(newUser);
});


app.get("/api/users", authMiddleware, (req, res) => {
  res.json(users);
});


app.put("/api/users/:id", authMiddleware, (req, res) => {

  const id = parseInt(req.params.id);

  const user = users.find(u => u.id === id);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  user.name = req.body.name || user.name;
  user.email = req.body.email || user.email;
  user.age = req.body.age || user.age;

  res.json(user);
});


app.delete("/api/users/:id", authMiddleware, (req, res) => {

  const id = parseInt(req.params.id);

  users = users.filter(u => u.id !== id);

  res.json({ message: "User deleted" });
});


/* ======================================================
   TASK 7 EXTERNAL API + TASK 8 CACHING
====================================================== */

app.get("/api/weather/:city", async (req,res)=>{

try{

const city = req.params.city;

/* CHECK CACHE FIRST */

const cachedData = cache.get(city);

if(cachedData){

return res.json({
source:"cache",
...cachedData
});

}

/* CALL EXTERNAL API */

const response = await axios.get(
`https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=YOUR_API_KEY&units=metric`
);

const weatherData = {
city:response.data.name,
temperature:response.data.main.temp,
weather:response.data.weather[0].description
};

/* STORE IN CACHE */

cache.set(city,weatherData);

res.json({
source:"api",
...weatherData
});

}catch(error){

res.status(500).json({
message:"External API error",
error:error.message
});

}

});


/* --------------------------
   FORM SUBMIT (Task 3 & 4)
-------------------------- */

app.post("/submit", async (req, res) => {

  const { name, email, age, password } = req.body;

  if (!name || !email || !age || !password) {
    return res.render("index", { error: "All fields are required" });
  }

  if (age < 18) {
    return res.render("index", { error: "Age must be 18+" });
  }

  users.push({ name, email, age });

  const hashedPassword = await bcrypt.hash(password,10);

  const dbUser = new User({
  name,
  email,
  age,
  password:hashedPassword
  });

  await dbUser.save();

  res.redirect("/result");
});


app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});