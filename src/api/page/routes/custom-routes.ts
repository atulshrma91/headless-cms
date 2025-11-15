
export default {
    routes: [
        {
            method: 'GET',
            path: '/pages/title',
            handler: 'api::page.page.findByTitle',
            config: {
                auth: false,
                policies: []
            },
        }
    ]
  }