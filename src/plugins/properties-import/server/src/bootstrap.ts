import type { Core } from '@strapi/strapi';

const bootstrap = async({ strapi }: { strapi: Core.Strapi }) => {
  await strapi.admin.services.permission.actionProvider.registerMany([
    {
      section: 'plugins',
      displayName: 'Access XML Import',
      uid: 'read',
      pluginName: 'xml-properties-import',
    },
  ]);
};

export default bootstrap;
