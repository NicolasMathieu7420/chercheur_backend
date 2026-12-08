const mongoose = require("mongoose");

const userSchema = mongoose.Schema({
  username: String,
  email: String,
  password: String,
  token: String,
  googleID: String,
  appleID: String,
});

const Users = mongoose.model("Users", userSchema);

module.exports = Users;
