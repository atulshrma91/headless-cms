import type { Core } from "@strapi/strapi";
import runMigration from './extensions/migrations/adjust-properties-numeric-columns';
import trimPropertyTitles from './extensions/migrations/trim-property-titles';
import decodeAgentNames from './extensions/migrations/decode-agent-names';
import checkUniquePropertySlugs from './extensions/migrations/check-unique-property-slugs';

export default {
  register({ strapi }: { strapi: Core.Strapi }) {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await runMigration({ strapi });
    await trimPropertyTitles({ strapi });
    await decodeAgentNames({ strapi });
    //await checkUniquePropertySlugs({ strapi });

    const allowedContentTypes = [
      "api::property.property",
      "api::agent.agent",
      "api::property-type.property-type",
      "api::page.page",
      "api::global-page-component.global-page-component"
    ];

    const modifyMediaUrls = (entry: any) => {
      if (Array.isArray(entry)) {
        entry.forEach(modifyMediaUrls);
      } else if (entry && typeof entry === "object") {
        if (entry.url && entry.mime && !/^https?:\/\//i.test(entry.url)) {
          entry.url = `${strapi.config.get("server.url")}${entry.url}`;
        }

        Object.values(entry).forEach((value) => {
          if (Array.isArray(value) || (value && typeof value === "object")) {
            modifyMediaUrls(value);
          }
        });
      }
    };

    strapi.db.lifecycles.subscribe({
      afterFindMany(event) {
        if (allowedContentTypes.includes(event.model.uid)) {
          if (event.result && Array.isArray(event.result)) {
            event.result.forEach((entry) => {
              modifyMediaUrls(entry);
            });
          }
        }
      },

      afterFindOne(event) {
        if (allowedContentTypes.includes(event.model.uid)) {
          if (event.result && typeof event.result === "object") {
            modifyMediaUrls(event.result);
          }
        }
      },
    });
  },
};
