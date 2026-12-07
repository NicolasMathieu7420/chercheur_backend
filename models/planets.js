const mongoose = require('mongoose');            

const planetsSchema = mongoose.Schema({             
 name : String,
 type : String,
 satelliteNumbers : Number,
 ring : Boolean,
 atmospher : Boolean,
 funfact : String,
 distanceEarth : Number,
 images: Array,
});                                              

const Planets = mongoose.model('planets', planetsSchema);

module.exports = Planets;
