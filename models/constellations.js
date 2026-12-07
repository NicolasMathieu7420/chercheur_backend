const mongoose = require('mongoose');            

const constellationsSchema = mongoose.Schema({             
 name : String,
 starNumbers : Number,
 description : Boolean,
 funfact : String,
 images: Array,
});                                              

const Constellations = mongoose.model('constellations', constellationsSchema);

module.exports = Constellations;
