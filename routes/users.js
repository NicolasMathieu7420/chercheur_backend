var express = require("express");
var router = express.Router();
const User = require("../models/users");
const bcrypt = require("bcrypt");
const uid2 = require("uid2");

/* GET users listing. */
router.get("/", function (req, res, next) {
  res.send("respond with a resource");
});
router.post("/signup", async (req, res) => {
  const { username, email, password } = req.body;

  if (
    typeof username !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    username.trim() === "" ||
    email.trim() === "" ||
    password.trim() === ""
  ) {
    return res.json({
      result: false,
      error: "Missing or empty fields",
    });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.json({
      result: false,
      error: "Invalid email",
    });
  }

  if (
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^a-zA-Z0-9\s]/.test(password)
  ) {
    return res.json({
      result: false,
      error: "Invalid password",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.json({
        result: false,
        error: "User already exists",
      });
    }
    const hashedPassword = bcrypt.hashSync(password, 10);
    const token = uid2(32);
    const newUser = new User({
      username: username.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      token: token,
    });

    const savedUser = await newUser.save();

    return res.json({
      result: true,
      username: savedUser.username,
      email: savedUser.email,
      token: savedUser.token,
      userID: savedUser._id.toString(),
    });
  } catch (error) {
    return res.status(500).json({
      result: false,
      error: "Server error",
    });
  }
});
router.post("/signin", async (req, res) => {
  const { email, password } = req.body;
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    email.trim() === "" ||
    password.trim() === ""
  ) {
    return res.json({
      result: false,
      error: "Missing or empty fields",
    });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.json({
      result: false,
      error: "Invalid email",
    });
  }
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (!existingUser) {
      return res.json({
        result: false,
        error: "Invalid email or password",
      });
    }
    if (
      !existingUser.password ||
      Buffer.byteLength(password, "utf8") > 72 ||
      !bcrypt.compareSync(password, existingUser.password)
    ) {
      return res.json({
        result: false,
        error: "Invalid email or password",
      });
    }
    return res.json({
      result: true,
      username: existingUser.username,
      email: existingUser.email,
      token: existingUser.token,
      userID: existingUser._id.toString(),
    });
  } catch (error) {
    return res.status(500).json({
      result: false,
      error: "Server error",
    });
  }
});

module.exports = router;
