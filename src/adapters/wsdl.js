const wsdlToPostman = require('@postman/wsdl-to-postman');

const transformPostman = require('./postman');

async function transform(wsdlSource) {
  const postmanCollection = await convertWsdlToPostman(wsdlSource);
  const transformedModel = await transformPostman(postmanCollection, { parsed: true });

  transformedModel.type = 'wsdl';

  return transformedModel;
}

function convertWsdlToPostman(wsdlSource) {
  return new Promise((resolve, reject) => {
    wsdlToPostman.convert(
        {
          type: 'string',
          data: wsdlSource,
        },
        {},
        (error, result) => {
          if (error) {
            reject(error);
            return;
          }

          if (!result?.result) {
            reject(new Error(result?.reason || 'Unable to convert WSDL definition.'));
            return;
          }

          const postmanCollection = result.output?.[0]?.data;

          if (!postmanCollection) {
            reject(new Error('WSDL conversion did not return a Postman collection.'));
            return;
          }

          resolve(postmanCollection);
        }
    );
  });
}

module.exports = transform;