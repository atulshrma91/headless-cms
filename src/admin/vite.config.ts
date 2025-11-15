import { mergeConfig, type UserConfig } from 'vite';

export default (config: UserConfig) => {
  // Important: always return the modified config
  return mergeConfig(config, {
    resolve: {
      alias: {
        '@': '/src',
      },
    },
    optimizeDeps: {
      exclude: ['properties-import'],
    },
    server: {
      fs: {   
        allow: [
          '/opt/node_modules',
          '/opt/app',
        ],
      }
    },
  });
};
