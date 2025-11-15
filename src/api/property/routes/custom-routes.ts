
export default {
    routes: [
        {
            method: 'GET',
            path: '/properties/slug',
            handler: 'api::property.property.findBySlug',
            config: {
                auth: false,
                policies: []
            },
        }
    ]
  }