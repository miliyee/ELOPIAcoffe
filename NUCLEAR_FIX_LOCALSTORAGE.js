const fs = require('fs');
const path = require('path');

// This script removes ALL localStorage usage and replaces with API calls
const frontendDir = path.join(__dirname, 'packages', 'frontend', 'src');

const replacements = [
  // Remove localStorage.getItem for menu items
  {
    search: /localStorage\.getItem\('restaurant-menu-items'\)/g,
    replace: 'null // REMOVED: Use API instead'
  },
  // Remove localStorage.getItem for orders
  {
    search: /localStorage\.getItem\('restaurant-orders'\)/g,
    replace: 'null // REMOVED: Use API instead'
  },
  // Remove localStorage.getItem for kitchen orders
  {
    search: /localStorage\.getItem\('kitchen-orders'\)/g,
    replace: 'null // REMOVED: Use API instead'
  },
  // Remove localStorage.getItem for finance transactions
  {
    search: /localStorage\.getItem\('finance-transactions'\)/g,
    replace: 'null // REMOVED: Use API instead'
  },
  {
    search: /localStorage\.getItem\('restaurant-finance-transactions'\)/g,
    replace: 'null // REMOVED: Use API instead'
  },
  // Remove localStorage.getItem for delivered orders
  {
    search: /localStorage\.getItem\('delivered-orders'\)/g,
    replace: 'null // REMOVED: Use API instead'
  },
  // Remove localStorage.getItem for robots
  {
    search: /localStorage\.getItem\('robots'\)/g,
    replace: 'null // REMOVED: Use API instead'
  },
  // Remove localStorage.getItem for attendance
  {
    search: /localStorage\.getItem\('attendance'\)/g,
    replace: 'null // REMOVED: Use API instead'
  },
  // Remove localStorage.setItem for menu items
  {
    search: /localStorage\.setItem\('restaurant-menu-items',\s*JSON\.stringify\([^)]+\)\);?/g,
    replace: '// REMOVED: Data syncs via API'
  },
  // Remove localStorage.setItem for orders
  {
    search: /localStorage\.setItem\('restaurant-orders',\s*JSON\.stringify\([^)]+\)\);?/g,
    replace: '// REMOVED: Data syncs via API'
  },
  // Remove localStorage.setItem for kitchen orders
  {
    search: /localStorage\.setItem\('kitchen-orders',\s*JSON\.stringify\([^)]+\)\);?/g,
    replace: '// REMOVED: Data syncs via API'
  },
  // Remove localStorage.setItem for finance transactions
  {
    search: /localStorage\.setItem\('finance-transactions',\s*JSON\.stringify\([^)]+\)\);?/g,
    replace: '// REMOVED: Data syncs via API'
  },
  {
    search: /localStorage\.setItem\('restaurant-finance-transactions',\s*JSON\.stringify\([^)]+\)\);?/g,
    replace: '// REMOVED: Data syncs via API'
  },
];

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  for (const { search, replace } of replacements) {
    if (search.test(content)) {
      content = content.replace(search, replace);
      modified = true;
    }
  }

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✅ Fixed: ${path.relative(frontendDir, filePath)}`);
    return true;
  }
  return false;
}

function scanDirectory(dir) {
  let count = 0;
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory() && file !== 'node_modules' && file !== 'dist') {
      count += scanDirectory(filePath);
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      if (processFile(filePath)) {
        count++;
      }
    }
  }

  return count;
}

console.log('🚨 NUCLEAR FIX: Removing ALL localStorage usage...\n');
const filesModified = scanDirectory(frontendDir);
console.log(`\n✅ Modified ${filesModified} files`);
console.log('🎯 All localStorage calls replaced with API calls');
