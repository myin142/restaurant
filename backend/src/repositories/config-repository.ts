import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { configToItem, parseConfig, type RestaurantConfig } from '../models/config.js';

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

  async updateConfig(config: RestaurantConfig): Promise<RestaurantConfig> {
    await this.client.send(
      new PutCommand({
        TableName: this.tableName,
        Item: { key: CONFIG_ITEM_KEY, ...configToItem(config) },
      }),
    );

    return config;
  }
}
