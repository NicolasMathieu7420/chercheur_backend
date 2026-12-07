const mongoose = require('mongoose');            

const proposalsSchema = mongoose.Schema({             
 label : String,
 explanation : String,
 isGoodAnswer : Boolean,
 userChoice : Boolean,
 question: { type: mongoose.Schema.Types.ObjectId, ref: 'questions' },
});                                              

const Proposals = mongoose.model('proposals', proposalsSchema);

module.exports = Proposals;
