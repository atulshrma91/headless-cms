import type { Core } from '@strapi/strapi';
import { decodeHTML } from 'entities';

const service = ({ strapi }: { strapi: Core.Strapi }) => ({
  async importXmlData(properties: Record<string, any>[]) {
    try {
      const result = await strapi.db.transaction(async ({ onCommit, onRollback }) => {
        strapi.log.info(`Running XML Import Service...`);
        const savedProperties = [];
        const agentPropertyMap = new Map<number, number[]>();
        const propertyTypeMap = new Map<number, number[]>(); 
        const folder = await strapi.db.query("plugin::upload.folder").findOne({
          where: { name: 'PropertyTypes' },
        });
        const fallbackImage = await strapi.db.query("plugin::upload.file").findOne({
          where: { name: 'fallback.png', folderPath: folder.path },
        });
        const fallbackSmImage = await strapi.db.query("plugin::upload.file").findOne({
          where: { name: 'fallback-sm.png', folderPath: folder.path },
        });

        for (const property of properties) {

          const formatLabel = (name) => {
            const specificCases = {
              'SingleFamily': 'Single-Family',
              'VacantLand': 'Vacant Land',
              'MultiFamily': 'Multi-Family'
            };
          
            if (specificCases[name]) {
              return specificCases[name];
            }
            return name
              .replace(/([a-z])([A-Z])/g, '$1 $2')
              .trim();
          };

          const rawPropertyType = property.property_type?.trim();

          const propertyTypeLabel = ((type) => {
            const normalized = type.replace(/[\s/-]+/gi, '').toLowerCase();
          
            if (normalized.startsWith('singlefamily')) return 'SingleFamily';
          
            const map = {
              'coop': ['coop', 'co-op'],
              'mfd/Mobile': ['mobilemfd', 'mobilemanufactured', 'mfdmobile', 'mobile'],
              'manufactured': ['manufactured', 'manufacturedhome', 'manufacturing'],
              'multiFamily': ['multifamily'],
              'townhouse': ['townhouse', 'townhome'],
            };
          
            for (const [label, variants] of Object.entries(map)) {
              if (variants.includes(normalized)) {
                return label.charAt(0).toUpperCase() + label.slice(1);
              }
            }
            return type;
          })(rawPropertyType || 'SingleFamily');

          const propertyType = await strapi.db.query('api::property-type.property-type').findOne({
            where: { name: propertyTypeLabel }
          }) || await (async () => {
            return await strapi.db.query('api::property-type.property-type').create({
              data: {
                name: propertyTypeLabel,
                label: formatLabel(propertyTypeLabel),
                icon: fallbackImage?.id || null,
                iconSmall: fallbackSmImage?.id || null,
              },
            });
          })();

          const agent = await strapi.db.query('api::agent.agent').findOne({
            where: { email: property.fave_agent_email }
          }) || await (async () => {
            return await strapi.db.query('api::agent.agent').create({
              data: {
                name: decodeHTML(property.fave_agents?.trim()),
                email: property.fave_agent_email,
                image: property.fave_agent_image,
                company: property.fave_agent_company,
                contact_number: property.fave_agent_phone,
                position: property.fave_agent_position ?? 'Realtor ®'
              },
            });
          })();
      
          const sanitizeValue = (value: any) => {
            const MAX_NUMERIC = 99999999.99;
          
            if (value === 0 || value === "0") return 0;
          
            if (typeof value === "string" && value.trim() !== "") {
              const num = parseFloat(value);
              if (isNaN(num)) return null;
          
              const rounded = parseFloat(num.toFixed(2));
              return Math.min(rounded, MAX_NUMERIC);
            }
          
            if (typeof value === "number") {
              const rounded = parseFloat(value.toFixed(2));
              return Math.min(rounded, MAX_NUMERIC);
            }
          
            return null;
          };

          const propertyData = {
            title: property.title.trim(),
            description: property.description,
            price: sanitizeValue(property.fave_property_price),
            size: sanitizeValue(property.fave_property_size),
            size_prefix: property.fave_property_size_prefix,
            bedrooms: sanitizeValue(property.fave_property_bedrooms),
            bathrooms: sanitizeValue(property.fave_property_bathrooms),
            address: property.fave_property_address,
            map_address: property.fave_property_map_address,
            property_type: propertyType ? { connect: [propertyType.id] } : undefined,
            property_status: property.property_status.toUpperCase(),
            city: property.property_city,
            state: property.property_state,
            agent: agent ? { connect: [agent.id] } : undefined,
            slug: property.slug.trim(),
            featured_image: property.featured_image ?? null,
            gallery_images: property.gallery_image_links
              ? property.gallery_image_links.split(',').map((link: string) => link.trim())
              : [],
            area: property.property_area,
            estYear: property.fave_property_year ? new Date(property.fave_property_year, 0, 1).toISOString().split('T')[0]: null,
            importType: 'SHEETS_IMPORT'
          };
          
          let importedProperty: { id: number } | null = null;
          const existingProperty = await strapi.db.query('api::property.property').findOne({
            where: { slug: property.slug.trim() }
          });
          
          if (existingProperty) {
            importedProperty = await strapi.db.query('api::property.property').update({
              where: { id: existingProperty.id },
              data: propertyData,
            });
            savedProperties.push(importedProperty);
          } else {
            importedProperty = await strapi.db.query('api::property.property').create({
              data: propertyData,
            });
            savedProperties.push(importedProperty);
          }
          
          if (agent && importedProperty) {
            if (!agentPropertyMap.has(agent.id)) {
              agentPropertyMap.set(agent.id, []);
            }
            agentPropertyMap.get(agent.id)?.push(importedProperty.id);
          }
        
          if (propertyType && importedProperty) {
            if (!propertyTypeMap.has(propertyType.id)) {
              propertyTypeMap.set(propertyType.id, []);
            }
            propertyTypeMap.get(propertyType.id)?.push(importedProperty.id);
          }
        }

        for (const [agentId, propertyIds] of agentPropertyMap.entries()) {
          await strapi.db.query('api::agent.agent').update({
            where: { id: agentId },
            data: {
              properties: { connect: propertyIds },
            },
          });
        }
        
        for (const [propertyTypeId, propertyIds] of propertyTypeMap.entries()) {
          await strapi.db.query('api::property-type.property-type').update({
            where: { id: propertyTypeId },
            data: {
              properties: { connect: propertyIds },
            },
          });
        }
        
        onCommit(() => {
          strapi.log.info("Transaction committed successfully.");
          strapi.log.info(`Import Service: Successfully imported ${savedProperties.length} properties.`);
        });

        onRollback(() => {
          strapi.log.error("Transaction was rolled back due to an error.");
        });
        
        return `Successfully added ${savedProperties.length} new properties.`;
      });
      return result;
    } catch (error) {
      strapi.log.info(`Import Service Failed: ${error.message}`);
      throw new Error(`Import Service Failed: ${error.message}`); 
    }
  }
});

export default service;
