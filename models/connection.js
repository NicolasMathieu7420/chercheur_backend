const mongoose = require('mongoose');

const connectionString = process.env.CONNECTION_STRING;
//console.log("URI définie ?", process.env.CONNECTION_STRING);
mongoose.connect(connectionString, { connectTimeoutMS: 30000 })
  .then(() => console.log('Database connected'))
  .catch(error => console.error(error));

