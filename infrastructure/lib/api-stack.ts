import { CfnOutput, RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import {
  AccessLogFormat,
  CfnAccount,
  Cors,
  EndpointType,
  LambdaIntegration,
  LogGroupLogDestination,
  MethodLoggingLevel,
  RestApi,
} from 'aws-cdk-lib/aws-apigateway';
import { ManagedPolicy, Role, ServicePrincipal } from 'aws-cdk-lib/aws-iam';
import { Function } from 'aws-cdk-lib/aws-lambda';
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';

export interface ApiStackProps extends StackProps {
  readonly handler: Function;
  readonly configHandler: Function;
  readonly updateConfigHandler: Function;
}

export class ApiStack extends Stack {
  public readonly api: RestApi;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    const accessLogGroup = new LogGroup(this, 'ApiAccessLogGroup', {
      logGroupName: '/aws/apigateway/restaurant-api',
      retention: RetentionDays.ONE_MONTH,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const cloudWatchRole = new Role(this, 'ApiCloudWatchRole', {
      roleName: 'restaurant-api-cloudwatch',
      assumedBy: new ServicePrincipal('apigateway.amazonaws.com'),
      managedPolicies: [
        ManagedPolicy.fromAwsManagedPolicyName('service-role/AmazonAPIGatewayPushToCloudWatchLogs'),
      ],
    });
    new CfnAccount(this, 'ApiAccount', { cloudWatchRoleArn: cloudWatchRole.roleArn });

    const integration = new LambdaIntegration(props.handler);

    this.api = new RestApi(this, 'Api', {
      restApiName: 'restaurant-api',
      description: 'Restaurant platform REST API',
      endpointTypes: [EndpointType.REGIONAL],
      defaultCorsPreflightOptions: {
        allowOrigins: Cors.ALL_ORIGINS,
        allowMethods: Cors.ALL_METHODS,
      },
      deployOptions: {
        stageName: 'api',
        accessLogDestination: new LogGroupLogDestination(accessLogGroup),
        accessLogFormat: AccessLogFormat.jsonWithStandardFields(),
        loggingLevel: MethodLoggingLevel.INFO,
      },
    });

    const configResource = this.api.root.addResource('config');
    configResource.addMethod('GET', new LambdaIntegration(props.configHandler));
    configResource.addMethod('PUT', new LambdaIntegration(props.updateConfigHandler));
    this.api.root.addMethod('ANY', integration);
    this.api.root.addProxy({ defaultIntegration: integration, anyMethod: true });

    new CfnOutput(this, 'ApiEndpoint', { value: this.api.url });
  }
}
