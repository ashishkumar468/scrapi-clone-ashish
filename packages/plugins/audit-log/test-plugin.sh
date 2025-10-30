#!/bin/bash

# Audit Log Plugin - Quick Test Script
# This script helps you quickly test the audit log plugin locally

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MONOREPO_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

echo "🧪 Audit Log Plugin - Testing Script"
echo "======================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_step() {
    echo -e "${BLUE}▶ $1${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

# Check if we're in the monorepo
if [ ! -f "$MONOREPO_ROOT/package.json" ]; then
    print_error "Not in Strapi monorepo. Please run from packages/plugins/audit-log/"
    exit 1
fi

print_success "Found Strapi monorepo at: $MONOREPO_ROOT"
echo ""

# Step 1: Build the plugin
print_step "Step 1: Building the audit-log plugin..."
cd "$SCRIPT_DIR"
yarn build
print_success "Plugin built successfully"
echo ""

# Step 2: Check for test app
TEST_APP="$MONOREPO_ROOT/examples/test-audit-log"

if [ -d "$TEST_APP" ]; then
    print_warning "Test app already exists at: $TEST_APP"
    read -p "Delete and recreate? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_step "Removing existing test app..."
        rm -rf "$TEST_APP"
        print_success "Removed"
    else
        print_step "Using existing test app..."
        cd "$TEST_APP"
        yarn install
        print_success "Dependencies installed"
        echo ""
        print_step "Starting Strapi..."
        yarn develop
        exit 0
    fi
fi

# Step 3: Create test app
print_step "Step 2: Creating test Strapi application..."
cd "$MONOREPO_ROOT/examples"

npx create-strapi-app@latest test-audit-log --quickstart --no-run

print_success "Test app created"
echo ""

# Step 4: Add plugin to test app
print_step "Step 3: Adding audit-log plugin to test app..."
cd "$TEST_APP"

# Add plugin to package.json
node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
pkg.dependencies['@strapi/plugin-audit-log'] = 'workspace:*';
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2));
"

print_success "Added to package.json"
echo ""

# Step 5: Install dependencies
print_step "Step 4: Installing dependencies..."
cd "$MONOREPO_ROOT"
yarn install
print_success "Dependencies installed"
echo ""

# Step 6: Configure plugin
print_step "Step 5: Configuring audit-log plugin..."
cd "$TEST_APP"

mkdir -p config

cat > config/plugins.js << 'EOF'
module.exports = ({ env }) => ({
  'audit-log': {
    enabled: true,
    config: {
      enabled: true,
      excludeContentTypes: [],
      retentionDays: 90,
      enableIpTracking: true,
    },
  },
});
EOF

print_success "Plugin configured"
echo ""

# Step 7: Create sample content type
print_step "Step 6: Creating sample Article content type..."

mkdir -p src/api/article/content-types/article

cat > src/api/article/content-types/article/schema.json << 'EOF'
{
  "kind": "collectionType",
  "collectionName": "articles",
  "info": {
    "singularName": "article",
    "pluralName": "articles",
    "displayName": "Article",
    "description": "Test content type for audit logging"
  },
  "options": {
    "draftAndPublish": true
  },
  "pluginOptions": {},
  "attributes": {
    "title": {
      "type": "string",
      "required": true
    },
    "content": {
      "type": "richtext"
    },
    "author": {
      "type": "string"
    }
  }
}
EOF

print_success "Article content type created"
echo ""

# Step 8: Done
echo ""
echo "================================================"
echo -e "${GREEN}✓ Setup Complete!${NC}"
echo "================================================"
echo ""
echo "📝 Next steps:"
echo ""
echo "1. Start Strapi:"
echo "   cd $TEST_APP"
echo "   yarn develop"
echo ""
echo "2. Open admin panel:"
echo "   http://localhost:1337/admin"
echo ""
echo "3. Create an admin user"
echo ""
echo "4. Grant audit log permissions:"
echo "   Settings → Roles → Super Admin → Plugins → Audit Log"
echo "   Check 'Read audit logs' and save"
echo ""
echo "5. Test the plugin:"
echo "   - Create, update, delete articles"
echo "   - Check logs: GET http://localhost:1337/audit-logs"
echo ""
echo "📚 Full testing guide:"
echo "   $SCRIPT_DIR/TESTING_LOCALLY.md"
echo ""
echo "🚀 Starting Strapi now..."
echo ""

cd "$TEST_APP"
yarn develop
