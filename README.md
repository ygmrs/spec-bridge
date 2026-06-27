# SpecBridge

It is a lightweight service that normalizes service definitions into a unified, function-ready service model.

It is designed for integration platforms, workflow automation systems, developer tools, internal service catalogs, and AI-agent-ready execution layers that need a consistent representation of external service capabilities.

## What SpecBridge Does

It accepts service definitions from multiple formats and normalizes them into a common JSON structure.

Supported inputs include common API, service, and integration definition formats, such as REST API specifications, API collections, and SOAP-based service descriptions.

The normalized output provides a consistent service model that may include:

* Service-level metadata
* Service type and description
* Available operations or functions
* Endpoint paths and methods
* Input parameters
* Request payload definitions
* Response definitions
* Data type definitions
* Reusable variables or configuration values

## Why This Exists

Modern engineering platforms often need to understand service definitions from different ecosystems.

SpecBridge provides a practical normalization layer that turns heterogeneous service specifications into a consistent function catalog. This makes it useful for:

* Service discovery
* Integration tooling
* Internal developer platforms
* Workflow automation engines
* No-code and low-code platforms
* Service catalog generation
* AI-agent tool discovery and execution planning

## Project Structure

```text
spec-bridge
├── bin
│   └── server.js
├── examples
│   └── collection.json
├── src
│   ├── adapters
│   │   ├── openapi.js
│   │   ├── postman.js
│   │   └── wsdl.js
│   ├── core
│   │   └── engine.js
│   ├── routes
│   │   ├── health.js
│   │   └── ingest.js
│   └── app.js
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
└── LICENSE
```

## Requirements

* Node.js 18 or later
* npm

Node.js 18 or later is required because SpecBridge uses the built-in Node.js `fetch` API for loading service definitions from URLs.

## Installation

Install dependencies:

```bash
npm install
```

## Running the Service

Start the service with npm:

```bash
npm start
```

Or run the server directly:

```bash
node ./bin/server.js
```

By default, the service runs on port `3000`.

## Environment Variables

| Variable          | Description                                         | Default Value      |
| ----------------- | --------------------------------------------------- | ------------------ |
| `PORT`            | HTTP server listens on this port                    | `3000`             |
| `MAX_UPLOAD_SIZE` | Maximum allowed file size for file uploads in bytes | `32000000` (32 MB) |

SpecBridge does not require Axios or another HTTP client dependency. URL-based source loading uses the native Node.js `fetch` API.

## API Usage

### Transform Endpoint

```http
POST /api/transform
```

SpecBridge accepts requests as:

* `application/json`
* `application/x-www-form-urlencoded`
* `multipart/form-data`

Use `multipart/form-data` for file uploads.

## Request Body

The request body must include the following fields:

| Field         | Required | Description                         |
| ------------- | -------- | ----------------------------------- |
| `type`        | Yes      | Type of service definition to parse |
| `source_type` | Yes      | Format of the provided source       |
| `source`      | Yes      | The service definition source       |

## Definition Type

The `type` field identifies the service definition format.

| Value                  | Description                                                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `openapi` or `swagger` | Swagger, OpenAPI, and OpenAPI definitions. The version is detected from the document content, so `openapi` and `swagger` can be used interchangeably. |
| `postman`              | Postman Collection definitions. Supports Postman Collection schema versions `2.0` and `2.1`.                                                          |
| `wsdl`                 | SOAP WSDL definitions. Many SOAP services return their WSDL when `?wsdl` is appended to the service URL.                                              |

## Source Type

The `source_type` field defines how the service definition is provided.

Supported values:

* `url`
* `string`
* `object`
* `file`

| `source_type` | Description                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `url`         | The `source` field should contain a URL pointing to the service definition.                                              |
| `string`      | The `source` field should contain the raw service definition as a string.                                                |
| `object`      | The `source` field should contain a JSON object. This is valid for JSON-based OpenAPI, Swagger, and Postman definitions. |
| `file`        | The service definition should be uploaded as a file using `multipart/form-data` with the field name `source`.            |

## Example Requests

### JSON Request with URL Source

```json
{
  "type": "openapi",
  "source_type": "url",
  "source": "https://example.com/openapi.json"
}
```

### JSON Request with Object Source

```json
{
  "type": "postman",
  "source_type": "object",
  "source": {
    "info": {
      "name": "Customer Operations Collection",
      "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
    },
    "item": []
  }
}
```

### JSON Request with Raw String Source

```json
{
  "type": "openapi",
  "source_type": "string",
  "source": "{\"openapi\":\"3.x\",\"info\":{\"title\":\"Example API\",\"version\":\"1.0.0\"},\"paths\":{}}"
}
```

### File Upload Request

```bash
curl -X POST http://localhost:3000/api/transform \
  -F "type=openapi" \
  -F "source_type=file" \
  -F "source=@./customer-service.openapi.json"
```

## Response Format

### `200` application/json

On a successful transformation, SpecBridge returns a normalized service definition object.

