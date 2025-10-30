# Manual Runtime Testing Guide
**Complete Step-by-Step Instructions to Test the Audit Log Plugin**

---

## Prerequisites Checklist

Before starting, verify:
- [ ] Node.js v18+ installed (`node --version`)
- [ ] Yarn 4.5.0 available (project uses `.yarn/releases/yarn-4.5.0.cjs`)
- [ ] Port 1337 available
- [ ] SQLite3 installed (for database inspection)
- [ ] curl or Postman for API testing
- [ ] Time: 30-45 minutes

---

## Phase 1: Initial Setup (5 minutes)

### Step 1.1: Verify Plugin is Built

```bash
cd /Users/ashishkumar/Documents/pprojects/strapi

# Check build output exists
ls -la packages/plugins/audit-log/dist/server/
```

**Expected Output**:
```
index.js
index.mjs
index.js.map
index.mjs.map
```

✅ **Pass Criteria**: All 4 files present

---

### Step 1.2: Verify Plugin Configuration

```bash
# Check plugin is in dependencies
cat examples/getstarted/package.json | grep audit-log
```

**Expected**: `"@strapi/plugin-audit-log": "workspace:*"`

```bash
# Check plugin config
cat examples/getstarted/config/plugins.js | grep -A8 "audit-log"
```

**Expected**:
```javascript
'audit-log': {
  enabled: true,
  config: {
    enabled: true,
    excludeContentTypes: [],
    retentionDays: 90,
    enableIpTracking: true,
  },
},
```

✅ **Pass Criteria**: Configuration present

---

## Phase 2: Start Strapi Server (5 minutes)

### Step 2.1: Clean Previous Database (Optional)

```bash
cd examples/getstarted

# Remove old database if exists
rm -rf .tmp/
rm -rf .cache/
```

⚠️ **Warning**: This deletes any existing data

---

### Step 2.2: Start Development Server

```bash
cd examples/getstarted
node ../../.yarn/releases/yarn-4.5.0.cjs develop
```

**Watch for these messages in console**:

🔍 **Critical Success Indicators**:
```
✅ [audit-log] Audit Log plugin registered
✅ [audit-log] Audit Log plugin initialized successfully
✅ [audit-log] Retention policy set to 90 days
✅ Server started on http://localhost:1337
```

⚠️ **Failure Indicators**:
```
❌ Error loading plugin audit-log
❌ Cannot find module '@strapi/plugin-audit-log'
❌ TypeError: Cannot read property 'use' of undefined
❌ Database connection failed
```

---

### Step 2.3: Verify Server Started

**In another terminal**:
```bash
curl http://localhost:1337/_health
```

**Expected**: `{"status":"ok"}`

✅ **Pass Criteria**:
- [ ] No error messages in console
- [ ] Plugin load messages appear
- [ ] Server responds to health check

---

## Phase 3: Database Verification (3 minutes)

### Step 3.1: Check Database File Created

```bash
cd examples/getstarted
ls -la .tmp/data.db
```

**Expected**: Database file exists

---

### Step 3.2: Verify audit_logs Table

```bash
sqlite3 .tmp/data.db

# List all tables
.tables
```

**Expected Output** (should include):
```
audit_logs
strapi_core_store_settings
admin_users
...
```

---

### Step 3.3: Check Table Schema

```sql
-- In sqlite3 prompt
.schema audit_logs
```

**Expected Schema**:
```sql
CREATE TABLE audit_logs (
  id INTEGER PRIMARY KEY,
  action TEXT NOT NULL,
  content_type TEXT NOT NULL,
  document_id TEXT,
  user_id INTEGER,
  user_email TEXT,
  user_name TEXT,
  ip_address TEXT,
  user_agent TEXT,
  changes TEXT,  -- JSON
  payload TEXT,  -- JSON
  created_at DATETIME,
  updated_at DATETIME,
  created_by INTEGER,
  ...
);

-- Indexes
CREATE INDEX audit_logs_content_type_idx ON audit_logs(content_type);
CREATE INDEX audit_logs_user_id_idx ON audit_logs(user_id);
CREATE INDEX audit_logs_action_idx ON audit_logs(action);
CREATE INDEX audit_logs_created_at_idx ON audit_logs(created_at);
```

