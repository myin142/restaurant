import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { parseConfig, type RestaurantConfig } from '../models/config.js';

export class ConfigurationNotFoundError extends Error {
  constructor(tableName: string) {
    super(`Restaurant configuration not found in table "${tableName}"`);
    this.name = 'ConfigurationNotFoundError';
  }
}

const CONFIG_ITEM_KEY = 'restaurant-config';

export class ConfigRepository {
  private readonly client = DynamoDBDocumentClient.from(new DynamoDBClient({}));

  constructor(private readonly tableName: string) {}

  async getConfig(): Promise<RestaurantConfig> {
    const result = await this.client.send(
      new GetCommand({ TableName: this.tableName, Key: { key: CONFIG_ITEM_KEY } }),
    );

    if (!result.Item) {
      throw new ConfigurationNotFoundError(this.tableName);
    }

    return parseConfig(result.Item);
  }
}
