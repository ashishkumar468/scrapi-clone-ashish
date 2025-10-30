# Quick Start Guide - Audit Log Plugin

Get up and running with the Audit Log plugin in 5 minutes.

## Step 1: Install the Plugin

### For Development (Monorepo)

If you're working within the Strapi monorepo:

```bash
# Navigate to your Strapi application
cd path/to/your/strapi/app

# Add the plugin to package.json dependencies
yarn add @strapi/plugin-audit-log@workspace:*

# Install
yarn install
```

### For Production (External Project)

```bash
npm install @strapi/plugin-audit-log
# or
yarn add @strapi/plugin-audit-log
```

## Step 2: Configure the Plugin

Create or edit `config/plugins.js` (or `config/plugins.ts` for TypeScript):

```javascript
// config/plugins.js
module.exports = ({ env }) => ({
  // ... other plugins

  'audit-log': {
    enabled: true,
    config: {
      enabled: true,
      excludeContentTypes: [], // Optional: exclude sensitive content types
      retentionDays: 90,        // Keep logs for 90 days
      enableIpTracking: true,   // Track IP addresses
    },
  },

  // ... other plugins
});
```

**Quick config for testing:**

```javascript
// Minimal configuration
module.exports = {
  'audit-log': {
    enabled: true,
  },
};
```

## Step 3: Start Strapi

```bash
npm run develop
# or
yarn develop
```

You should see in the console:
```
[audit-log] Audit Log plugin registered
[audit-log] Audit Log plugin initialized successfully
[audit-log] Retention policy set to 90 days
```

## Step 4: Grant Permissions

1. Open Strapi Admin Panel: `http://localhost:1337/admin`
2. Go to **Settings** → **Administration Panel** → **Roles**
3. Select a role (e.g., "Super Admin")
4. Scroll to **Plugins** section
5. Find **Audit Log** and check:
   - ✅ **Read audit logs**
   - ✅ **Access audit log statistics**
6. Click **Save**

## Step 5: Test It Out

### Create Some Content

1. Go to **Content Manager**
2. Create, update, or delete any content (e.g., an article)
3. The plugin will automatically log these actions

### View Audit Logs

**Using API (Recommended for testing):**

```bash
# Get your JWT token from the browser (Developer Tools > Application > Cookies)
TOKEN="your-jwt-token-here"

# Get all audit logs
curl -X GET "http://localhost:1337/admin/audit-log/logs" \
  -H "Authorization: Bearer $TOKEN"

# Filter by content type
curl -X GET "http://localhost:1337/admin/audit-log/logs?filters[contentType]=api::article.article" \
  -H "Authorization: Bearer $TOKEN"

# Get statistics
curl -X GET "http://localhost:1337/admin/audit-log/stats" \
  -H "Authorization: Bearer $TOKEN"
```

**Using JavaScript (Postman/Insomnia):**

```javascript
// GET /admin/audit-log/logs
const response = await fetch('http://localhost:1337/admin/audit-log/logs', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const data = await response.json();
console.log(data);
```

## Example Response

```json
{
  "data": [
    {
      "id": 1,
      "action": "create",
      "contentType": "api::article.article",
      "documentId": "xyz123",
      "userId": 1,
      "userEmail": "admin@example.com",
      "userName": "admin",
      "ipAddress": "::1",
      "userAgent": "Mozilla/5.0...",
      "payload": {
        "title": "My First Article",
        "content": "This is the content..."
      },
      "createdAt": "2024-01-15T10:30:00.000Z",
      "createdBy": {
        "id": 1,
        "firstname": "Admin",
        "email": "admin@example.com"
      }
    },
    {
      "id": 2,
      "action": "update",
      "contentType": "api::article.article",
      "documentId": "xyz123",
      "userId": 1,
      "userEmail": "admin@example.com",
      "changes": {
        "updated": {
          "title": {
            "before": "My First Article",
            "after": "My Updated Article"
          }
        }
      },
      "createdAt": "2024-01-15T10:35:00.000Z"
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "pageSize": 25,
      "pageCount": 1,
      "total": 2
    }
  }
}
```

## Common Use Cases

### 1. Track Who Changed What

```bash
# Get all changes to a specific content type
curl "http://localhost:1337/admin/audit-log/logs?filters[contentType]=api::article.article"
```

### 2. Monitor User Activity

