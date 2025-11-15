import { Core } from '@strapi/strapi';
import { decodeHTML } from 'entities';

export default async ({ strapi }: { strapi: Core.Strapi }) => {

  try {
    const agents = await strapi.db.query('api::agent.agent').findMany();
    for (const agent of agents) {
        const trimmedName = decodeHTML(agent.name);
  
        if (trimmedName && trimmedName !== agent.name) {
          await strapi.db.query('api::agent.agent').update({
            where: { id: agent.id },
            data: { name: trimmedName },
          });
          strapi.log.info(`Trimmed name for Agent ID ${agent.id}`);
        }
      }
  
    strapi.log.info('Agent names decoded successfully.');
  } catch (error: any) {
    strapi.log.error(`[Agent names update] Failed: ${error.message}`);
  }
};
