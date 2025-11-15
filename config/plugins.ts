export default ({ env }) => {
  
  return {
    'properties-import': {
      enabled: true,
      resolve: './src/plugins/properties-import'
    },
    upload: {
      config: {
        provider: 'aws-s3',
        providerOptions: {
          baseUrl: env('AWS_CDN_URL'),
          s3Options: {
            region: env('AWS_REGION'),
            credentials: {
              accessKeyId: env('AWS_ACCESS_KEY_ID'),
              secretAccessKey: env('AWS_ACCESS_SECRET'),
            },
            params: {
              ACL: env('AWS_ACL'),
              Bucket: env('AWS_BUCKET'),
            },
          },
        },
        actionOptions: {
          upload: {},
          uploadStream: {},
          delete: {},
        },
        sizeLimit: 500 * 1024 * 1024,
        breakpoints: {
          large: 1000
        },
      },
    },
    email: {
      config: {
        provider: 'sendgrid',
        providerOptions: {
          apiKey: env('SENDGRID_API_KEY'),
        },
        settings: {
          defaultFrom: env('SENDGRID_EMAIL_FROM'),
          defaultReplyTo: env('SENDGRID_EMAIL_FROM')
        },
      },
    },
    'users-permissions': {
      config: {
        jwtManagement: 'refresh',
        sessions: {
          accessTokenLifespan: 604800,
          maxRefreshTokenLifespan: 2592000,
          idleRefreshTokenLifespan: 604800,
          httpOnly: true,
          cookie: {
            name: 'strapi_up_refresh',
            sameSite: 'lax',
            path: '/',
            secure: true,
          },
        },
      },
    },
  };
};
