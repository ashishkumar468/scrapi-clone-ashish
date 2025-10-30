import type { Core } from '@strapi/strapi';

export default async ({ strapi }: { strapi: Core.Strapi }) => {
  // Register permissions
  const actions = [
    {
      section: 'plugins',
      displayName: 'Read audit logs',
      uid: 'read_audit_logs',
      pluginName: 'audit-log',
    },
  ];

  await strapi.service('admin::permission').actionProvider.registerMany(actions);

  // Get plugin configuration
  const config = strapi.config.get('plugin::audit-log', {
    enabled: true,
    excludeContentTypes: [],
    enableIpTracking: true,
    retentionDays: 90,
  });

  // Skip middleware registration if plugin is disabled
  if (!config.enabled) {
    strapi.log.info('Audit Log plugin is disabled');
    return;
  }

  // Register document service middleware for audit logging
  strapi.documents.use(async (context, next) => {
    // Get request context for user and request metadata
    const requestCtx = strapi.requestContext.get();
    const user = requestCtx?.state?.user;
    const request = requestCtx?.request;

    // Only log operations from Content API and Content Manager
    const shouldLog =
      request?.url?.startsWith('/api/') ||
      request?.url?.startsWith('/content-manager/');

    // Only log user-created content types (api::)
    const isUserContent = context.contentType?.uid?.startsWith('api::');

    // Filter actions we want to log
    const loggableActions = ['create', 'update', 'delete', 'publish', 'unpublish', 'clone'];
    const isLoggableAction = loggableActions.includes(context.action);

    // Skip if conditions are not met
    if (!shouldLog || !isUserContent || !isLoggableAction) {
      return next();
    }

    // Capture "before" state for updates and deletes
    let beforeData = null;
    if ((context.action === 'update' || context.action === 'delete') && context.params?.documentId) {
      try {
        beforeData = await strapi.documents(context.contentType.uid).findOne({
          documentId: context.params.documentId,
          locale: context.params.locale,
          status: context.params.status,
        });
      } catch (error) {
        // If we can't fetch the before state, continue anyway
        strapi.log.warn('Could not fetch before state for audit log:', error);
      }
    }

    // Execute the actual operation
    const result = await next();

    // Log the operation after it succeeds
    try {
      // Determine document ID based on action
      const documentId =
        context.action === 'create'
          ? result?.documentId
          : context.params?.documentId;

      // Prepare audit log data
      const auditLogData: any = {
        action: context.action,
        contentType: context.contentType.uid,
        documentId,
        userId: user?.id || null,
        userEmail: user?.email || null,
        userName: user?.username || user?.firstname || null,
        ipAddress: request?.ip || request?.socket?.remoteAddress || null,
        userAgent: request?.headers?.['user-agent'] || null,
        beforeData,
        afterData: result,
      };

      // For create actions, store the full payload
      if (context.action === 'create') {
        auditLogData.payload = context.params?.data;
      }

      // Create audit log entry asynchronously (don't block the response)
      setImmediate(async () => {
        try {
          await strapi.plugin('audit-log').service('audit-log').createLog(auditLogData);
        } catch (error) {
          // Silently fail - audit logging should not break the main operation
          strapi.log.error('Failed to create audit log entry:', error);
        }
      });
    } catch (error) {
      // Log error but don't throw - audit logging should not break the main operation
      strapi.log.error('Error in audit log middleware:', error);
    }

    return result;
  });

  // Setup cron job for cleaning old logs
  if (config.retentionDays > 0) {
    strapi.cron.add({
      auditLogCleanup: {
        task: async ({ strapi }: { strapi: Core.Strapi }) => {
          try {
            await strapi.plugin('audit-log').service('audit-log').deleteOldLogs(config.retentionDays);
          } catch (error) {
            strapi.log.error('Failed to run audit log cleanup:', error);
          }
        },
        options: {
          rule: '0 2 * * *', // Run at 2 AM every day
        },
      },
    });

    strapi.log.info(`Audit Log: Retention policy set to ${config.retentionDays} days`);
  }

  strapi.log.info('Audit Log plugin initialized successfully');
};
