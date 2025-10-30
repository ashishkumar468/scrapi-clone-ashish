export default [
  {
    method: 'GET',
    path: '/logs',
    handler: 'audit-log.find',
    config: {
      policies: [
        'admin::isAuthenticatedAdmin',
        {
          name: 'admin::hasPermissions',
          config: {
            actions: ['plugin::audit-log.read_audit_logs'],
          },
        },
      ],
    },
  },
  {
    method: 'GET',
    path: '/logs/:id',
    handler: 'audit-log.findOne',
    config: {
      policies: [
        'admin::isAuthenticatedAdmin',
        {
          name: 'admin::hasPermissions',
          config: {
            actions: ['plugin::audit-log.read_audit_logs'],
          },
        },
      ],
    },
  },
  {
    method: 'GET',
    path: '/stats',
    handler: 'audit-log.stats',
    config: {
      policies: [
        'admin::isAuthenticatedAdmin',
        {
          name: 'admin::hasPermissions',
          config: {
            actions: ['plugin::audit-log.read_audit_logs'],
          },
        },
      ],
    },
  },
];
