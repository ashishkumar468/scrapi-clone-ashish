import { factories } from '@strapi/strapi';

export default factories.createCoreController('plugin::audit-log.audit-log', ({ strapi }) => ({
  /**
   * Find audit logs with filters and pagination
   * GET /audit-log/logs
   */
  async find(ctx) {
    try {
      // Extract query parameters
      const { filters = {}, pagination = {}, sort = {} } = ctx.query;

      // Parse filters
      const parsedFilters: any = {};

      if (filters.contentType) {
        parsedFilters.contentType = filters.contentType;
      }

      if (filters.userId) {
        parsedFilters.userId = Number(filters.userId);
      }

      if (filters.action) {
        parsedFilters.action = filters.action;
      }

      // Parse date range filters
      if (filters.createdAt) {
        parsedFilters.createdAt = {};
        if (filters.createdAt.$gte) {
          parsedFilters.createdAt.$gte = filters.createdAt.$gte;
        }
        if (filters.createdAt.$lte) {
          parsedFilters.createdAt.$lte = filters.createdAt.$lte;
        }
      }

      // Parse pagination
      const parsedPagination = {
        page: pagination.page ? Number(pagination.page) : 1,
        pageSize: pagination.pageSize ? Number(pagination.pageSize) : 25,
        start: pagination.start !== undefined ? Number(pagination.start) : undefined,
        limit: pagination.limit !== undefined ? Number(pagination.limit) : undefined,
      };

      // Parse sort
      const parsedSort: any = {};
      if (sort) {
        Object.keys(sort).forEach((key) => {
          parsedSort[key] = sort[key];
        });
      }

      // Get audit logs
      const result = await strapi
        .plugin('audit-log')
        .service('audit-log')
        .find(parsedFilters, parsedPagination, parsedSort);

      ctx.body = result;
    } catch (error) {
      strapi.log.error('Error fetching audit logs:', error);
      ctx.throw(500, 'Failed to fetch audit logs');
    }
  },

  /**
   * Find one audit log by ID
   * GET /audit-log/logs/:id
   */
  async findOne(ctx) {
    try {
      const { id } = ctx.params;

      const log = await strapi.plugin('audit-log').service('audit-log').findOne(Number(id));

      if (!log) {
        return ctx.notFound('Audit log not found');
      }

      ctx.body = { data: log };
    } catch (error) {
      strapi.log.error('Error fetching audit log:', error);
      ctx.throw(500, 'Failed to fetch audit log');
    }
  },

  /**
   * Get audit log statistics
   * GET /audit-log/stats
   */
  async stats(ctx) {
    try {
      // Extract filters from query
      const { filters = {} } = ctx.query;

      const parsedFilters: any = {};

      if (filters.contentType) {
        parsedFilters.contentType = filters.contentType;
      }

      if (filters.userId) {
        parsedFilters.userId = Number(filters.userId);
      }

      // Parse date range filters
      if (filters.createdAt) {
        parsedFilters.createdAt = {};
        if (filters.createdAt.$gte) {
          parsedFilters.createdAt.$gte = filters.createdAt.$gte;
        }
        if (filters.createdAt.$lte) {
          parsedFilters.createdAt.$lte = filters.createdAt.$lte;
        }
      }

      const stats = await strapi
        .plugin('audit-log')
        .service('audit-log')
        .getStatistics(parsedFilters);

      ctx.body = { data: stats };
    } catch (error) {
      strapi.log.error('Error fetching audit log statistics:', error);
      ctx.throw(500, 'Failed to fetch audit log statistics');
    }
  },
}));
