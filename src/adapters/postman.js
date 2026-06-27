const Engine = require('../core/engine');

function parsePostmanItem(item) {
  if (item.item) {
    return item.item.flatMap((subItem) => parsePostmanItem(subItem));
  }

  if (!item.request) {
    return [];
  }

  const request = item.request;
  const pathParams = [];
  const queryParams = [];
  const responses = [];

  const method = request.method?.toUpperCase();
  const path = normalizePath(request.url?.path || [], pathParams);
  const body = parseRequestBody(request, queryParams);

  if (request.url?.query) {
    for (const parameter of request.url.query) {
      queryParams.push({
        name: parameter.key,
        type: 'string',
        required: !parameter.disabled,
        description: parameter.description,
      });
    }
  }

  if (item.response) {
    for (const response of item.response) {
      responses.push(parseResponse(response));
    }
  }

  return [
    {
      name: item.name,
      description: item.description,
      path,
      method,
      path_params: pathParams,
      query_params: queryParams,
      body,
      responses,
      auth: request.auth,
    },
  ];
}

function normalizePath(pathParts, pathParams) {
  const normalizedParts = [];

  for (const part of pathParts) {
    const variableMatch = typeof part === 'string' ? part.match(/^{{(.+)}}$/) : null;

    if (variableMatch) {
      const name = variableMatch[1];

      pathParams.push({
        name,
        type: 'string',
        required: true,
      });

      normalizedParts.push(`{${name}}`);
      continue;
    }

    if (typeof part === 'string' && part.startsWith(':')) {
      const name = part.substring(1);

      pathParams.push({
        name,
        type: 'string',
        required: true,
      });

      normalizedParts.push(`{${name}}`);
      continue;
    }

    normalizedParts.push(part);
  }

  return `/${normalizedParts.join('/')}`;
}

function parseRequestBody(request, queryParams) {
  if (!request.body) {
    return undefined;
  }

  if (request.body.mode === 'formdata') {
    for (const parameter of request.body.formdata || []) {
      queryParams.push({
        name: parameter.key,
        type: 'string',
        required: !parameter.disabled,
        description: parameter.description,
      });
    }

    return request.body;
  }

  if (request.body.mode === 'urlencoded') {
    for (const parameter of request.body.urlencoded || []) {
      queryParams.push({
        name: parameter.key,
        type: 'string',
        required: !parameter.disabled,
        description: parameter.description,
      });
    }

    return request.body;
  }

  if (request.body.mode === 'raw') {
    const contentType = findHeaderValue(request.header, 'content-type');

    if (contentType) {
      return {
        content_type: contentType,
        description: 'Raw request body.',
        example: request.body.raw,
      };
    }
  }

  return request.body;
}

function parseResponse(response) {
  const hasContent = Boolean(response.body);
  const contentType = findHeaderValue(response.header, 'content-type');

  return {
    status: response.code,
    description: response.name,
    content_type: contentType,
    has_content: hasContent,
    body: response.body,
  };
}

function findHeaderValue(headers = [], key) {
  const header = headers.find((item) => item.key?.toLowerCase() === key.toLowerCase());

  return header?.value;
}

async function transform(sourceString, options) {
  const collection = options?.parsed ? sourceString : JSON.parse(sourceString);

  const transformer = new Engine({
    type: 'postman',
    name: collection.info?.name,
    description: collection.info?.description,
    auth: collection.auth ? [collection.auth] : undefined,
  });

  const items = parsePostmanItem(collection);

  for (const item of items) {
    transformer.addFunction(item);
  }

  return transformer;
}

module.exports = transform;