import type { Struct, Schema } from '@strapi/strapi';

const auditLogSchema: Schema.ContentType = {
  kind: 'collectionType',
  collectionName: 'audit_logs',
  info: {
    singularName: 'audit-log',
    pluralName: 'audit-logs',
    displayName: 'Audit Log',
    description: 'Audit trail for content changes',
  },
  options: {
    draftAndPublish: false,
    comment: 'Stores audit logs for all content operations',
    // Indexes for efficient querying
    indexes: [
      {
        name: 'audit_logs_content_type_idx',
        columns: ['content_type'],
      },
      {
        name: 'audit_logs_user_id_idx',
        columns: ['user_id'],
      },
      {
        name: 'audit_logs_action_idx',
        columns: ['action'],
      },
      {
        name: 'audit_logs_created_at_idx',
        columns: ['created_at'],
      },
    ],
  },
  pluginOptions: {
    'content-manager': {
      visible: false,
    },
    'content-type-builder': {
      visible: false,
    },
  },
  attributes: {
    action: {
      type: 'enumeration',
      enum: ['create', 'update', 'delete', 'publish', 'unpublish', 'clone'],
      required: true,
    },
    contentType: {
      type: 'string',
      required: true,
    },
    documentId: {
      type: 'string',
      required: false,
    },
    userId: {
      type: 'integer',
      required: false,
    },
    userEmail: {
      type: 'string',
      required: false,
    },
    userName: {
      type: 'string',
      required: false,
    },
    ipAddress: {
      type: 'string',
      required: false,
    },
    userAgent: {
      type: 'text',
      required: false,
    },
    changes: {
      type: 'json',
      required: false,
    },
    payload: {
      type: 'json',
      required: false,
    },
    createdBy: {
      type: 'relation',
      relation: 'oneToOne',
      target: 'admin::user',
    },
  } satisfies Record<string, Schema.Attribute>,
};

export default {
  'audit-log': auditLogSchema,
};
