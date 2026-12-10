const mongoose = require('mongoose');

const questionsSchema = mongoose.Schema({
 category : String,
 subject : String,
 intitulate : String,
 result: { type: mongoose.Schema.Types.ObjectId, ref: 'results' },
});

const Questions = mongoose.model('questions', questionsSchema);

module.exports = Questions;
