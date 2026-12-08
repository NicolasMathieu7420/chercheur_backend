const mongoose = require('mongoose');            

const planetsSchema = mongoose.Schema({             
 name : String,
 nasaId: String,
 type : String,
 satelliteNumbers : Number,
 ring : Number,
 atmospher : String,
 distanceSun : Number,
 unit: String,
 title: String,
 description: String,
});                                              

const Planets = mongoose.model('planets', planetsSchema);

module.exports = Planets;