Example response:

```json
{
  "name": "Customer Operations Service",
  "type": "openapi",
  "description": "Service definition for customer profiles, support tickets, and account activity.",
  "functions": [
    {
      "name": "GetCustomerById",
      "description": "Returns a customer profile by customer ID.",
      "path": "/customers/{customerId}",
      "method": "GET",
      "path_params": [
        {
          "name": "customerId",
          "description": "Unique identifier of the customer.",
          "required": true,
          "type": "string"
        }
      ],
      "query_params": [
        {
          "name": "includeActivity",
          "description": "Whether to include recent customer activity in the response.",
          "required": false,
          "type": "boolean"
        }
      ],
      "responses": [
        {
          "status": "200",
          "description": "Customer profile returned successfully.",
          "has_content": true,
          "content_type": "application/json",
          "type": {
            "type": "object",
            "properties": [
              {
                "name": "id",
                "type": "string"
              },
              {
                "name": "email",
                "type": "string"
              },
              {
                "name": "status",
                "type": "string"
              }
            ]
          }
        }
      ]
    },
    {
      "name": "CreateSupportTicket",
      "description": "Creates a support ticket for a customer.",
      "path": "/tickets",
      "method": "POST",
      "path_params": [],
      "query_params": [],
      "body": {
        "content_type": "application/json",
        "description": "Support ticket creation payload.",
        "type": {
          "type": "object",
          "required": [
            "customerId",
            "subject"
          ],
          "properties": [
            {
              "name": "customerId",
              "type": "string"
            },
            {
              "name": "priority",
              "type": "string",
              "values": [
                "LOW",
                "MEDIUM",
                "HIGH",
                "URGENT"
              ]
            },
            {
              "name": "subject",
              "type": "string"
            }
          ]
        },
        "example": {
          "customerId": "cus_12345",
          "priority": "HIGH",
          "subject": "Unable to access account dashboard"
        }
      },
      "responses": [
        {
          "status": "201",
          "description": "Support ticket created successfully.",
          "has_content": true,
          "content_type": "application/json",
          "type": {
            "type": "object",
            "properties": [
              {
                "name": "id",
                "type": "string"
              },
              {
                "name": "status",
                "type": "string"
              }
            ]
          }
        }
      ]
    }
  ],
  "types": [],
  "variables": []
}
```

## Function Model

Each normalized function describes an operation, endpoint, or service action.

```json
{
  "name": "GetCustomerById",
  "description": "Returns a customer profile by customer ID.",
  "path": "/customers/{customerId}",
  "method": "GET",
  "path_params": [],
  "query_params": [],
  "body": {},
  "responses": [],
  "auth": {}
}
```

Function paths with URL parameters use `{parameter_name}` syntax. The corresponding parameter definition appears in the `path_params` array.

Example:

```json
{
  "name": "GetCustomerById",
  "path": "/customers/{customerId}",
  "method": "GET",
  "path_params": [
    {
      "name": "customerId",
      "description": "Unique identifier of the customer.",
      "required": true,
      "type": "string"
    }
  ],
  "query_params": [
    {
      "name": "includeActivity",
      "description": "Whether to include recent customer activity.",
      "required": false,
      "type": "boolean"
    }
  ],
  "responses": []
}
```

In this example, `customerId` is the path parameter.

## Parameter Model

A parameter model is a simplified definition used for path and query parameters.

```json
{
  "name": "<parameter name>",
  "description": "<parameter description>",
  "value": "<default value>",
  "required": true,
  "type": "<parameter type>"
}
```

Common parameter types include:

* `string`
* `number`
* `integer`
* `boolean`

Path parameters are usually required because they are part of the request path.

## Type Model

Type models describe schemas for request bodies, response bodies, and reusable data structures.

```json
{
  "type": "<field type>",
  "name": "<field name>",
  "description": "<field description>",
  "item_type": {
    "type": "<array item type>"
  },
  "properties": [
    {
      "name": "<property name>",
      "type": "<property type>"
    }
  ],
  "required": [
    "<required field name>"
  ],
  "values": [
    "<allowed enum value>"
  ],
  "example": "<example value>"
}
```

## Supported Type Values

* `object`
* `array`
* `string`
* `boolean`
* `integer`
* `number`

## Example Types

### Enum Type

```json
{
  "name": "priority",
  "description": "Priority level assigned to a support ticket.",
  "type": "string",
  "values": [
    "LOW",
    "MEDIUM",
    "HIGH",
    "URGENT"
  ]
}
```

### Object Type

