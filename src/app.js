const express = require('express');
const logger = require('morgan');

const healthRouter = require('./routes/health');
const ingestRouter = require('./routes/ingest');

const app = express();

app.use(logger('dev'));
app.use(express.json({ limit: '16mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/', healthRouter);
app.use('/api', ingestRouter);

module.exports = app;