import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { errorResponse, jsonResponse } from '../http.js';
import { ConfigurationError, validateConfigInput } from '../models/config.js';
import { ConfigRepository } from '../repositories/config-repository.js';

const decodeBody = (event: APIGatewayProxyEventV2): string => {
  const body = event.body ?? '';
  return event.isBase64Encoded ? Buffer.from(body, 'base64').toString('utf8') : body;
};

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const tableName = process.env.CONFIG_TABLE_NAME;
  if (!tableName) {
    return errorResponse(500, 'CONFIG_TABLE_NAME environment variable is not set');
  }

  const body = decodeBody(event);
  if (!body) {
    return errorResponse(400, 'Request body is required');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return errorResponse(400, 'Request body must be valid JSON');
  }

  try {
    const config = validateConfigInput(parsed);
    const repository = new ConfigRepository(tableName);
    const updated = await repository.updateConfig(config);
    return jsonResponse(200, updated);
  } catch (error) {
    if (error instanceof ConfigurationError) {
      return errorResponse(400, error.message);
    }
    return errorResponse(500, 'Failed to update restaurant configuration');
  }
};
