var express = require("express");
var router = express.Router();
const User = require("../models/users");
const AppleNonces = require("../models/appleNonces");
const bcrypt = require("bcrypt");
const uid2 = require("uid2");
const jwt = require("jsonwebtoken");
const fetch = require("node-fetch");
const crypto = require("crypto");
async function getAppleKeys() {
  const response = await fetch("https://appleid.apple.com/auth/keys", {
    timeout: 5000,
  });

  if (!response.ok) {
    throw new Error("Unable to retrieve Apple keys");
  }

  const data = await response.json();

  if (!Array.isArray(data.keys)) {
    throw new Error("Invalid Apple keys");
  }

  return data.keys;
}
async function verifyAppleToken(identityToken) {
  if (!process.env.APPLE_CLIENT_ID) {
    throw new Error("Missing Apple client ID");
  }

  const decoded = jwt.decode(identityToken, {
    complete: true,
  });

  if (!decoded || !decoded.header.kid || decoded.header.alg !== "RS256") {
    throw new Error("Invalid Apple token");
  }

  const keys = await getAppleKeys();

  const appleKey = keys.find((key) => key.kid === decoded.header.kid);

  if (!appleKey) {
    throw new Error("Apple key not found");
  }

  const publicKey = crypto.createPublicKey({
    key: appleKey,
    format: "jwk",
  });

  const payload = jwt.verify(identityToken, publicKey, {
    algorithms: ["RS256"],
    issuer: "https://appleid.apple.com",
    audience: process.env.APPLE_CLIENT_ID,
  });

  if (
    typeof payload.sub !== "string" ||
    !payload.sub ||
    typeof payload.exp !== "number"
  ) {
    throw new Error("Invalid Apple identity");
  }

  return payload;
}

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
router.post("/apple/nonce", async (req, res) => {
  try {
    const nonce = crypto.randomBytes(32).toString("hex");

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await AppleNonces.create({
      nonce: nonce,
      expiresAt: expiresAt,
    });

    return res.json({
      result: true,
      nonce: nonce,
    });
  } catch (error) {
    return res.status(500).json({
      result: false,
      error: "Unable to generate Apple nonce",
    });
  }
});
router.post("/apple", async (req, res) => {
  const { identityToken, nonce } = req.body || {};

  if (
    typeof identityToken !== "string" ||
    identityToken.trim() === "" ||
    typeof nonce !== "string" ||
    !/^[a-f0-9]{64}$/.test(nonce)
  ) {
    return res.status(400).json({
      result: false,
      error: "Missing or invalid Apple token or nonce",
    });
  }

  let payload;

  try {
    payload = await verifyAppleToken(identityToken);
  } catch (error) {
    console.log("Type d'erreur Apple :", error.name);

    if (error.message.startsWith("jwt audience invalid")) {
      console.log("Identifiant application Apple incorrect");
    } else if (error.message === "invalid signature") {
      console.log("Signature Apple invalide");
    } else if (error.message === "jwt expired") {
      console.log("Jeton Apple expiré");
    } else {
      console.log("Autre erreur de vérification Apple");
    }

    return res.status(401).json({
      result: false,
      error: "Apple token verification failed",
    });
  }

  const expectedNonce = crypto.createHash("sha256").update(nonce).digest("hex");

  if (payload.nonce !== expectedNonce) {
    return res.status(401).json({
      result: false,
      error: "Invalid Apple nonce",
    });
  }

  try {
    const usedNonce = await AppleNonces.findOneAndDelete({
      nonce: nonce,
      expiresAt: { $gt: new Date() },
    });

    if (!usedNonce) {
      return res.status(401).json({
        result: false,
        error: "Expired or already used Apple nonce",
      });
    }
    const existingUser = await User.findOne({
      appleID: payload.sub,
    });

    if (existingUser) {
      return res.json({
        result: true,
        username: existingUser.username,
        email: existingUser.email,
        token: existingUser.token,
        userID: existingUser._id.toString(),
      });
    }
    if (
      typeof payload.email !== "string" ||
      !payload.email.trim() ||
      (payload.email_verified !== true && payload.email_verified !== "true")
    ) {
      return res.status(400).json({
        result: false,
        error: "Missing or unverified Apple email",
      });
    }

    const normalizedEmail = payload.email.trim().toLowerCase();

    const existingEmail = await User.findOne({
      email: normalizedEmail,
    });

    if (existingEmail) {
      return res.status(409).json({
        result: false,
        error: "User already exists",
      });
    }

    const username = "Explorateur_" + crypto.randomBytes(3).toString("hex");

    const token = uid2(32);

    const newUser = new User({
      username: username,
      email: normalizedEmail,
      token: token,
      appleID: payload.sub,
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

module.exports = router;