```json
{
  "type": "object",
  "name": "CustomerProfile",
  "required": [
    "id",
    "email",
    "status"
  ],
  "properties": [
    {
      "name": "id",
      "type": "string",
      "description": "Unique customer identifier."
    },
    {
      "name": "email",
      "type": "string",
      "description": "Primary email address associated with the customer."
    },
    {
      "name": "fullName",
      "type": "string",
      "description": "Customer full name."
    },
    {
      "name": "status",
      "type": "string",
      "description": "Current customer account status.",
      "values": [
        "ACTIVE",
        "PAUSED",
        "SUSPENDED",
        "CLOSED"
      ]
    },
    {
      "name": "createdAt",
      "type": "string",
      "description": "Timestamp when the customer profile was created."
    },
    {
      "name": "updatedAt",
      "type": "string",
      "description": "Timestamp when the customer profile was last updated."
    }
  ]
}
```

### Array Type

```json
{
  "type": "array",
  "name": "SupportTicketList",
  "item_type": {
    "type": "object",
    "required": [
      "id",
      "customerId",
      "status",
      "priority"
    ],
    "properties": [
      {
        "name": "id",
        "type": "string",
        "description": "Unique support ticket identifier."
      },
      {
        "name": "customerId",
        "type": "string",
        "description": "Customer associated with the support ticket."
      },
      {
        "name": "subject",
        "type": "string",
        "description": "Short summary of the support request."
      },
      {
        "name": "status",
        "type": "string",
        "description": "Current support ticket status.",
        "values": [
          "OPEN",
          "IN_PROGRESS",
          "WAITING_ON_CUSTOMER",
          "RESOLVED",
          "CLOSED"
        ]
      },
      {
        "name": "priority",
        "type": "string",
        "description": "Support ticket priority.",
        "values": [
          "LOW",
          "MEDIUM",
          "HIGH",
          "URGENT"
        ]
      },
      {
        "name": "assignedTeam",
        "type": "string",
        "description": "Team currently responsible for the ticket."
      },
      {
        "name": "tags",
        "type": "array",
        "item_type": {
          "type": "string"
        }
      },
      {
        "name": "createdAt",
        "type": "string",
        "description": "Timestamp when the ticket was created."
      },
      {
        "name": "updatedAt",
        "type": "string",
        "description": "Timestamp when the ticket was last updated."
      }
    ]
  }
}
```

## Error Responses

### `400` application/json

Returned when one or more request parameters are missing or invalid.

```json
{
  "message": "<message here>"
}
```

Common validation messages:

| Message               | Description                                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------- |
| `Invalid type`        | The `type` field is missing or is not one of the expected values.                             |
| `Invalid source type` | The `source_type` field is missing or is not one of the expected values.                      |
| `No file uploaded.`   | `source_type` is `file`, but `source` is not provided as an uploaded file.                    |
| `Invalid file type.`  | The uploaded file is not one of the supported file types.                                     |
| `<parser error>`      | The submitted OpenAPI, Swagger, Postman, or WSDL definition could not be parsed successfully. |

Supported upload file types:

* `application/json`
* `application/xml`
* `text/xml`
* `text/yaml`

### `500` application/json

Returned when parsing, transformation, or runtime processing fails unexpectedly.

```json
{
  "message": "<message here>"
}
```

Possible causes include:

* Parser failure
* Unsupported schema features
* Invalid definition files
* Inaccessible URLs
* Malformed OpenAPI, Swagger, Postman, or WSDL content

## Health Check

```http
GET /health
```

A basic health check route is available to verify that the service is running.

### Response

```json
{
  "status": "Service Running."
}
```

## Example Collection

A sample Postman collection is available under:

```text
examples/collection.json
```

Use it to test the transformation endpoint locally.

## Production Notes

Environment variables can be provided through the runtime environment.

If you are using Node.js v20.6.0 or later, you can also load variables from an `.env` file directly with Node.js:

```bash
node --env-file=.env ./bin/server.js
```

Example `.env` file:

```env
PORT=3000
MAX_UPLOAD_SIZE=32000000
```

For production deployment, consider running the service with a process manager such as `pm2`.

Install `pm2` globally:

```bash
npm install -g pm2
```

Start the service with `pm2`:

```bash
pm2 start ./bin/server.js --name spec-bridge
```

View logs:

```bash
pm2 logs spec-bridge
```

Restart the service:

```bash
pm2 restart spec-bridge
```

## Dependency Notes

SpecBridge intentionally keeps its dependency footprint small.

The project does not require:

* Axios
* debug
* mongoose
* cookie-parser

URL loading is handled with native Node.js `fetch`, and server logging is handled through `morgan`.

After changing dependencies, regenerate the lockfile with:

```bash
rm -rf node_modules package-lock.json
npm install
```

Commit `package-lock.json` to keep dependency installation consistent across environments.

## Repository Positioning

SpecBridge is intentionally small, focused, and modular.

The project separates format-specific adapters, core transformation logic, HTTP routes, and runtime startup concerns. This keeps the codebase easy to inspect, extend, and integrate into larger platform engineering systems.

The architecture is designed to make future extensions straightforward, including:

* Additional service definition formats
* New output models
* Authentication metadata normalization
* Service catalog integration
* AI-agent tool registry integration

## License

This project is licensed under the MIT License.

See the [LICENSE](LICENSE) file for details.
