# Strapi Audit Log Plugin

A comprehensive audit logging plugin for Strapi that automatically tracks all content changes made through the Content API. This plugin captures detailed metadata about create, update, delete, publish, and unpublish operations, providing a complete audit trail for compliance and debugging purposes.

## Features

- **Automatic Logging**: Transparently logs all content operations without manual intervention
- **Comprehensive Metadata**: Captures user, timestamp, content type, action type, and field-level changes
- **Field-Level Diffs**: Tracks exactly what changed in update operations (before/after values)
- **Flexible Filtering**: Query logs by content type, user, action, and date range
- **Pagination & Sorting**: Efficiently browse through large audit logs
- **Role-Based Access Control**: Restricts access to authorized administrators only
- **Configurable**: Enable/disable logging, exclude specific content types, set retention policies
- **Performance Optimized**: Asynchronous logging with database indexing
- **Automatic Cleanup**: Configurable retention policy with daily cleanup cron job

## Architecture Overview

The plugin uses Strapi's **Document Service Middleware** pattern to intercept all content operations at the application layer. This approach provides:

- Access to authenticated user context
- Request metadata (IP address, user agent)
- Ability to filter by API routes
- Field-level change tracking

### How It Works

1. **Middleware Registration**: During bootstrap, the plugin registers a middleware via `strapi.documents.use()`
2. **Pre-Operation Capture**: For updates/deletes, the middleware fetches the current state
3. **Operation Execution**: The actual content operation proceeds normally
4. **Post-Operation Logging**: After successful operation, audit log is created asynchronously
5. **Automatic Cleanup**: Daily cron job removes logs older than retention period

## Installation

### For Development (Monorepo)

The plugin is already included in this monorepo at:

```
/packages/plugins/audit-log/
```

To enable it in a Strapi instance:

1. Add the plugin to your Strapi app's `package.json`:

```json
{
  "dependencies": {
    "@strapi/plugin-audit-log": "workspace:*"
  }
}
```

2. Run `yarn install`

3. Configure the plugin (see Configuration section)

4. Restart Strapi

### For Production (NPM)

Once published to NPM:

```bash
npm install @strapi/plugin-audit-log
# or
yarn add @strapi/plugin-audit-log
```

## Configuration

Create or update `config/plugins.js` (or `config/plugins.ts` for TypeScript):

```javascript
module.exports = ({ env }) => ({
  // ... other plugins
  'audit-log': {
    enabled: true,
    config: {
      // Enable or disable the plugin globally
      enabled: true,

      // Content types to exclude from logging (optional)
      // Example: exclude sensitive content types
      excludeContentTypes: [
        'admin::user',           // Admin users
        'plugin::users-permissions.user',  // Frontend users
      ],

      // Number of days to retain logs (0 = keep forever)
      retentionDays: 90,

      // Whether to capture IP addresses (GDPR consideration)
      enableIpTracking: true,
    },
  },
});
```

### Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `enabled` | Boolean | `true` | Enable/disable audit logging globally |
| `excludeContentTypes` | Array | `[]` | Array of content type UIDs to exclude from logging |
| `retentionDays` | Number | `90` | Days to retain logs (0 = keep forever) |
| `enableIpTracking` | Boolean | `true` | Whether to capture client IP addresses |

## Usage

### Automatic Logging

Once configured, the plugin automatically logs all content operations. No additional code is required.

**Logged Actions:**
- `create` - New content created
- `update` - Existing content modified
- `delete` - Content deleted
- `publish` - Content published
- `unpublish` - Content unpublished
- `clone` - Content duplicated

**What Gets Logged:**
- Only user-created content types (those starting with `api::`)
- Only operations through Content API (`/api/*`) and Content Manager (`/content-manager/*`)
- Excludes content types specified in `excludeContentTypes` config

### API Endpoints

All endpoints require authentication and the `plugin::audit-log.read` permission.

#### 1. Get Audit Logs (Paginated)

```
GET /admin/audit-log/logs
```

**Query Parameters:**

```javascript
{
  // Filters
  filters: {
    contentType: 'api::article.article',  // Filter by content type
    userId: 1,                             // Filter by user ID
    action: 'update',                      // Filter by action type
    createdAt: {
      $gte: '2024-01-01T00:00:00.000Z',   // From date
      $lte: '2024-12-31T23:59:59.999Z'    // To date
    }
  },

  // Pagination
  pagination: {
    page: 1,        // Page number (1-indexed)
    pageSize: 25    // Items per page
  },

  // Sorting
  sort: {
    createdAt: 'desc'  // Sort by createdAt descending
  }
}
```

**Example Request:**

```bash
curl -X GET \
  'http://localhost:1337/admin/audit-log/logs?filters[contentType]=api::article.article&filters[action]=update&pagination[page]=1&pagination[pageSize]=25&sort[createdAt]=desc' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN'
```

