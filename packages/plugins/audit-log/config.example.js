/**
 * Audit Log Plugin Configuration Example
 *
 * Place this configuration in your Strapi project's config/plugins.js file
 */

module.exports = ({ env }) => ({
  // ... other plugin configurations

  /**
   * Audit Log Plugin Configuration
   */
  'audit-log': {
    // Enable or disable the plugin
    enabled: true,

    config: {
      /**
       * Enable/disable audit logging globally
       * @type {boolean}
       * @default true
       */
      enabled: true,

      /**
       * Array of content type UIDs to exclude from logging
       * Useful for excluding sensitive or high-volume content types
       *
       * @type {string[]}
       * @default []
       *
       * Examples:
       * - 'admin::user' - Admin users
       * - 'plugin::users-permissions.user' - Frontend users
       * - 'api::payment.payment' - Payment records
       */
      excludeContentTypes: [
        // Uncomment to exclude admin users
        // 'admin::user',

        // Uncomment to exclude frontend users
        // 'plugin::users-permissions.user',

        // Add your custom exclusions here
      ],

      /**
       * Number of days to retain audit logs
       * Set to 0 to keep logs forever (not recommended)
       *
       * @type {number}
       * @default 90
       *
       * Examples:
       * - 30: Keep logs for 30 days (short-term)
       * - 90: Keep logs for 90 days (medium-term, recommended)
       * - 365: Keep logs for 1 year (long-term compliance)
       * - 0: Keep forever (not recommended, will grow indefinitely)
       */
      retentionDays: 90,

      /**
       * Whether to capture client IP addresses
       * Disable for GDPR/privacy compliance if needed
       *
       * @type {boolean}
       * @default true
       *
       * Note: Disabling this will prevent IP-based tracking
       * but may be required in certain jurisdictions
       */
      enableIpTracking: true,
    },
  },

  // ... other plugin configurations
});

/**
 * PRODUCTION CONFIGURATION EXAMPLE
 *
 * For production environments with strict compliance:
 */
/*
module.exports = ({ env }) => ({
  'audit-log': {
    enabled: true,
    config: {
      enabled: true,
      excludeContentTypes: [
        'admin::user',
        'plugin::users-permissions.user',
        'api::payment.payment',
        'api::medical-record.medical-record',
      ],
      retentionDays: 365, // 1 year for compliance
      enableIpTracking: false, // GDPR compliance
    },
  },
});
*/

/**
 * DEVELOPMENT CONFIGURATION EXAMPLE
 *
 * For development environments with verbose logging:
 */
/*
module.exports = ({ env }) => ({
  'audit-log': {
    enabled: true,
    config: {
      enabled: true,
      excludeContentTypes: [],
      retentionDays: 30, // Short retention for dev
      enableIpTracking: true,
    },
  },
});
*/

/**
 * DISABLED CONFIGURATION EXAMPLE
 *
 * To completely disable audit logging:
 */
/*
module.exports = ({ env }) => ({
  'audit-log': {
    enabled: false,
  },
});
*/

/**
 * ENVIRONMENT-BASED CONFIGURATION EXAMPLE
 *
 * Different settings per environment:
 */
/*
module.exports = ({ env }) => ({
  'audit-log': {
    enabled: true,
    config: {
      enabled: env('AUDIT_LOG_ENABLED', true),
      excludeContentTypes: env.array('AUDIT_LOG_EXCLUDE_TYPES', []),
      retentionDays: env.int('AUDIT_LOG_RETENTION_DAYS', 90),
      enableIpTracking: env.bool('AUDIT_LOG_ENABLE_IP_TRACKING', true),
    },
  },
});
*/

/**
 * PERMISSIONS SETUP
 *
 * After enabling the plugin, grant permissions to roles:
 *
 * 1. Navigate to Settings > Administration Panel > Roles
 * 2. Select a role (e.g., "Editor" or "Super Admin")
 * 3. Scroll to Plugins > Audit Log
 * 4. Check the permissions:
 *    - "Read audit logs" - View audit log entries
 *    - "Access audit log statistics" - View statistics
 * 5. Save
 *
 * The following permissions are available:
 * - plugin::audit-log.read - View logs and individual entries
 * - plugin::audit-log.stats - View aggregated statistics
 */