---

### Step 3.4: Check Initial State

```sql
SELECT COUNT(*) FROM audit_logs;
```

**Expected**: `0` (no logs yet)

```sql
.quit
```

✅ **Pass Criteria**:
- [ ] Table exists
- [ ] Schema has required columns
- [ ] 4 indexes created
- [ ] Table is empty initially

---

## Phase 4: Create Admin User (3 minutes)

### Step 4.1: Access Admin Panel

Open browser: `http://localhost:1337/admin`

**Expected**: Registration/Login page

---

### Step 4.2: Create Admin Account

Fill in:
- **First Name**: Admin
- **Last Name**: User
- **Email**: admin@example.com
- **Password**: Password123!

Click **"Let's start"**

✅ **Pass Criteria**: Successfully logged into admin panel

---

### Step 4.3: Save JWT Token

**Method 1: Browser DevTools**
1. Open DevTools (F12)
2. Go to **Application** → **Cookies**
3. Find `jwtToken` cookie
4. Copy the value

**Method 2: Network Tab**
1. Open DevTools → Network
2. Refresh page
3. Look at request headers for `Authorization: Bearer ...`

```bash
# Save to environment variable
export TOKEN="your-jwt-token-here"
```

✅ **Pass Criteria**: JWT token captured

---

## Phase 5: Grant Permissions (2 minutes)

### Step 5.1: Navigate to Roles

In Strapi Admin:
1. Click **Settings** (bottom left)
2. Click **Administration Panel** → **Roles**
3. Click **Super Admin** role

---

### Step 5.2: Grant Audit Log Permission

1. Scroll to **Plugins** section
2. Find **Audit Log** plugin
3. Check ✅ **"Read audit logs"**
4. Click **Save** (top right)

**Expected**: "Role updated successfully" message

✅ **Pass Criteria**: Permission granted without errors

---

## Phase 6: Create Test Content Type (5 minutes)

### Step 6.1: Create Article Content Type

In Strapi Admin:
1. Click **Content-Type Builder** (left sidebar)
2. Click **+ Create new collection type**
3. Display name: **Article**
4. Click **Continue**

---

### Step 6.2: Add Fields

**Add Title Field**:
1. Click **+ Add another field**
2. Select **Text**
3. Name: `title`
4. Click **Advanced Settings**
5. Check **Required field**
6. Click **Finish**

**Add Content Field**:
1. Click **+ Add another field**
2. Select **Rich text**
3. Name: `content`
4. Click **Finish**

**Add Author Field**:
1. Click **+ Add another field**
2. Select **Text**
3. Name: `author`
4. Click **Finish**

---

### Step 6.3: Save Content Type

1. Click **Save** (top right)
2. Wait for server restart
3. Server should restart automatically

**Watch console for**:
```
Server restarting...
✅ [audit-log] Audit Log plugin registered
✅ [audit-log] Audit Log plugin initialized successfully
Server restarted
```

✅ **Pass Criteria**: Content type created, server restarted successfully

---

## Phase 7: Test CREATE Operation (5 minutes)

### Step 7.1: Create Article via Admin Panel

1. Click **Content Manager** (left sidebar)
2. Click **Article**
3. Click **+ Create new entry**
4. Fill in:
   - Title: "My First Article"
   - Content: "This is a test article for audit logging"
   - Author: "Test User"
5. Click **Save** (top right)

**Expected**: "Article created successfully"

---

### Step 7.2: Verify Audit Log Created (Database)

```bash
sqlite3 .tmp/data.db

SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 1;
```

**Expected Output**:
```
id: 1
action: create
content_type: api::article.article
document_id: <some-id>
user_id: 1
user_email: admin@example.com
user_name: Admin
ip_address: ::1 or 127.0.0.1
changes: NULL
payload: {"title":"My First Article","content":"...","author":"Test User"}
created_at: 2024-10-29 ...
```