**Example Response:**

```json
{
  "data": [
    {
      "id": 123,
      "action": "update",
      "contentType": "api::article.article",
      "documentId": "abc123",
      "userId": 1,
      "userEmail": "admin@example.com",
      "userName": "admin",
      "ipAddress": "192.168.1.1",
      "userAgent": "Mozilla/5.0...",
      "changes": {
        "updated": {
          "title": {
            "before": "Old Title",
            "after": "New Title"
          },
          "publishedAt": {
            "before": null,
            "after": "2024-01-15T10:30:00.000Z"
          }
        },
        "added": {},
        "removed": {}
      },
      "createdAt": "2024-01-15T10:30:15.000Z",
      "createdBy": {
        "id": 1,
        "firstname": "Admin",
        "lastname": "User",
        "email": "admin@example.com"
      }
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "pageSize": 25,
      "pageCount": 10,
      "total": 250
    }
  }
}
```

#### 2. Get Single Audit Log

```
GET /admin/audit-log/logs/:id
```

**Example Request:**

```bash
curl -X GET \
  'http://localhost:1337/admin/audit-log/logs/123' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN'
```

**Example Response:**

```json
{
  "data": {
    "id": 123,
    "action": "create",
    "contentType": "api::article.article",
    "documentId": "xyz789",
    "userId": 2,
    "userEmail": "editor@example.com",
    "payload": {
      "title": "New Article",
      "content": "Article content...",
      "publishedAt": null
    },
    "createdAt": "2024-01-15T14:20:00.000Z"
  }
}
```

#### 3. Get Statistics

```
GET /admin/audit-log/stats
```

Requires `plugin::audit-log.stats` permission.

**Query Parameters:**

```javascript
{
  filters: {
    contentType: 'api::article.article',  // Optional
    userId: 1,                             // Optional
    createdAt: {
      $gte: '2024-01-01T00:00:00.000Z',
      $lte: '2024-12-31T23:59:59.999Z'
    }
  }
}
```

**Example Response:**

```json
{
  "data": {
    "total": 1523,
    "byAction": {
      "create": 450,
      "update": 892,
      "delete": 103,
      "publish": 78
    },
    "byContentType": [
      {
        "contentType": "api::article.article",
        "count": 856
      },
      {
        "contentType": "api::page.page",
        "count": 423
      },
      {
        "contentType": "api::product.product",
        "count": 244
      }
    ]
  }
}
```

## Permissions

The plugin registers two permissions:

1. **Read audit logs** (`plugin::audit-log.read`)
   - View audit log entries
   - Access to `/logs` and `/logs/:id` endpoints

2. **Access audit log statistics** (`plugin::audit-log.stats`)
   - View aggregated statistics
   - Access to `/stats` endpoint

### Granting Permissions

1. Navigate to **Settings** > **Administration Panel** > **Roles**
2. Select a role (e.g., "Editor" or "Super Admin")
3. Scroll to the **Plugins** section
4. Find **Audit Log** and check the desired permissions
5. Save

## Database Schema

The plugin creates a `strapi_audit_logs` table with the following schema:

| Column | Type | Description |
|--------|------|-------------|
| `id` | Integer | Primary key |
| `action` | Enum | Action type (create, update, delete, etc.) |
| `contentType` | String | Content type UID (e.g., "api::article.article") |
| `documentId` | String | Document ID of the affected record |
| `userId` | Integer | ID of the user who performed the action |
| `userEmail` | String | Email of the user |
| `userName` | String | Username or display name |
| `ipAddress` | String | Client IP address |
| `userAgent` | Text | Browser/client user agent |
| `changes` | JSON | Field-level changes (for updates) |
| `payload` | JSON | Full payload (for creates) |
| `createdAt` | DateTime | When the log was created |
| `createdBy` | Relation | Relation to admin user |

**Indexes:**
- `contentType` - For filtering by content type
- `userId` - For filtering by user
- `action` - For filtering by action
- `createdAt` - For date range queries and sorting

## Change Tracking

### Create Operations

For `create` actions, the plugin stores the complete payload in the `payload` field:

```json
{
  "action": "create",
  "payload": {
    "title": "New Article",
    "content": "Content here...",
    "author": 1
  }
}
```

### Update Operations

For `update` actions, the plugin calculates field-level differences and stores them in the `changes` field:

```json
{
  "action": "update",
  "changes": {
    "updated": {
      "title": {
        "before": "Old Title",
        "after": "New Title"
      }
    },
    "added": {
      "tags": ["javascript", "strapi"]
    },
    "removed": {
      "draft": true
    }
  }
}
```

### Delete Operations

For `delete` actions, the plugin stores a snapshot of the deleted record:

