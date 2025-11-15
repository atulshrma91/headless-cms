import { Core } from '@strapi/strapi';

export default async ({ strapi }: { strapi: Core.Strapi }) => {
  const tableName = 'properties';
  const columns = ['price', 'size', 'bathrooms', 'bedrooms'];

  const desiredPrecision = 20;
  const desiredScale = 6;

  const columnsToUpdate: string[] = [];

  for (const column of columns) {
    const result = await strapi.db.connection
      .select('numeric_precision', 'numeric_scale')
      .from('information_schema.columns')
      .where({ table_name: tableName, column_name: column })
      .first();

    if (
      !result ||
      result.numeric_precision !== desiredPrecision ||
      result.numeric_scale !== desiredScale
    ) {
      columnsToUpdate.push(column);
    }
  }

  if (columnsToUpdate.length === 0) {
    strapi.log.info('[Migration] All numeric columns already set. Skipping.');
    return;
  }

  const alterClauses = columnsToUpdate.map(
    (col) =>
      `ALTER COLUMN "${col}" TYPE NUMERIC(${desiredPrecision},${desiredScale})`
  );

  const alterQuery = `ALTER TABLE "${tableName}" ${alterClauses.join(', ')};`;

  try {
    await strapi.db.connection.raw(alterQuery);
    strapi.log.info(`[Migration] Updated columns: ${columnsToUpdate.join(', ')}`);
  } catch (error: any) {
    strapi.log.error(`[Migration] Failed: ${error.message}`);
  }
};
