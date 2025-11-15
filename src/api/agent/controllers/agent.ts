/**
 * agent controller
 */

import { factories } from '@strapi/strapi'

export default factories.createCoreController('api::agent.agent', ({ strapi }) => ({
    async find(ctx) {
        try {
            const { search } : { search?: string } = ctx.query;
            ctx.query.filters = ctx.query.filters ?? {};
            ctx.query.populate = {
                image_upload: {
                    fields: ['name', 'url', 'mime', 'alternativeText'],
                },
            };
            if (search) {
                (ctx.query.filters as Record<string, any>).$or = [
                    { name: { $containsi: search } },
                    { email: { $containsi: search } },
                    { company: { $containsi: search } },
                ];
            }
            ctx.query.sort = ctx.query.sort ?? ['name:asc'];
            const { data, meta } = await super.find(ctx);
            const filteredData = data.map(({ image_upload, ...item }: Record<string, any>) => ({
                ...item,
                image: item.image || image_upload?.url || null,
            }));
            return { data: filteredData, meta };
        } catch (error) {
            strapi.log.error(error);
            return ctx.internalServerError('An unexpected error occurred');
        }
    },
    async findOne(ctx) {
        try {
            ctx.query = {
                ...ctx.query,
                populate: {
                    image_upload: {
                        fields: ['name', 'url', 'mime', 'alternativeText'],
                    },
                    properties: {
                        populate: {
                            agent: { fields: ['name'] },
                            property_type: { 
                                fields: ['name', 'label'],
                                populate: {
                                    iconSmall: {
                                      fields: ['name', 'url', 'mime', 'alternativeText'],
                                    },
                                },
                            },
                            featured_image_upload: { fields: ['url', 'mime'] },
                            gallery_images_upload: { fields: ['url', 'mime'] },
                        }
                    }
                }
            };
            const { data, meta } = await super.findOne(ctx);
            const { image_upload, properties, ...filteredData }: Record<string, any> = {
                ...data,
                image: data.image || data.image_upload?.url || null,
            };
          
            if (Array.isArray(properties)) {
                filteredData.properties = properties.map((property) => {
                  if (property.importType === 'GOOGLE') {
                    const galleryImages = [
                        property.featured_image_upload?.url,
                        ...property.gallery_images_upload?.map((image) => image.url) || []
                    ];
                    const updatedProperty = {
                      ...property,
                      gallery_images: galleryImages.length > 0 ? galleryImages : null,
                    };
                    const { featured_image_upload, gallery_images_upload, ...rest } = updatedProperty;
                    return rest;
                  }
                  return property;
                });
              }
            return { data: filteredData, meta};
        } catch (error) {
            strapi.log.error('Error fetching property:', error);
            return ctx.internalServerError('An unexpected error occurred');
        }
    }
}));

