import type { APIGatewayProxyResultV2 } from 'aws-lambda';
import { errorResponse, jsonResponse } from '../http.js';
import { ConfigurationError } from '../models/config.js';
import { ConfigRepository, ConfigurationNotFoundError } from '../repositories/config-repository.js';

export const handler = async (): Promise<APIGatewayProxyResultV2> => {
  const tableName = process.env.CONFIG_TABLE_NAME;
  if (!tableName) {
    return errorResponse(500, 'CONFIG_TABLE_NAME environment variable is not set');
  }

  try {
    const repository = new ConfigRepository(tableName);
    const config = await repository.getConfig();
    return jsonResponse(200, config);
  } catch (error) {
    if (error instanceof ConfigurationNotFoundError || error instanceof ConfigurationError) {
      return errorResponse(500, error.message);
    }
    return errorResponse(500, 'Failed to load restaurant configuration');
  }
};
