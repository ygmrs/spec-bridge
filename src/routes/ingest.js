const path = require('path');
const express = require('express');
const multer = require('multer');

const transformOpenApi = require('../adapters/openapi');
const transformPostman = require('../adapters/postman');
const transformWsdl = require('../adapters/wsdl');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Number.parseInt(process.env.MAX_UPLOAD_SIZE, 10) || 32000000,
  },
});

const TRANSFORMERS = {
  openapi: transformOpenApi,
  swagger: transformOpenApi,
  postman: transformPostman,
  wsdl: transformWsdl,
};

const FILE_TYPES = new Set([
  'application/json',
  'application/xml',
  'text/xml',
  'text/yaml',
  'application/yaml',
  'application/x-yaml',
  'text/x-yaml',
  'application/octet-stream',
]);

const FILE_EXTENSIONS = new Set([
  '.json',
  '.xml',
  '.yaml',
  '.yml',
]);

async function getSourceAsString(sourceType, source) {
  switch (sourceType) {
    case 'string':
      return source;

    case 'url':
      return fetchSource(source);

    case 'object':
      return JSON.stringify(source);

    default: {
      const error = new Error('Invalid source type');
      error.status = 400;
      throw error;
    }
  }
}

router.post('/transform', upload.single('source'), async (req, res) => {
  try {
    let { type, source_type: sourceType, source } = req.body;

    type = normalizeValue(type);
    sourceType = normalizeValue(sourceType);

    if (sourceType === 'file') {
      if (!req.file) {
        res.status(400).json({ message: 'No file uploaded.' });
        return;
      }

      if (!isSupportedFile(req.file)) {
        res.status(400).json({ message: 'Invalid file type.' });
        return;
      }

      source = req.file.buffer.toString('utf8');
      sourceType = 'string';
    }

    const sourceString = await getSourceAsString(sourceType, source);

    if (!TRANSFORMERS[type]) {
      res.status(400).json({ message: 'Invalid type' });
      return;
    }

    const result = await TRANSFORMERS[type](sourceString);

    res.json(result);
  } catch (error) {
    res.status(error.status || 500).json({
      message: error.message,
    });
  }
});

function normalizeValue(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

function isSupportedFile(file) {
  const mimeType = file.mimetype;
  const extension = path.extname(file.originalname || '').toLowerCase();

  return FILE_TYPES.has(mimeType) || FILE_EXTENSIONS.has(extension);
}

async function fetchSource(sourceUrl) {
  const response = await fetch(sourceUrl);

  if (!response.ok) {
    const error = new Error(`Unable to fetch source. HTTP status ${response.status}`);
    error.status = 400;
    throw error;
  }

  return response.text();
}

module.exports = router;