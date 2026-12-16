import { provideCppFakeSession } from '@cpp/core';
import { LEGAL_ADVISER_III } from '@cpp/testing/resources';
import { Environment } from './env.interface';

// Open the app with ?CJSCPPUID=<user id> to be someone else.
export const environment: Environment = {
  production: false,
  providers: [
    provideCppFakeSession({
      defaultUserId: LEGAL_ADVISER_III.userId,
      queryParamInitializer: true
    })
  ]
};
