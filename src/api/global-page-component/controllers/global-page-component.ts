/**
 * global-page-component controller
 */

import { factories } from '@strapi/strapi'

export default factories.createCoreController('api::global-page-component.global-page-component', ({ strapi }) => ({
    async find(ctx) {
        try {
            ctx.query = {
                ...ctx.query,
                populate: {
                    header: {
                        populate: {
                            menuItems: true,
                            logo: {
                                fields: ['name', 'url', 'mime', 'alternativeText'],
                            }
                        },
                    },
                    footer: {
                        populate: {
                            'about' : true,
                            'contact' : true,
                            'newsletter' : true,
                            social: {
                                populate: {
                                  socialMedia: {
                                    populate: {
                                      icon: {
                                        fields: ['name', 'url', 'mime', 'alternativeText'],
                                      },
                                    },
                                  },
                                },
                            },
                            logo: {
                                fields: ['name', 'url', 'mime', 'alternativeText'],
                            },
                            popularSearch : {
                                populate: {
                                    links: true,
                                },
                            },
                            quickLinks : {
                                populate: {
                                    links: true,
                                },
                            },
                            discover : {
                                populate: {
                                    links: true,
                                },
                            },
                            logoWhite: {
                                fields: ['name', 'url', 'mime', 'alternativeText'],
                            },
                        }
                    }, 
                },
            };
            const { data, meta } = await super.find(ctx);
            return { data, meta };
        } catch (error) {
            strapi.log.error(error);
            return ctx.internalServerError('An unexpected error occurred');
        }
    },
}));