```bash
# Get all actions by a specific user
curl "http://localhost:1337/admin/audit-log/logs?filters[userId]=5"
```

### 3. Find Recent Deletes

```bash
# Get all delete operations in the last 24 hours
curl "http://localhost:1337/admin/audit-log/logs?filters[action]=delete&filters[createdAt][\$gte]=2024-01-15T00:00:00Z"
```

### 4. Review Changes Over Time

```bash
# Get logs from a specific date range
curl "http://localhost:1337/admin/audit-log/logs?filters[createdAt][\$gte]=2024-01-01&filters[createdAt][\$lte]=2024-01-31"
```

### 5. Get Activity Statistics

```bash
# Get aggregated statistics
curl "http://localhost:1337/admin/audit-log/stats"
```

**Response:**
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
      }
    ]
  }
}
```

## Advanced Configuration

### Exclude Sensitive Content Types

```javascript
// config/plugins.js
module.exports = {
  'audit-log': {
    enabled: true,
    config: {
      excludeContentTypes: [
        'admin::user',                       // Admin users
        'plugin::users-permissions.user',    // Frontend users
        'api::payment.payment',              // Payment records
      ],
    },
  },
};
```

### Disable IP Tracking (GDPR)

```javascript
// config/plugins.js
module.exports = {
  'audit-log': {
    enabled: true,
    config: {
      enableIpTracking: false,  // Don't track IP addresses
    },
  },
};
```

### Set Retention Policy

```javascript
// config/plugins.js
module.exports = {
  'audit-log': {
    enabled: true,
    config: {
      retentionDays: 30,  // Keep logs for only 30 days
    },
  },
};
```

### Environment-Based Configuration

```javascript
// config/plugins.js
module.exports = ({ env }) => ({
  'audit-log': {
    enabled: true,
    config: {
      enabled: env.bool('AUDIT_LOG_ENABLED', true),
      retentionDays: env.int('AUDIT_LOG_RETENTION_DAYS', 90),
      enableIpTracking: env.bool('AUDIT_LOG_ENABLE_IP_TRACKING', true),
    },
  },
});
```

Then in your `.env` file:
```bash
AUDIT_LOG_ENABLED=true
AUDIT_LOG_RETENTION_DAYS=90
AUDIT_LOG_ENABLE_IP_TRACKING=false
```

## Troubleshooting

### "Forbidden" Error When Accessing Logs

**Problem**: Getting 403 Forbidden when calling `/admin/audit-log/logs`

**Solution**: Grant permissions to your role (see Step 4 above)

### No Logs Being Created

**Problem**: Content changes are not being logged

**Solutions**:
1. Check if plugin is enabled in `config/plugins.js`
2. Make sure `config.enabled` is `true`
3. Check if content type is in `excludeContentTypes`
4. Verify logs in console for any errors
5. Restart Strapi after configuration changes

### Plugin Not Loading

**Problem**: Plugin doesn't appear in Strapi

**Solutions**:
1. Make sure plugin is installed: `yarn list @strapi/plugin-audit-log`
2. Check `config/plugins.js` has `enabled: true`
3. Restart Strapi: `yarn develop`
4. Check console for error messages

## Next Steps

- **Read the full documentation**: [README.md](README.md)
- **Understand the architecture**: [DESIGN_NOTE.md](DESIGN_NOTE.md)
- **Explore configuration options**: [config.example.js](config.example.js)
- **Check TypeScript types**: [types.d.ts](types.d.ts)

## Getting Help

If you encounter issues:

1. Check the [README.md](README.md) for detailed documentation
2. Review the [Troubleshooting section](README.md#troubleshooting) in the README
3. Open an issue on GitHub
4. Ask in the Strapi community forums

## API Quick Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/admin/audit-log/logs` | GET | List logs with filtering |
| `/admin/audit-log/logs/:id` | GET | Get single log entry |
| `/admin/audit-log/stats` | GET | Get statistics |

**Query Parameters:**

```javascript
{
  filters: {
    contentType: 'api::article.article',
    userId: 1,
    action: 'update',
    createdAt: {
      $gte: '2024-01-01',
      $lte: '2024-12-31'
    }
  },
  pagination: {
    page: 1,
    pageSize: 25
  },
  sort: {
    createdAt: 'desc'
  }
}
```

---

**You're all set!** The Audit Log plugin is now tracking all content changes in your Strapi application. 🎉
