require('dotenv').config();
const connectDB = require('./models/connection');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');
var planetsRouter = require('./routes/planets');
var quizRouter = require('./routes/quiz');
var phasesRouter = require('./routes/phases');
var keysRouter = require('./routes/keys');
var missionsRouter = require('./routes/missions');
var resultsRouter = require('./routes/results');

var app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
/* Middle ware surveillance de l'état de la connexion à la BDD */
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error('Database connection error:', error.message);
    res.status(503).json({ result: false, error: 'Database unavailable' });
  }
});

app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/planets', planetsRouter);
app.use('/quiz', quizRouter);
app.use('/phases', phasesRouter);
app.use('/keys', keysRouter);
app.use('/missions', missionsRouter);
app.use('/results', resultsRouter);

module.exports = app;
