class Engine {
  constructor({ type, name, description, url, auth } = {}) {
    this.name = name;
    this.type = type;
    this.description = description;
    this.url = url;
    this.auth = auth;
    this.functions = [];
    this.types = [];
    this.variables = [];
  }

  addFunction({
                name,
                description,
                path,
                method,
                path_params = [],
                query_params = [],
                body,
                responses = [],
                auth,
              }) {
    this.functions.push({
      name,
      description,
      path,
      method,
      path_params,
      query_params,
      body,
      responses,
      auth,
    });
  }

  addType(type) {
    this.types.push(type);
  }

  addVariable(variable) {
    this.variables.push(variable);
  }
}

module.exports = Engine;