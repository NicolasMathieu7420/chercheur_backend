const mongoose = require("mongoose");

const appleNoncesSchema = mongoose.Schema({
  nonce: {
    type: String,
    required: true,
    unique: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    expires: 0,
  },
});

const AppleNonces = mongoose.model(
  "AppleNonces",
  appleNoncesSchema,
  "appleNonces",
);

module.exports = AppleNonces;
