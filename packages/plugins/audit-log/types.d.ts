/**
 * Type definitions for @strapi/plugin-audit-log
 *
 * This file provides TypeScript type definitions for the Audit Log plugin.
 * It can be used by developers to get type safety and autocomplete.
 */

import type { Core } from '@strapi/strapi';

declare module '@strapi/strapi' {
  export module Shared {
    export interface Plugins {
      'audit-log': {
        services: {
          'audit-log': AuditLogService;
        };
        controllers: {
          'audit-log': AuditLogController;
        };
        contentTypes: {
          'audit-log': AuditLogContentType;
        };
      };
    }
  }
}

/**
 * Configuration options for the Audit Log plugin
 */
export interface AuditLogConfig {
  /**
   * Enable or disable audit logging globally
   * @default true
   */
  enabled?: boolean;

  /**
   * Array of content type UIDs to exclude from logging
   * @default []
   * @example ['admin::user', 'plugin::users-permissions.user']
   */
  excludeContentTypes?: string[];

  /**
   * Number of days to retain audit logs (0 = keep forever)
   * @default 90
   */
  retentionDays?: number;

  /**
   * Whether to capture client IP addresses
   * @default true
   */
  enableIpTracking?: boolean;
}

/**
 * Audit log entry action types
 */
export type AuditLogAction = 'create' | 'update' | 'delete' | 'publish' | 'unpublish' | 'clone';

/**
 * Audit log entry data structure
 */
export interface AuditLogEntry {
  id: number;
  action: AuditLogAction;
  contentType: string;
  documentId?: string | null;
  userId?: number | null;
  userEmail?: string | null;
  userName?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  changes?: AuditLogChanges | null;
  payload?: Record<string, any> | null;
  createdAt: string;
  createdBy?: {
    id: number;
    firstname?: string;
    lastname?: string;
    email?: string;
  } | null;
}

/**
 * Field-level changes for update/delete operations
 */
export interface AuditLogChanges {
  /**
   * Fields that were added
   */
  added?: Record<string, any>;

  /**
   * Fields that were removed
   */
  removed?: Record<string, any>;

  /**
   * Fields that were updated (with before/after values)
   */
  updated?: Record<string, {
    before: any;
    after: any;
  }>;

  /**
   * Snapshot of deleted record (for delete operations)
   */
  deleted?: Record<string, any>;
}

/**
 * Query filters for audit log queries
 */
export interface AuditLogFilters {
  /**
   * Filter by content type UID
   * @example 'api::article.article'
   */
  contentType?: string;

  /**
   * Filter by user ID
   */
  userId?: number;

  /**
   * Filter by action type
   */
  action?: AuditLogAction;

  /**
   * Filter by date range
   */
  createdAt?: {
    $gte?: string;
    $lte?: string;
  };
}

/**
 * Pagination parameters
 */
export interface PaginationParams {
  /**
   * Page number (1-indexed)
   * @default 1
   */
  page?: number;

  /**
   * Number of items per page
   * @default 25
   */
  pageSize?: number;

  /**
   * Starting offset (alternative to page)
   */
  start?: number;

  /**
   * Limit (alternative to pageSize)
   */
  limit?: number;
}

/**
 * Sort parameters
 */
export interface SortParams {
  [key: string]: 'asc' | 'desc';
}

/**
 * API response with pagination metadata
 */
export interface AuditLogResponse {
  data: AuditLogEntry[];
  meta: {
    pagination: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}

/**
 * Statistics response
 */
export interface AuditLogStats {
  total: number;
  byAction: Record<AuditLogAction, number>;
  byContentType: Array<{
    contentType: string;
    count: number;
  }>;
}

/**
 * Data for creating an audit log entry
 */
export interface CreateAuditLogData {
  action: AuditLogAction;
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

/**
 * Audit Log Service Interface
 */
export interface AuditLogService {
  /**
   * Create an audit log entry
   */
  createLog(data: CreateAuditLogData): Promise<AuditLogEntry | null>;

  /**
   * Calculate field-level differences between before and after states
   */
  calculateDiff(beforeData: any, afterData: any): AuditLogChanges | null;

  /**
   * Find audit logs with filters, pagination, and sorting
   */
  find(
    filters?: AuditLogFilters,
    pagination?: PaginationParams,
    sort?: SortParams
  ): Promise<AuditLogResponse>;

  /**
   * Find a single audit log by ID
   */
  findOne(id: number): Promise<AuditLogEntry | null>;

  /**
   * Delete audit logs older than retention period
   */
  deleteOldLogs(retentionDays: number): Promise<{ count?: number }>;

  /**
   * Get audit log statistics
   */
  getStatistics(filters?: AuditLogFilters): Promise<AuditLogStats>;
}

/**
 * Audit Log Controller Interface
 */
export interface AuditLogController {
  /**
   * Find audit logs with filters and pagination
   * GET /admin/audit-log/logs
   */
  find(ctx: any): Promise<void>;

  /**
   * Find one audit log by ID
   * GET /admin/audit-log/logs/:id
   */
  findOne(ctx: any): Promise<void>;

  /**
   * Get audit log statistics
   * GET /admin/audit-log/stats
   */
  stats(ctx: any): Promise<void>;
}

/**
 * Audit Log Content Type Interface
 */
export interface AuditLogContentType {
  kind: 'collectionType';
  collectionName: 'strapi_audit_logs';
  info: {
    singularName: 'audit-log';
    pluralName: 'audit-logs';
    displayName: 'Audit Log';
    description: string;
  };
  attributes: {
    action: { type: 'enumeration'; enum: AuditLogAction[] };
    contentType: { type: 'string' };
    documentId: { type: 'string' };
    userId: { type: 'integer' };
    userEmail: { type: 'string' };
    userName: { type: 'string' };
    ipAddress: { type: 'string' };
    userAgent: { type: 'text' };
    changes: { type: 'json' };
    payload: { type: 'json' };
    createdBy: { type: 'relation'; relation: 'oneToOne'; target: 'admin::user' };
  };
}

/**
 * Plugin permissions
 */
export type AuditLogPermission = 'plugin::audit-log.read' | 'plugin::audit-log.stats';

/**
 * Helper function types for accessing the plugin
 */
declare module '@strapi/strapi' {
  export interface Strapi {
    plugin(name: 'audit-log'): {
      service(name: 'audit-log'): AuditLogService;
      controller(name: 'audit-log'): AuditLogController;
    };
  }
}

/**
 * Example usage:
 *
 * ```typescript
 * // In your Strapi code
 * const auditLogService = strapi.plugin('audit-log').service('audit-log');
 *
 * // Create a log entry
 * await auditLogService.createLog({
 *   action: 'update',
 *   contentType: 'api::article.article',
 *   documentId: 'abc123',
 *   userId: 1,
 *   beforeData: { title: 'Old' },
 *   afterData: { title: 'New' }
 * });
 *
 * // Query logs
 * const logs = await auditLogService.find(
 *   { contentType: 'api::article.article', action: 'update' },
 *   { page: 1, pageSize: 25 },
 *   { createdAt: 'desc' }
 * );
 *
 * // Get statistics
 * const stats = await auditLogService.getStatistics({
 *   createdAt: { $gte: '2024-01-01' }
 * });
 * ```
 */
