#!/usr/bin/env node

/**
 * SpecBridge HTTP server bootstrap.
 *
 * This file is intentionally kept separate from the Express app so the app can
 * be imported independently for testing, composition, or future deployment use.
 */

const http = require('http');
const debug = require('debug')('spec-bridge:server');
const app = require('../src/app');

const port = normalizePort(process.env.PORT || '3000');

app.set('port', port);

const server = http.createServer(app);

server.listen(port);
server.on('error', onError);
server.on('listening', onListening);

/**
 * Normalize a port value into a number, named pipe, or false.
 *
 * @param {string} value
 * @returns {number|string|boolean}
 */
function normalizePort(value) {
  const normalizedPort = parseInt(value, 10);

  if (Number.isNaN(normalizedPort)) {
    return value;
  }

  if (normalizedPort >= 0) {
    return normalizedPort;
  }

  return false;
}

/**
 * Handle HTTP server startup errors.
 *
 * @param {NodeJS.ErrnoException} error
 */
function onError(error) {
  if (error.syscall !== 'listen') {
    throw error;
  }

  const bind = typeof port === 'string' ? `Pipe ${port}` : `Port ${port}`;

  switch (error.code) {
    case 'EACCES':
      console.error(`${bind} requires elevated privileges.`);
      process.exit(1);
      break;

    case 'EADDRINUSE':
      console.error(`${bind} is already in use.`);
      process.exit(1);
      break;

    default:
      throw error;
  }
}

/**
 * Confirm that the HTTP server is listening.
 */
function onListening() {
  const address = server.address();
  const bind = typeof address === 'string' ? `pipe ${address}` : `port ${address.port}`;

  debug(`Listening on ${bind}`);
}