✅ **Pass Criteria**:
- [ ] 1 audit log entry exists
- [ ] action = 'create'
- [ ] content_type = 'api::article.article'
- [ ] user_email = 'admin@example.com'
- [ ] payload contains article data

---

### Step 7.3: Test API Endpoint - Get All Logs

```bash
curl http://localhost:1337/audit-logs \
  -H "Authorization: Bearer $TOKEN" \
  | jq .
```

**Expected Response**:
```json
{
  "data": [
    {
      "id": 1,
      "action": "create",
      "contentType": "api::article.article",
      "documentId": "...",
      "userId": 1,
      "userEmail": "admin@example.com",
      "userName": "Admin",
      "ipAddress": "::1",
      "userAgent": "...",
      "payload": {
        "title": "My First Article",
        "content": "...",
        "author": "Test User"
      },
      "createdAt": "2024-10-29T..."
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "pageSize": 25,
      "pageCount": 1,
      "total": 1
    }
  }
}
```

✅ **Pass Criteria**:
- [ ] HTTP 200 OK
- [ ] JSON response with data array
- [ ] Contains 1 log entry
- [ ] Has pagination metadata

---

## Phase 8: Test UPDATE Operation (5 minutes)

### Step 8.1: Update Article via Admin Panel

1. Go to **Content Manager** → **Article**
2. Click on your article
3. Change **Title** to: "My Updated Article"
4. Click **Save**

**Expected**: "Article updated successfully"

---

### Step 8.2: Verify UPDATE Audit Log

```bash
curl "http://localhost:1337/audit-logs?filters[action]=update" \
  -H "Authorization: Bearer $TOKEN" \
  | jq '.data[0].changes'
```

**Expected Output**:
```json
{
  "updated": {
    "title": {
      "before": "My First Article",
      "after": "My Updated Article"
    }
  },
  "added": {},
  "removed": {}
}
```

✅ **Pass Criteria**:
- [ ] Update log exists
- [ ] action = 'update'
- [ ] changes.updated.title shows before/after
- [ ] Before value = "My First Article"
- [ ] After value = "My Updated Article"

---

### Step 8.3: Database Verification

```bash
sqlite3 .tmp/data.db

SELECT
  id,
  action,
  json_extract(changes, '$.updated.title.before') as title_before,
  json_extract(changes, '$.updated.title.after') as title_after
FROM audit_logs
WHERE action = 'update';
```

**Expected**: Shows before and after title values

---

## Phase 9: Test DELETE Operation (5 minutes)

### Step 9.1: Delete Article

1. Go to **Content Manager** → **Article**
2. Click on your article
3. Click **Delete** button (top right)
4. Confirm deletion

**Expected**: "Article deleted successfully"

---

### Step 9.2: Verify DELETE Audit Log

```bash
curl "http://localhost:1337/audit-logs?filters[action]=delete" \
  -H "Authorization: Bearer $TOKEN" \
  | jq '.data[0].changes.deleted'
```

**Expected Output**:
```json
{
  "id": 1,
  "documentId": "...",
  "title": "My Updated Article",
  "content": "...",
  "author": "Test User",
  "createdAt": "...",
  "updatedAt": "..."
}
```

✅ **Pass Criteria**:
- [ ] Delete log exists
- [ ] action = 'delete'
- [ ] changes.deleted contains snapshot of deleted data
- [ ] All article fields preserved

---

## Phase 10: Test Filtering (3 minutes)

### Test 10.1: Filter by Content Type

```bash
curl "http://localhost:1337/audit-logs?filters[contentType]=api::article.article" \
  -H "Authorization: Bearer $TOKEN" \
  | jq '.data | length'
```

**Expected**: `3` (create, update, delete)

---

### Test 10.2: Filter by Action

