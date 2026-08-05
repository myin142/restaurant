#!/usr/bin/env node
import { App } from 'aws-cdk-lib';
import { RestaurantStack } from '../lib/restaurant-stack.js';

const app = new App();

new RestaurantStack(app, 'RestaurantStack', {
  description: 'Restaurant platform stack',
});

app.synth();
