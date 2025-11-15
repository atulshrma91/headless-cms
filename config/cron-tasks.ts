export default {
    removeAgentsJob: {
      task: async ({ strapi }) => {
        try {
          const agents = await strapi.db.query('api::agent.agent').findMany({
            where: {
              properties: {
                id: {
                  $null: true,
                },
              },
            },
            populate: {
              image_upload: true,
            },
          });
          if(agents){
            for (const agent of agents) {
              const image = agent.image_upload;
            
              if (image && image.id) {
                await strapi.plugins.upload.services.upload.remove(image);
              }
              await strapi.db.query('api::agent.agent').delete({
                where: { id: agent.id },
              });
            }
          }
        } catch (error) {
          console.error("Error in rem Agents Cron:", error);
        }
      },
      options: {
        rule: '0 0 * * *', // Runs at 12:00 AM (midnight) UTC every day
        tz: "UTC",
      },
    },
  };
  