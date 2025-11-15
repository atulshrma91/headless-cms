/**
 * subscribe controller
 */

import { factories } from '@strapi/strapi'

export default factories.createCoreController('api::subscribe.subscribe', ({ strapi }) => ({
    async create(ctx) {
        try {
            const { data } = ctx.request.body;
            const contact = await strapi.service('api::subscribe.subscribe').create({
                data: data,
            });

            await strapi.plugins['email'].services.email.send({
                to: strapi.config.get('plugin::email.settings.defaultFrom'),
                subject: 'Subscribe form inquiry',
                text: `A new newsletter contact has been created with the following information:\nEmail: ${data.email}`
              });

            return { data: contact, meta: {} };
        } catch (error) {
            strapi.log.error(error);
            return ctx.internalServerError('An unexpected error occurred');
        }
    },
}));