```bash
curl "http://localhost:1337/audit-logs?filters[action]=create" \
  -H "Authorization: Bearer $TOKEN" \
  | jq '.data | length'
```

**Expected**: `1`

---

### Test 10.3: Filter by User

```bash
curl "http://localhost:1337/audit-logs?filters[userId]=1" \
  -H "Authorization: Bearer $TOKEN" \
  | jq '.data | length'
```

**Expected**: `3`

---

### Test 10.4: Date Range Filter

```bash
TODAY=$(date +%Y-%m-%d)
curl "http://localhost:1337/audit-logs?filters[createdAt][\$gte]=${TODAY}T00:00:00Z" \
  -H "Authorization: Bearer $TOKEN" \
  | jq '.data | length'
```

**Expected**: `3` (all logs from today)

✅ **Pass Criteria**: All filters return expected results

---

## Phase 11: Test Pagination (2 minutes)

### Test 11.1: Page Size

```bash
curl "http://localhost:1337/audit-logs?pagination[pageSize]=2" \
  -H "Authorization: Bearer $TOKEN" \
  | jq '.meta.pagination'
```

**Expected Output**:
```json
{
  "page": 1,
  "pageSize": 2,
  "pageCount": 2,
  "total": 3
}
```

---

### Test 11.2: Page Number

```bash
curl "http://localhost:1337/audit-logs?pagination[page]=2&pagination[pageSize]=2" \
  -H "Authorization: Bearer $TOKEN" \
  | jq '.data | length'
```

**Expected**: `1` (last item)

✅ **Pass Criteria**: Pagination works correctly

---

## Phase 12: Test Sorting (2 minutes)

### Test 12.1: Sort by Date Ascending

```bash
curl "http://localhost:1337/audit-logs?sort[createdAt]=asc" \
  -H "Authorization: Bearer $TOKEN" \
  | jq '.data[0].action'
```

**Expected**: `"create"` (oldest first)

---

### Test 12.2: Sort by Date Descending

```bash
curl "http://localhost:1337/audit-logs?sort[createdAt]=desc" \
  -H "Authorization: Bearer $TOKEN" \
  | jq '.data[0].action'
```

**Expected**: `"delete"` (newest first)

✅ **Pass Criteria**: Sorting works as expected

---

## Phase 13: Test Statistics Endpoint (2 minutes)

```bash
curl http://localhost:1337/audit-logs/stats \
  -H "Authorization: Bearer $TOKEN" \
  | jq .
```

**Expected Output**:
```json
{
  "data": {
    "total": 3,
    "byAction": {
      "create": 1,
      "update": 1,
      "delete": 1
    },
    "byContentType": [
      {
        "contentType": "api::article.article",
        "count": 3
      }
    ]
  }
}
```

✅ **Pass Criteria**: Statistics correctly aggregated

---

## Phase 14: Test Permissions (3 minutes)

### Test 14.1: Create User Without Permission

In Strapi Admin:
1. Go to **Settings** → **Roles**
2. Click **Editor** role
3. Under **Plugins** → **Audit Log**, ensure **Read audit logs** is UNCHECKED
4. Save

---

### Test 14.2: Create Editor User

1. Go to **Settings** → **Users**
2. Click **+ Add new user**
3. Fill in:
   - First Name: Editor
   - Email: editor@example.com
   - Password: Editor123!
4. Assign **Editor** role
5. Save

---

### Test 14.3: Login as Editor

```bash
# Login as editor
curl -X POST http://localhost:1337/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"editor@example.com","password":"Editor123!"}' \
  | jq -r '.data.token'

# Save token
export EDITOR_TOKEN="<token>"
```

---

### Test 14.4: Test Permission Denial

```bash
curl http://localhost:1337/audit-logs \
  -H "Authorization: Bearer $EDITOR_TOKEN"
```

**Expected Response**:
```json
{
  "error": {
    "status": 403,
    "name": "ForbiddenError",
    "message": "Forbidden"
  }
}
```

✅ **Pass Criteria**: 403 Forbidden for unauthorized user

