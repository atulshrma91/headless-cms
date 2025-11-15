export default [
  {
    method: 'POST',
    path: '/import',
    handler: 'controller.index',
    config: {
      auth: {scope: ['admin', 'editor']},
      policies: [],
    },
  },
];

