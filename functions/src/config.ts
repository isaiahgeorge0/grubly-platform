import * as functions from 'firebase-functions';

export interface StripeConfig {
  secret: string;
  webhook_secret: string;
}

export interface AppConfig {
  url: string;
}

export interface Config {
  stripe: StripeConfig;
  app: AppConfig;
}

export const getConfig = (): Config => {
  const config = functions.config();
  
  if (!config.stripe?.secret) {
    throw new Error('Missing stripe.secret in Firebase Functions config');
  }
  
  if (!config.stripe?.webhook_secret) {
    throw new Error('Missing stripe.webhook_secret in Firebase Functions config');
  }
  
  if (!config.app?.url) {
    throw new Error('Missing app.url in Firebase Functions config');
  }
  
  return {
    stripe: {
      secret: config.stripe.secret,
      webhook_secret: config.stripe.webhook_secret
    },
    app: {
      url: config.app.url
    }
  };
};