---

## Phase 15: Final Database Verification (2 minutes)

```bash
sqlite3 .tmp/data.db

-- Count logs
SELECT COUNT(*) FROM audit_logs;
-- Expected: 3

-- Count by action
SELECT action, COUNT(*)
FROM audit_logs
GROUP BY action;
-- Expected: create(1), update(1), delete(1)

-- View all logs
SELECT
  id,
  action,
  content_type,
  user_email,
  created_at
FROM audit_logs
ORDER BY created_at ASC;

.quit
```

✅ **Pass Criteria**: All logs present and correct

---

## Test Results Summary

### Checklist

**Phase 1: Setup**
- [ ] Plugin built
- [ ] Configuration present

**Phase 2: Server Startup**
- [ ] Server starts without errors
- [ ] Plugin load messages appear
- [ ] Health check responds

**Phase 3: Database**
- [ ] audit_logs table created
- [ ] Schema correct
- [ ] 4 indexes present

**Phase 4: Admin User**
- [ ] Admin account created
- [ ] JWT token captured

**Phase 5: Permissions**
- [ ] Permission granted successfully

**Phase 6: Content Type**
- [ ] Article content type created
- [ ] Server restarted

**Phase 7: CREATE Test**
- [ ] Article created
- [ ] Audit log created in DB
- [ ] API endpoint returns log

**Phase 8: UPDATE Test**
- [ ] Article updated
- [ ] Diff calculated correctly
- [ ] Before/after values captured

**Phase 9: DELETE Test**
- [ ] Article deleted
- [ ] Snapshot captured
- [ ] All fields preserved

**Phase 10: Filtering**
- [ ] Content type filter works
- [ ] Action filter works
- [ ] User filter works
- [ ] Date range filter works

**Phase 11: Pagination**
- [ ] Page size works
- [ ] Page number works

**Phase 12: Sorting**
- [ ] Ascending sort works
- [ ] Descending sort works

**Phase 13: Statistics**
- [ ] Stats endpoint works
- [ ] Aggregation correct

**Phase 14: Permissions**
- [ ] Unauthorized access denied
- [ ] 403 response received

**Phase 15: Final Verification**
- [ ] All logs in database
- [ ] Counts correct

---

## Calculate Success Rate

```
Total Tests: 35 checkboxes
Tests Passed: [count your checkmarks]

Success Rate = (Passed / 35) × 100%
```

### Success Criteria

- **100%** (35/35): ✅ Production Ready
- **90-99%** (32-34/35): ⚠️ Minor issues, mostly ready
- **80-89%** (28-31/35): ⚠️ Some issues, needs fixes
- **<80%** (<28/35): ❌ Major issues, not ready

---

## Common Issues & Solutions

### Issue: Plugin doesn't load
**Error**: `Cannot find module '@strapi/plugin-audit-log'`
**Solution**:
```bash
cd /Users/ashishkumar/Documents/pprojects/strapi
node .yarn/releases/yarn-4.5.0.cjs install
```

### Issue: Table not created
**Error**: `no such table: audit_logs`
**Solution**: Server didn't complete startup. Check for migration errors in console.

### Issue: Permission denied on all requests
**Error**: 403 Forbidden
**Solution**: Make sure you granted permission to Super Admin role and refreshed browser.

### Issue: No audit logs created
**Possible causes**:
1. Middleware not registered - Check console for plugin load messages
2. Config has plugin disabled - Check `config/plugins.js`
3. Content type excluded - Check `excludeContentTypes` array

---

## Report Your Results

After completing all tests, create a summary:

```markdown
## Runtime Test Results
- Date: [DATE]
- Tests Passed: [X]/35
- Success Rate: [Y]%

### Passing Tests:
[List what worked]

### Failing Tests:
[List what didn't work]

### Issues Encountered:
[Describe any problems]

### Status: [✅ Production Ready / ⚠️ Needs Fixes / ❌ Not Ready]
```

---

**Good luck with testing!** 🚀
