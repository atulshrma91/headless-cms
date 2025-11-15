const redirectRoutes = [
    '/admin/auth/register-admin',
    '/admin/auth/register',
  ];
  
  export default (config, { strapi }) => {
    return async (ctx, next) => {
      if (redirectRoutes.includes(ctx.request.path)) {
        ctx.status = 302;
        ctx.redirect('/admin/auth/login');
        return;
      }
      await next();
    };
  };
  