import serverless from 'serverless-http';
import { createApp } from '../../server';

let appHandler: ReturnType<typeof serverless> | undefined;

export const handler = async (
  event: Parameters<ReturnType<typeof serverless>>[0],
  context: Parameters<ReturnType<typeof serverless>>[1],
) => {
  if (!appHandler) {
    appHandler = serverless(await createApp());
  }

  return appHandler(event, context);
};