```json
{
  "action": "delete",
  "changes": {
    "deleted": {
      "id": 123,
      "title": "Deleted Article",
      "content": "..."
    }
  }
}
```

## Performance Considerations

### Asynchronous Logging

Audit logging is performed asynchronously using `setImmediate()`, ensuring that:
- Content operations are not blocked
- Response times remain fast
- Logging failures don't break the main operation

### Database Indexing

The plugin automatically creates indexes on frequently queried columns:
- `contentType`, `userId`, `action`, `createdAt`

This ensures fast filtering and sorting even with millions of log entries.

### Retention Policy

The automatic cleanup cron job prevents the audit log table from growing indefinitely:
- Runs daily at 2:00 AM
- Deletes logs older than `retentionDays` (default: 90 days)
- Configurable via plugin settings

### Query Optimization

For large datasets:
- Use specific filters to reduce result set
- Implement pagination (default: 25 items per page)
- Use date range filters for time-based queries

## Security & Privacy

### Authentication & Authorization

- All endpoints require authentication via JWT token
- Role-based access control (RBAC) via Strapi permissions
- Only users with explicit permissions can access logs

### IP Address Tracking

IP address logging can be disabled for GDPR compliance:

```javascript
'audit-log': {
  config: {
    enableIpTracking: false  // Disable IP tracking
  }
}
```

### Sensitive Data

To prevent logging sensitive content types:

```javascript
'audit-log': {
  config: {
    excludeContentTypes: [
      'plugin::users-permissions.user',
      'api::payment.payment',
      'api::sensitive-data.sensitive-data'
    ]
  }
}
```

## Troubleshooting

### Logs Not Being Created

1. **Check if plugin is enabled:**
   ```javascript
   // config/plugins.js
   'audit-log': {
     enabled: true,
     config: {
       enabled: true  // Make sure this is true
     }
   }
   ```

2. **Check content type is not excluded:**
   ```javascript
   excludeContentTypes: []  // Should not include your content type
   ```

3. **Check user is authenticated:**
   - Logs require authenticated requests
   - Anonymous operations won't be logged

4. **Check Strapi logs:**
   ```bash
   # Look for errors in console
   npm run develop
   ```

### Permission Issues

If you get "Forbidden" errors:

1. Go to Settings > Roles
2. Select the role
3. Enable `plugin::audit-log.read` permission
4. Save and refresh

### Performance Issues

If queries are slow:

1. **Add database indexes:**
   ```sql
   CREATE INDEX idx_audit_logs_content_type ON strapi_audit_logs(contentType);
   CREATE INDEX idx_audit_logs_created_at ON strapi_audit_logs(createdAt);
   ```

2. **Reduce retention period:**
   ```javascript
   retentionDays: 30  // Keep only 30 days
   ```

3. **Use specific filters:**
   ```javascript
   // Instead of fetching all logs
   filters: {
     contentType: 'api::article.article',
     createdAt: { $gte: '2024-01-01' }
   }
   ```

## Development

### Building the Plugin

```bash
cd packages/plugins/audit-log
yarn build
```

### Running Tests

```bash
yarn test:unit
```

### Linting

```bash
yarn lint
```

## Example Use Cases

### Compliance & Audit Trails

Track who changed what and when for regulatory compliance (HIPAA, GDPR, SOC2):

```bash
# Get all changes to patient records by a specific user
GET /admin/audit-log/logs?filters[contentType]=api::patient.patient&filters[userId]=5
```

### Debugging Content Issues

Find out who deleted or modified content:

```bash
# Find all delete operations in the last 24 hours
GET /admin/audit-log/logs?filters[action]=delete&filters[createdAt][$gte]=2024-01-15T00:00:00Z
```

### User Activity Monitoring

Track user activity for security purposes:

```bash
# Get all actions by a specific user
GET /admin/audit-log/logs?filters[userId]=3&sort[createdAt]=desc
```

### Content Recovery

Use audit logs to recover deleted or modified content:

```bash
# Get the delete log to see what was removed
GET /admin/audit-log/logs/:id

# Response includes the deleted data in changes.deleted
{
  "changes": {
    "deleted": {
      "title": "Important Article",
      "content": "Can be restored from here..."
    }
  }
}
```

## License

See the [LICENSE](../../LICENSE) file for licensing information.

## Support

For issues, questions, or contributions:

- GitHub Issues: https://github.com/strapi/strapi/issues
- Documentation: https://docs.strapi.io
- Community: https://strapi.io/community

## Contributors

- [Your Name](https://github.com/yourusername)

## Related Resources

- [Strapi Documentation](https://docs.strapi.io)
- [Strapi Plugin Development](https://docs.strapi.io/dev-docs/plugins-development)
- [Document Service API](https://docs.strapi.io/dev-docs/api/document-service)
