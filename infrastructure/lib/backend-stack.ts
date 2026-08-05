import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CfnOutput, Duration, RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import { AttributeType, BillingMode, Table } from 'aws-cdk-lib/aws-dynamodb';
import { ManagedPolicy, Role, ServicePrincipal } from 'aws-cdk-lib/aws-iam';
import { Code, Function, Runtime } from 'aws-cdk-lib/aws-lambda';
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';

const backendDistPath = fileURLToPath(new URL('../../backend/dist', import.meta.url));

export class BackendStack extends Stack {
  public readonly handler: Function;
  public readonly configHandler: Function;
  public readonly updateConfigHandler: Function;
  public readonly ordersTable: Table;
  public readonly reservationsTable: Table;
  public readonly configTable: Table;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    this.ordersTable = new Table(this, 'OrdersTable', {
      tableName: 'restaurant-orders',
      partitionKey: { name: 'id', type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    this.reservationsTable = new Table(this, 'ReservationsTable', {
      tableName: 'restaurant-reservations',
      partitionKey: { name: 'id', type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    this.configTable = new Table(this, 'ConfigTable', {
      tableName: 'restaurant-config',
      partitionKey: { name: 'key', type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const handlerLogGroup = new LogGroup(this, 'HandlerLogGroup', {
      logGroupName: '/aws/lambda/restaurant-api',
      retention: RetentionDays.ONE_MONTH,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const configLogGroup = new LogGroup(this, 'ConfigHandlerLogGroup', {
      logGroupName: '/aws/lambda/restaurant-config',
      retention: RetentionDays.ONE_MONTH,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const updateConfigLogGroup = new LogGroup(this, 'UpdateConfigHandlerLogGroup', {
      logGroupName: '/aws/lambda/restaurant-config-update',
      retention: RetentionDays.ONE_MONTH,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const executionRole = new Role(this, 'HandlerExecutionRole', {
      roleName: 'restaurant-api-exec',
      assumedBy: new ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
    });
    this.ordersTable.grantReadWriteData(executionRole);
    this.reservationsTable.grantReadWriteData(executionRole);
    this.configTable.grantReadWriteData(executionRole);

    if (!existsSync(backendDistPath)) {
      throw new Error(
        `Backend build output not found at ${backendDistPath}. Run "pnpm --filter backend build" first.`,
      );
    }

    this.handler = new Function(this, 'Handler', {
      functionName: 'restaurant-api',
      description: 'Placeholder handler for the restaurant platform REST API',
      runtime: Runtime.NODEJS_22_X,
      code: Code.fromAsset(backendDistPath),
      handler: 'handlers/health.handler',
      memorySize: 256,
      timeout: Duration.seconds(10),
      role: executionRole,
      logGroup: handlerLogGroup,
      environment: {
        ORDERS_TABLE_NAME: this.ordersTable.tableName,
        RESERVATIONS_TABLE_NAME: this.reservationsTable.tableName,
      },
    });

    this.configHandler = new Function(this, 'ConfigHandler', {
      functionName: 'restaurant-config',
      description: 'Returns the restaurant configuration',
      runtime: Runtime.NODEJS_22_X,
      code: Code.fromAsset(backendDistPath),
      handler: 'handlers/config.handler',
      memorySize: 256,
      timeout: Duration.seconds(10),
      role: executionRole,
      logGroup: configLogGroup,
      environment: {
        CONFIG_TABLE_NAME: this.configTable.tableName,
      },
    });

    this.updateConfigHandler = new Function(this, 'UpdateConfigHandler', {
      functionName: 'restaurant-config-update',
      description: 'Updates the restaurant configuration',
      runtime: Runtime.NODEJS_22_X,
      code: Code.fromAsset(backendDistPath),
      handler: 'handlers/update-config.handler',
      memorySize: 256,
      timeout: Duration.seconds(10),
      role: executionRole,
      logGroup: updateConfigLogGroup,
      environment: {
        CONFIG_TABLE_NAME: this.configTable.tableName,
      },
    });

    new CfnOutput(this, 'OrdersTableName', { value: this.ordersTable.tableName });
    new CfnOutput(this, 'ReservationsTableName', { value: this.reservationsTable.tableName });
    new CfnOutput(this, 'ConfigTableName', { value: this.configTable.tableName });
    new CfnOutput(this, 'HandlerFunctionName', { value: this.handler.functionName });
    new CfnOutput(this, 'ConfigHandlerFunctionName', { value: this.configHandler.functionName });
    new CfnOutput(this, 'UpdateConfigHandlerFunctionName', {
      value: this.updateConfigHandler.functionName,
    });
  }
}
