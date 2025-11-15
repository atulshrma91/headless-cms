/**
 * page controller
 */

import { factories } from '@strapi/strapi'

export default factories.createCoreController('api::page.page', ({ strapi }) => ({
    async find(ctx) {
        try {
            ctx.query = {
                ...ctx.query,
                populate: {
                    pageProps: {
                        on: {
                            'page.banner': {
                                populate: {
                                    image : {
                                        fields: ['name', 'url', 'mime', 'alternativeText'],
                                    }
                                }
                            },
                            'page.featured-cities': {
                                populate: {
                                    'cities': {
                                        populate: {
                                            image : {
                                                fields: ['name', 'url', 'mime', 'alternativeText'],
                                            }
                                        }
                                    }
                                }
                            },
                            'page.featured-properties': true,
                            'page.featured-agents': true,
                            'page.property-type': true,
                        },
                    },
                    seoMetadata: true
                },
            };
            const { data, meta } = await super.find(ctx);

            return { data, meta };
        } catch (error) {
            strapi.log.error(error);
            return ctx.internalServerError('An unexpected error occurred');
        }
    },
    
    async findByTitle(ctx) {
        try {
            const title = ctx.query.s ? decodeURIComponent(ctx.query.s.toString()) : "";

            if (!title) {
                return ctx.badRequest("Query parameter 's' is required");
            }

            const data = await strapi.documents('api::page.page').findFirst({
                filters: {
                    $or: [
                      { title: { $containsi: title } },
                      { slug: { $containsi: title } }
                    ]
                },
                populate: {
                    pageProps: {
                        on: {
                            'page.banner': {
                                populate: {
                                    image: { fields: ['name', 'url', 'mime', 'alternativeText'] },
                                },
                            },
                            'page.featured-cities': {
                                populate: {
                                    cities: {
                                        populate: {
                                            image: { fields: ['name', 'url', 'mime', 'alternativeText'] },
                                        },
                                    },
                                },
                            },
                            'page.featured-properties': true,
                            'page.featured-agents': true,
                            'page.property-type': true,
                            'page.home-help': {
                                populate: {
                                    image: { fields: ['name', 'url', 'mime', 'alternativeText'] },
                                },
                            },
                            'page.about': true,
                            'page.expert-help': true,
                            'page.address': true
                        },
                    },
                    seoMetadata: true
                },
            });

            if (!data) {
                return ctx.notFound("Page not found");
            }

            // Find Featured Cities Component
            const featuredCitiesIndex = data.pageProps.findIndex(
                (prop) => prop.__component === 'page.featured-cities'
            );
            if (featuredCitiesIndex !== -1) {
                const featuredCitiesComponent = data.pageProps[featuredCitiesIndex] as {
                    __component: "page.featured-cities";
                    cities?: any[];
                };
            
                if (featuredCitiesComponent.cities) {
                    const updatedCities = await Promise.all(
                        featuredCitiesComponent.cities.map(async (city) => {
                            const propertyCount = await strapi.db.query('api::property.property').count({
                                where: { city: city.name },
                            });
                            return { ...city, propertyCount };
                        })
                    );
                    featuredCitiesComponent.cities = updatedCities;
                }
            }

            // Find Featured Properties Component
            const featuredPropsIndex = data.pageProps.findIndex(
                (prop) => prop.__component === 'page.featured-properties'
            );
            if (featuredPropsIndex !== -1) {
                const featuredPropertiesComponent = data.pageProps[featuredPropsIndex] as {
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

            // Find Featured Agents Component
            const featuredAgentsIndex = data.pageProps.findIndex(
                (prop) => prop.__component === 'page.featured-agents'
            );
            if (featuredAgentsIndex !== -1) {
                const featuredAgentsComponent = data.pageProps[featuredAgentsIndex] as {
                    __component: "page.featured-agents";
                    agents?: any[];
                };
                featuredAgentsComponent.agents = featuredAgentsComponent.agents ?? [];
                const randomAgents = await strapi.documents('api::agent.agent').findMany({
                    populate: { image_upload: { fields: ['url', 'mime'] } },
                    sort: ['createdAt:desc'],
                    limit: 30,
                });
                const shuffledAgents = randomAgents.sort(() => Math.random() - 0.5);
                const featuredAgents = shuffledAgents.slice(0, 10).map(({ image_upload, ...agent }: Record<string, any>) => ({
                    ...agent,
                    image: agent.image || image_upload?.url || null,
                }));
                featuredAgentsComponent.agents.push(...featuredAgents);
            }

            // Find Property Type Component
            const propertyTypeIndex = data.pageProps.findIndex(
                (prop) => prop.__component === 'page.property-type'
            );
            if (propertyTypeIndex !== -1) {
                const propertyTypeComponent = data.pageProps[propertyTypeIndex] as {
                    __component: "page.property-type";
                    propertyTypes?: any[];
                };
            
                propertyTypeComponent.propertyTypes = propertyTypeComponent.propertyTypes ?? [];
            
                const propertyTypes = await strapi.documents('api::property-type.property-type').findMany({
                    sort: ['sortingOrder:asc'],
                    fields: ['name', 'label'],
                    populate: {
                        icon: { 
                            fields:  ['name', 'url', 'mime', 'alternativeText'],
                        },
                        properties: {
                            count: true,
                        },
                    },
                });
            
                propertyTypeComponent.propertyTypes.push(...propertyTypes);
            }

            const filterPropertyTypes = ['properties'].includes(data.slug)
                ? await strapi.db.query('api::property-type.property-type').findMany({
                    orderBy: { sortingOrder: 'asc' },
                    select: ['name', 'label'],
                })
                        : null;
            const sanitizedPropertyTypes = filterPropertyTypes ? filterPropertyTypes.map(({ name, label }) => ({ name, label })) : [];

            const filterCities = await strapi.db.query('api::property.property').findMany({
                where: {
                    city: {
                      $notNull: true,
                      $ne: "",
                    },
                },
                orderBy: { city: 'asc' },
                select: ['city']
            });

            const uniqueCities = (() => {
                if (!filterCities || !Array.isArray(filterCities)) return [];
              
                const cityMap = new Map<string, string>();
                const exactSet = new Set<string>();
              
                for (const { city } of filterCities) {
                  if (!city || typeof city !== 'string' || !city.trim()) {
                    continue;
                  }
              
                  const trimmed = city.trim();
              
                  const cleaned = trimmed
                    .replace(/\(.*?\)/g, '') 
                    .replace(/[^\p{L}\s]/gu, '')
                    .replace(/\s+/g, ' ')
                    .trim();
              
                  if (!cleaned || /^\d/.test(cleaned)) continue;
              
                  const normalized = cleaned.toLowerCase();
              
                  if (exactSet.has(normalized)) continue;
              
                  if (
                    !cityMap.has(normalized) ||
                    cleaned.length < cityMap.get(normalized)!.length
                  ) {
                    cityMap.set(normalized, cleaned);
                  }
              
                  exactSet.add(normalized);
                }
              
                return Array.from(cityMap.values())
                  .map(city => city.charAt(0).toUpperCase() + city.slice(1))
                  .sort((a, b) => a.localeCompare(b));
            })();
              

            const filterStates = await strapi.db.query('api::property.property').findMany({
                orderBy: { state: 'asc' },
                select: ['state']
            });

            const uniqueStates = filterStates
                ? Array.from(
                    new Set(
                        filterStates
                        .map(property => property.state?.trim())
                        .filter(state => state && state.length > 0)
                    )
                    ).sort((a, b) => a.localeCompare(b))
                : [];

            const propertyStatus = await strapi.db.query('api::property.property').findMany({
                orderBy: { property_status: 'asc' },
                select: ['property_status']
            });

            const uniquePropertyStatus = Array.from(
                new Set(
                  propertyStatus
                    .map(item => item.property_status)
                    .filter(status => status !== null && status !== undefined && status !== '' && status !== '-')
                )
              ).map(status => ({
                label: status.toLowerCase().replace(/\b\w/g, char => char.toUpperCase()),
                name: status
            }));

            const modifiedData = ['home', 'properties'].includes(data.slug)
                ? { ...data, filters: { propertyTypes: sanitizedPropertyTypes, cities: uniqueCities, states: uniqueStates, propertyStatus: uniquePropertyStatus } }
                : data;
            
            return ctx.send({data:modifiedData});
        } catch (error) {
            strapi.log.error(error);
            return ctx.internalServerError(error);
        }
    }
}));