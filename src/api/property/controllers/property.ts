/**
 * property controller
 */

import { factories } from '@strapi/strapi'

export default factories.createCoreController('api::property.property', ({ strapi }) => ({
    async find(ctx) {
        try {
            const { search , priceMin, priceMax, sizeMin, sizeMax, dateTo, dateFrom } : { 
                search?: string; 
                priceMin?: string; 
                priceMax?: string;
                sizeMin? : string;
                sizeMax? : string;
                dateTo? :  string;
                dateFrom? : string;
            } = ctx.query;

            ctx.query.filters = ctx.query.filters ?? {};

            if (dateFrom || dateTo) {
                (ctx.query.filters as Record<string, any>).createdAt = {
                    ...(dateFrom ? { $gte: `${dateFrom}-01-01T00:00:00.000Z` } : {}),
                    ...(dateTo ? { $lte: `${dateTo}-12-31T23:59:59.999Z` } : {})
                };
            }
            if (priceMin || priceMax) {
                (ctx.query.filters as Record<string, any>).price = {
                    ...(priceMin ? { $gte: parseFloat(priceMin) } : {}),
                    ...(priceMax ? { $lte: parseFloat(priceMax) } : {}),
                };
            }

            if (sizeMin || sizeMax) {
                (ctx.query.filters as Record<string, any>).size = {
                    ...(sizeMin ? { $gte: parseFloat(sizeMin) } : {}),
                    ...(sizeMax ? { $lte: parseFloat(sizeMax) } : {}),
                };
            }

            if (search) {
                (ctx.query.filters as Record<string, any>).$or = [
                    { title: { $containsi: search } },
                    { address: { $containsi: search } },
                    { city: { $containsi: search } },
                    { state: { $containsi: search } }
                ];
            }
            ctx.query.populate = {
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
                gallery_images_upload: { fields: ['url', 'mime'] }
            };
            ctx.query.sort = ctx.query.sort ?? ['createdAt:desc'];
            
            const { data, meta } = await super.find(ctx);
            const filteredData = data.map(({ featured_image_upload, gallery_images_upload, ...item }: Record<string, any>) => {
                if (item.importType === 'GOOGLE') {
                    const galleryImages = [
                        featured_image_upload?.url,
                        ...(gallery_images_upload?.map((image) => image.url) ?? [])
                    ];
                    return {
                        ...item,
                        gallery_images: galleryImages.length ? galleryImages : null,
                    };
                }
                return item;
            });
            return { data: filteredData, meta };
        } catch (error) {
            strapi.log.error(error);
            return ctx.internalServerError('An unexpected error occurred');
        }
    },
    async findOne(ctx) {
        try {
            const { id } = ctx.params;
            ctx.query = {
                ...ctx.query,
                populate: {
                    agent: { fields: ['name', 'image', 'company'],
                        populate: {
                            image_upload: { fields: ['url', 'mime'] },
                        },
                     },
                    property_type: { 
                        fields: ['name', 'label'],
                        populate: {
                            icon: {
                              fields: ['name', 'url', 'mime', 'alternativeText'],
                            },
                        },
                    },
                    featured_image_upload: { fields: ['url', 'mime'] },
                    gallery_images_upload: { fields: ['url', 'mime'] }
                }
            };
            const { data, meta } = await super.findOne(ctx);
            const filteredData: Record<string, any> = { ...data };
            if (data.importType === 'GOOGLE') {
                const galleryImages = [
                    data.featured_image_upload?.url,
                    ...data.gallery_images_upload?.map((image) => image.url) || []
                ];
                Object.assign(filteredData, {
                    gallery_images: galleryImages.length ? galleryImages : null,
                });
            }
            delete filteredData.featured_image_upload;
            delete filteredData.gallery_images_upload;
            if (filteredData.agent) {
                filteredData.agent = {
                  ...filteredData.agent,
                  image: filteredData.agent.image || filteredData.agent.image_upload?.url || null,
                };
                delete filteredData.agent.image_upload;
            }
            const singleProperty = await strapi.documents('api::page.page').findFirst({
                filters: {
                    $or: [
                      { slug: { $containsi: 'single-property' } }
                    ]
                },
                populate: {
                    pageProps: {
                        on: {
                            'page.featured-properties': true,
                        },
                    }
                },
            });

            let featuredPropertiesComponent = null;
            const featuredPropsIndex = singleProperty.pageProps.findIndex(
                (prop) => prop.__component === 'page.featured-properties'
            );
            if (featuredPropsIndex !== -1) {
                featuredPropertiesComponent = singleProperty.pageProps[featuredPropsIndex] as {
                    __component: "page.featured-properties";
                    properties?: any[];
                };
                featuredPropertiesComponent.properties = featuredPropertiesComponent.properties ?? [];
                const randomProperties = await strapi.documents('api::property.property').findMany({
                    populate: {
                        agent : {
                            fields: ['name'],
                        },
                        property_type : {
                            fields: ['name', 'label'],
                            populate: {
                                iconSmall: {
                                  fields: ['name', 'url', 'mime', 'alternativeText'],
                                },
                            },
                        },
                        featured_image_upload: { fields: ['url', 'mime'] },
                        gallery_images_upload: { fields: ['url', 'mime'] },
                    },
                    filters: {
                        documentId: { $ne: id },
                    },
                    sort: ['createdAt:desc'],
                    limit: 10,
                });
                const featuredProperties = randomProperties.map((property) => {
                    if (property.importType === 'GOOGLE') {
                        const galleryImages = [
                            property.featured_image_upload?.url,
                            ...property.gallery_images_upload?.map((image) => image.url) || []
                        ];
                        const updatedProperty:Record<string, any> = {
                            ...property,
                            gallery_images: galleryImages.length > 0 ? galleryImages : null,
                        };
                        const { featured_image_upload, gallery_images_upload, ...rest } = updatedProperty;
                        return rest;
                    }
                    return property;
                });
                featuredPropertiesComponent.properties.push(...featuredProperties);
            }

            return { data:filteredData, featuredPropertiesComponent, meta};
        } catch (error) {
            strapi.log.error('Error fetching property:', error);
            return ctx.internalServerError('An unexpected error occurred');
        }
    },
    async findBySlug(ctx) {
        try {
            const slug = ctx.query.s ? decodeURIComponent(ctx.query.s.toString()) : "";

            if (!slug) {
                return ctx.badRequest("Query parameter 's' is required");
            }
            const data = await strapi.documents('api::property.property').findFirst({
                filters: {
                    slug: { $eq: slug },
                },
                populate: {
                    agent: { fields: ['name', 'image', 'company'],
                        populate: {
                            image_upload: { fields: ['url', 'mime'] },
                        },
                     },
                    property_type: { 
                        fields: ['name', 'label'],
                        populate: {
                            icon: {
                              fields: ['name', 'url', 'mime', 'alternativeText'],
                            },
                        },
                    },
                    featured_image_upload: { fields: ['url', 'mime'] },
                    gallery_images_upload: { fields: ['url', 'mime'] }
                },
            });
            if (!data) {
                return ctx.notFound("Property not found");
            }

            const filteredData: Record<string, any> = { ...data };
            if (data.importType === 'GOOGLE') {
                const galleryImages = [
                    data.featured_image_upload?.url,
                    ...data.gallery_images_upload?.map((image) => image.url) || []
                ];
                Object.assign(filteredData, {
                    gallery_images: galleryImages.length ? galleryImages : null,
                });
            }
            delete filteredData.featured_image_upload;
            delete filteredData.gallery_images_upload;
            if (filteredData.agent) {
                filteredData.agent = {
                  ...filteredData.agent,
                  image: filteredData.agent.image || filteredData.agent.image_upload?.url || null,
                };
                delete filteredData.agent.image_upload;
            }
            const singleProperty = await strapi.documents('api::page.page').findFirst({
                filters: {
                    $or: [
                      { slug: { $containsi: 'single-property' } }
                    ]
                },
                populate: {
                    pageProps: {
                        on: {
                            'page.featured-properties': true,
                        },
                    }
                },
            });

            let featuredPropertiesComponent = null;
            const featuredPropsIndex = singleProperty.pageProps.findIndex(
                (prop) => prop.__component === 'page.featured-properties'
            );
            if (featuredPropsIndex !== -1) {
                featuredPropertiesComponent = singleProperty.pageProps[featuredPropsIndex] as {
                    __component: "page.featured-properties";
                    properties?: any[];
                };
                featuredPropertiesComponent.properties = featuredPropertiesComponent.properties ?? [];
                const randomProperties = await strapi.documents('api::property.property').findMany({
                    populate: {
                        agent : {
                            fields: ['name'],
                        },
                        property_type : {
                            fields: ['name', 'label'],
                            populate: {
                                iconSmall: {
                                  fields: ['name', 'url', 'mime', 'alternativeText'],
                                },
                            },
                        },
                        featured_image_upload: { fields: ['url', 'mime'] },
                        gallery_images_upload: { fields: ['url', 'mime'] },
                    },
                    filters: {
                        documentId: { $ne: data.documentId },
                    },
                    sort: ['createdAt:desc'],
                    limit: 10,
                });
                const featuredProperties = randomProperties.map((property) => {
                    if (property.importType === 'GOOGLE') {
                        const galleryImages = [
                            property.featured_image_upload?.url,
                            ...property.gallery_images_upload?.map((image) => image.url) || []
                        ];
                        const updatedProperty:Record<string, any> = {
                            ...property,
                            gallery_images: galleryImages.length > 0 ? galleryImages : null,
                        };
                        const { featured_image_upload, gallery_images_upload, ...rest } = updatedProperty;
                        return rest;
                    }
                    return property;
                });
                featuredPropertiesComponent.properties.push(...featuredProperties);
            }

            return { data:filteredData, featuredPropertiesComponent, meta: {}};
        } catch (error) {
            strapi.log.error('Error fetching property:', error);
            return ctx.internalServerError('An unexpected error occurred');
        }
    }
}));
