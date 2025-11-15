export default ({ env }) => {
  return [
    {
      name: "strapi::logger",
      config: {
        level: "debug",
      },
    },
    'strapi::errors',
    'strapi::security',
    'strapi::cors',
    'strapi::poweredBy',
    'strapi::query',
    'strapi::body',
    'strapi::session',
    'strapi::favicon',
    'strapi::public',
    {
      name: "global::redirect-routes",
      config: {},
    },
  ]
};
