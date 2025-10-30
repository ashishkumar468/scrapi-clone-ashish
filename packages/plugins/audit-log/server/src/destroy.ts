import type { Core } from '@strapi/strapi';

export default ({ strapi }: { strapi: Core.Strapi }) => {
  // Cleanup logic when Strapi shuts down
  // Cron jobs are automatically stopped by Strapi

  strapi.log.info('Audit Log plugin destroyed');
};
