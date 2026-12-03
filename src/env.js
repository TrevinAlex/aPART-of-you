import { defineEnvVars } from '@sveltejs/kit/env';

const optionalString = {
  '~standard': {
    version: 1.1,
    vendor: 'apart-of-you',
    validate: (value) => ({ value: typeof value === 'string' ? value : '' })
  }
};

export const variables = defineEnvVars({
  SUPABASE_URL: {
    public: true,
    validator: optionalString
  },
  SUPABASE_ANON_KEY: {
    public: true,
    validator: optionalString
  }
});