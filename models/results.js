const mongoose = require('mongoose');            

const resultsSchema = mongoose.Schema({             
 date : Date,
 score : Number,
 total : Number,
 user: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
 finished: { type: Boolean, default: false },
});                                              

const Results = mongoose.model('results', resultsSchema);

module.exports = Results;
