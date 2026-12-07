const mongoose = require('mongoose');            

const resultsSchema = mongoose.Schema({             
 category : String,
 subject : String,
 intitulate : String,
 result: { type: mongoose.Schema.Types.ObjectId, ref: 'results' },
});                                              

const Results = mongoose.model('results', resultsSchema);

module.exports = Results;
