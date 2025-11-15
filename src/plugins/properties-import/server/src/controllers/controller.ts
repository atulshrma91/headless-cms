import type { Core } from '@strapi/strapi';

const controller = ({ strapi }: { strapi: Core.Strapi }) => ({
  async index(ctx) {
    try {
      const { properties } = ctx.request.body;
      if (!properties) {
        return ctx.badRequest('Invalid Request');
      }

      const message = await strapi.plugin('xml-properties-import').service('service').importXmlData(properties);

      strapi.log.info(message);
      return ctx.send({ message });
    } catch (error) {
      strapi.log.error('Import XML Error:', error);
      return ctx.internalServerError('Failed to import XML');
    }
  },
});

export default controller;
