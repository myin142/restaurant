import type { APIGatewayProxyResultV2 } from 'aws-lambda';
import { ConfigurationError } from '../models/config.js';
import { ConfigRepository, ConfigurationNotFoundError } from '../repositories/config-repository.js';

const errorResponse = (statusCode: number, message: string): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ error: message }),
});

export const handler = async (): Promise<APIGatewayProxyResultV2> => {
  const tableName = process.env.CONFIG_TABLE_NAME;
  if (!tableName) {
    return errorResponse(500, 'CONFIG_TABLE_NAME environment variable is not set');
  }

  try {
    const repository = new ConfigRepository(tableName);
    const config = await repository.getConfig();
    return {
      statusCode: 200,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(config),
    };
  } catch (error) {
    if (error instanceof ConfigurationNotFoundError || error instanceof ConfigurationError) {
      return errorResponse(500, error.message);
    }
    return errorResponse(500, 'Failed to load restaurant configuration');
  }
};
