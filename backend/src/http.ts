import type { APIGatewayProxyResultV2 } from 'aws-lambda';

export const corsHeaders = {
  'access-control-allow-origin': '*',
};

export const jsonResponse = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'content-type': 'application/json', ...corsHeaders },
  body: JSON.stringify(body),
});

export const errorResponse = (statusCode: number, message: string): APIGatewayProxyResultV2 =>
  jsonResponse(statusCode, { error: message });
