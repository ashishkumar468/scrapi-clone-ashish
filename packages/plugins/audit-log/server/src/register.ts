import type { Core } from '@strapi/strapi';

export default ({ strapi }: { strapi: Core.Strapi }) => {
  // Register plugin is called during Strapi initialization
  // Content types, services, controllers are auto-loaded by Strapi
  // This is just a placeholder for any additional registration logic

  strapi.log.info('Audit Log plugin registered');
};
