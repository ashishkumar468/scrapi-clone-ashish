import { factories } from '@strapi/strapi';
import { differenceWith, isEqual, pick } from 'lodash';

interface AuditLogData {
  action: string;
  contentType: string;
  documentId?: string;
  userId?: number;
  userEmail?: string;
  userName?: string;
  ipAddress?: string;
  userAgent?: string;
  beforeData?: any;
  afterData?: any;
  payload?: any;
}

interface QueryFilters {
  contentType?: string;
  userId?: number;
  action?: string;
  createdAt?: {
    $gte?: string;
    $lte?: string;
  };
}

interface PaginationParams {
  page?: number;
  pageSize?: number;
  start?: number;
  limit?: number;
}

interface SortParams {
  [key: string]: 'asc' | 'desc';
}

export default factories.createCoreService('plugin::audit-log.audit-log', ({ strapi }) => ({
  /**
   * Create an audit log entry
   */
  async createLog(data: AuditLogData) {
    try {
      const config = strapi.config.get('plugin::audit-log', {
        enabled: true,
        excludeContentTypes: [],
        enableIpTracking: true,
      });

      // Skip if logging is disabled
      if (!config.enabled) {
        return null;
      }

      // Skip if content type is excluded
      if (config.excludeContentTypes?.includes(data.contentType)) {
        return null;
      }

      // Calculate changes for update/delete actions
      let changes = null;
      if (data.action === 'update' && data.beforeData && data.afterData) {
        changes = this.calculateDiff(data.beforeData, data.afterData);
      } else if (data.action === 'delete' && data.beforeData) {
        changes = { deleted: data.beforeData };
      }

      // Prepare log entry
      const logEntry: any = {
        action: data.action,
        contentType: data.contentType,
        documentId: data.documentId || null,
        userId: data.userId || null,
        userEmail: data.userEmail || null,
        userName: data.userName || null,
        userAgent: data.userAgent || null,
        changes: changes || null,
        payload: data.payload || null,
      };

      // Add IP address only if tracking is enabled
      if (config.enableIpTracking && data.ipAddress) {
        logEntry.ipAddress = data.ipAddress;
      }

      // Add relation to user if available
      if (data.userId) {
        logEntry.createdBy = data.userId;
      }

      // Create the audit log entry
      const result = await strapi.db.query('plugin::audit-log.audit-log').create({
        data: logEntry,
      });

      return result;
    } catch (error) {
      // Log error but don't throw - audit logging should not break the main operation
      strapi.log.error('Failed to create audit log:', error);
      return null;
    }
  },

  /**
   * Calculate field-level differences between before and after states
   */
  calculateDiff(beforeData: any, afterData: any) {
    if (!beforeData || !afterData) {
      return null;
    }

    const diff: any = {
      added: {},
      removed: {},
      updated: {},
    };

    const beforeKeys = Object.keys(beforeData);
    const afterKeys = Object.keys(afterData);

    // Find added fields
    const addedKeys = afterKeys.filter((key) => !beforeKeys.includes(key));
    addedKeys.forEach((key) => {
      diff.added[key] = afterData[key];
    });

    // Find removed fields
    const removedKeys = beforeKeys.filter((key) => !afterKeys.includes(key));
    removedKeys.forEach((key) => {
      diff.removed[key] = beforeData[key];
    });

    // Find updated fields
    const commonKeys = beforeKeys.filter((key) => afterKeys.includes(key));
    commonKeys.forEach((key) => {
      if (!isEqual(beforeData[key], afterData[key])) {
        diff.updated[key] = {
          before: beforeData[key],
          after: afterData[key],
        };
      }
    });

    // Return null if no changes detected
    if (
      Object.keys(diff.added).length === 0 &&
      Object.keys(diff.removed).length === 0 &&
      Object.keys(diff.updated).length === 0
    ) {
      return null;
    }

    return diff;
  },

  /**
   * Find audit logs with filters, pagination, and sorting
   */
  async find(filters: QueryFilters = {}, pagination: PaginationParams = {}, sort: SortParams = {}) {
    try {
      const { page = 1, pageSize = 25, start, limit } = pagination;

      // Build query filters
      const where: any = {};

      if (filters.contentType) {
        where.contentType = filters.contentType;
      }

      if (filters.userId) {
        where.userId = filters.userId;
      }

      if (filters.action) {
        where.action = filters.action;
      }

      if (filters.createdAt) {
        where.createdAt = {};
        if (filters.createdAt.$gte) {
          where.createdAt.$gte = filters.createdAt.$gte;
        }
        if (filters.createdAt.$lte) {
          where.createdAt.$lte = filters.createdAt.$lte;
        }
      }

      // Calculate pagination
      const pageNum = Number(page);
      const pageSizeNum = Number(pageSize);
      const offset = start !== undefined ? Number(start) : (pageNum - 1) * pageSizeNum;
      const limitNum = limit !== undefined ? Number(limit) : pageSizeNum;

      // Build sort order (default: newest first)
      const orderBy = Object.keys(sort).length > 0 ? sort : { createdAt: 'desc' as const };

      // Query with pagination
      const [entries, total] = await Promise.all([
        strapi.db.query('plugin::audit-log.audit-log').findMany({
          where,
          orderBy,
          offset,
          limit: limitNum,
          populate: ['createdBy'],
        }),
        strapi.db.query('plugin::audit-log.audit-log').count({ where }),
      ]);

      // Calculate pagination metadata
      const pageCount = Math.ceil(total / pageSizeNum);

      return {
        data: entries,
        meta: {
          pagination: {
            page: pageNum,
            pageSize: pageSizeNum,
            pageCount,
            total,
          },
        },
      };
    } catch (error) {
      strapi.log.error('Failed to find audit logs:', error);
      throw error;
    }
  },

  /**
   * Find a single audit log by ID
   */
  async findOne(id: number) {
    try {
      return await strapi.db.query('plugin::audit-log.audit-log').findOne({
        where: { id },
        populate: ['createdBy'],
      });
    } catch (error) {
      strapi.log.error('Failed to find audit log:', error);
      throw error;
    }
  },

  /**
   * Delete audit logs older than retention period
   */
  async deleteOldLogs(retentionDays: number) {
    try {
      const expirationDate = new Date();
      expirationDate.setDate(expirationDate.getDate() - retentionDays);

      const deleted = await strapi.db.query('plugin::audit-log.audit-log').deleteMany({
        where: {
          createdAt: {
            $lt: expirationDate.toISOString(),
          },
        },
      });

      strapi.log.info(`Deleted ${deleted.count || 0} old audit logs older than ${retentionDays} days`);

      return deleted;
    } catch (error) {
      strapi.log.error('Failed to delete old audit logs:', error);
      throw error;
    }
  },

  /**
   * Get audit log statistics
   */
  async getStatistics(filters: QueryFilters = {}) {
    try {
      const where: any = {};

      if (filters.contentType) {
        where.contentType = filters.contentType;
      }

      if (filters.userId) {
        where.userId = filters.userId;
      }

      if (filters.createdAt) {
        where.createdAt = filters.createdAt;
      }

      const [total, byAction, byContentType] = await Promise.all([
        // Total count
        strapi.db.query('plugin::audit-log.audit-log').count({ where }),

        // Count by action
        strapi.db.connection('audit_logs')
          .where(where)
          .groupBy('action')
          .count('* as count')
          .select('action'),

        // Count by content type
        strapi.db.connection('audit_logs')
          .where(where)
          .groupBy('contentType')
          .count('* as count')
          .select('contentType')
          .orderBy('count', 'desc')
          .limit(10),
      ]);

      return {
        total,
        byAction: byAction.reduce((acc: any, item: any) => {
          acc[item.action] = Number(item.count);
          return acc;
        }, {}),
        byContentType: byContentType.map((item: any) => ({
          contentType: item.contentType,
          count: Number(item.count),
        })),
      };
    } catch (error) {
      strapi.log.error('Failed to get audit log statistics:', error);
      throw error;
    }
  },
}));
