#!/usr/bin/env node
import { App } from 'aws-cdk-lib';
import { ApiStack } from '../lib/api-stack.js';
import { BackendStack } from '../lib/backend-stack.js';

const app = new App();

const backendStack = new BackendStack(app, 'RestaurantBackendStack', {
  description:
    'Restaurant platform backend: DynamoDB tables, Lambda handler, log groups, IAM roles',
});

new ApiStack(app, 'RestaurantApiStack', {
  description: 'Restaurant platform REST API Gateway',
  handler: backendStack.handler,
  configHandler: backendStack.configHandler,
  updateConfigHandler: backendStack.updateConfigHandler,
});

app.synth();
