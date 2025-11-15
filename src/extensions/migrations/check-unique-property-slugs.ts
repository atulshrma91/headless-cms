import { Core } from '@strapi/strapi';

export default async ({ strapi }: { strapi: Core.Strapi }) => {

  try {
    const properties = await strapi.db.query('api::property.property').findMany();
    for (const property of properties) {
        const trimmedSlug = property.slug.trim();
        if (trimmedSlug && trimmedSlug !== property.slug) {
            await strapi.db.query('api::property.property').update({
              where: { id: property.id },
              data: { slug: trimmedSlug },
            });
            strapi.log.info(`Trimmed slug for property ID ${property.id}`);
          }
        const matchingProperties = await strapi.db.query('api::property.property').findMany({
            where: { slug: trimmedSlug },
            orderBy: { createdAt: 'desc' },
            populate: {
                featured_image_upload: true,
                gallery_images_upload: true,
                agent: true,
            }
        });
        if (matchingProperties.length > 1) {
            const [latestProperty, ...duplicates] = matchingProperties;
        
            for (const duplicate of duplicates) {
                if (duplicate.featured_image_upload?.id) {
                    await strapi.plugins.upload.services.upload.remove(duplicate.featured_image_upload);
                    strapi.log.info(`Deleted featured image for property ID ${duplicate.id}`);
                }
                if (Array.isArray(duplicate.gallery_images_upload)) {
                    for (const image of duplicate.gallery_images_upload) {
                      if (image?.id) {
                        await strapi.plugins.upload.services.upload.remove(image);
                        strapi.log.info(`Deleted gallery image ID ${image.id} for property ID ${duplicate.id}`);
                      }
                    }
                }
                await strapi.db.query('api::property.property').delete({
                    where: { id: duplicate.id },
                });
              strapi.log.info(`Deleted duplicate property ID ${duplicate.id} with slug "${trimmedSlug}"`);
            }
        
            strapi.log.info(`Kept latest property ID ${latestProperty.id} with slug "${trimmedSlug}"`);
        }
      }
  
    strapi.log.info('Property slugs updated successfully.');
  } catch (error: any) {
    strapi.log.error(`[Unique Slugs update] Failed: ${error.message}`);
  }
};
