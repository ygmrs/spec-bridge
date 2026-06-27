const fs = require('fs/promises');
const tempWrite = require('temp-write');
const SwaggerParser = require('@apidevtools/swagger-parser');

const Engine = require('../core/engine');

const HTTP_METHODS = ['get', 'post', 'put', 'delete', 'patch'];

function inferType(value) {
  if (Array.isArray(value)) {
    return 'array';
  }

  if (value === null) {
    return undefined;
  }

  return typeof value;
}

function schemaToModel(schema = {}) {
  if (!schema || typeof schema !== 'object') {
    return {};
  }

  const model = {};

  if (schema.type) {
    model.type = schema.type;
  } else if (schema.properties) {
    model.type = 'object';
  } else if (schema.items) {
    model.type = 'array';
  } else if (Object.prototype.hasOwnProperty.call(schema, 'example')) {
    model.type = inferType(schema.example);
  }

  if (Object.prototype.hasOwnProperty.call(schema, 'example')) {
    model.example = schema.example;
  }

  if (schema.description) {
    model.description = schema.description;
  }

  if (schema.required) {
    model.required = schema.required;
  }

  if (schema.enum) {
    model.values = schema.enum;
  }

  if (model.type === 'object') {
    model.properties = Object.entries(schema.properties || {}).map(([name, propertySchema]) => ({
      name,
      ...schemaToModel(propertySchema),
    }));

    return model;
  }

  if (model.type === 'array') {
    model.item_type = schemaToModel(schema.items || {});

    return model;
  }

  return model;
}

function parameterToModel(parameter) {
  const model = {
    name: parameter.name,
    description: parameter.description,
    required: parameter.required,
    type: parameter.schema?.type,
  };

  if (parameter.schema && Object.prototype.hasOwnProperty.call(parameter.schema, 'default')) {
    model.value = parameter.schema.default;
  }

  if (parameter.schema?.enum) {
    model.values = parameter.schema.enum;
  }

  return model;
}

function parseContent(content = {}) {
  const contentType = Object.keys(content)[0];

  if (!contentType) {
    return undefined;
  }

  const mediaType = content[contentType];
  const body = {
    content_type: contentType,
  };

  if (mediaType.schema) {
    body.type = schemaToModel(mediaType.schema);
  }

  if (Object.prototype.hasOwnProperty.call(mediaType, 'example')) {
    body.example = mediaType.example;
  }

  return body;
}

function parseResponse(status, response = {}) {
  const result = {
    status,
    description: response.description,
    has_content: Boolean(response.content),
  };

  const content = parseContent(response.content);

  if (content) {
    result.content_type = content.content_type;

    if (content.type) {
      result.type = content.type;
    }

    if (Object.prototype.hasOwnProperty.call(content, 'example')) {
      result.example = content.example;
    }
  }

  return result;
}

function collectParameters(parameters = []) {
  const pathParams = [];
  const queryParams = [];

  for (const parameter of parameters) {
    if (parameter.in === 'path') {
      pathParams.push(parameterToModel(parameter));
    }

    if (parameter.in === 'query') {
      queryParams.push(parameterToModel(parameter));
    }
  }

  return {
    pathParams,
    queryParams,
  };
}

function parseRequestBody(requestBody) {
  if (!requestBody) {
    return undefined;
  }

  const body = {
    description: requestBody.description,
  };

  const content = parseContent(requestBody.content);

  if (content) {
    body.content_type = content.content_type;
    body.type = content.type;
    body.example = content.example;
  }

  return body;
}

async function transform(sourceString) {
  let tempFile;

  try {
    tempFile = await tempWrite(sourceString);

    const specification = await SwaggerParser.dereference(tempFile);

    const transformer = new Engine({
      type: 'openapi',
      name: specification.info?.title,
      description: specification.info?.description,
      url: specification.servers?.[0]?.url,
      auth: specification.components?.securitySchemes || specification.securityDefinitions,
    });

    if (specification.components?.schemas) {
      for (const [name, schema] of Object.entries(specification.components.schemas)) {
        transformer.addType({
          name,
          ...schemaToModel(schema),
        });
      }
    }

    for (const [path, pathItem] of Object.entries(specification.paths || {})) {
      const sharedParameters = collectParameters(pathItem.parameters);

      for (const method of HTTP_METHODS) {
        const operation = pathItem[method];

        if (!operation) {
          continue;
        }

        const operationParameters = collectParameters(operation.parameters);

        const responses = Object.entries(operation.responses || {}).map(([status, response]) =>
            parseResponse(status, response)
        );

        transformer.addFunction({
          name: operation.operationId,
          description: operation.description || operation.summary,
          path,
          method: method.toUpperCase(),
          path_params: [
            ...sharedParameters.pathParams,
            ...operationParameters.pathParams,
          ],
          query_params: [
            ...sharedParameters.queryParams,
            ...operationParameters.queryParams,
          ],
          body: parseRequestBody(operation.requestBody),
          responses,
          auth: operation.security,
        });
      }
    }

    return transformer;
  } finally {
    if (tempFile) {
      await fs.unlink(tempFile).catch(() => {});
    }
  }
}

module.exports = transform;