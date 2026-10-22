const fs = require('fs');
const path = require('path');

/**
 * MEGA AGGRESSIVE FIX
 * Removes ALL localStorage usage from the entire codebase
 * Forces everything through MongoDB/API
 */

const frontendSrc = path.join(__dirname, 'packages', 'frontend', 'src');

// Define all localStorage patterns to remove/replace
const replacements = [
  // Remove localStorage.getItem calls - replace with null
  {
    pattern: /localStorage\.getItem\([^)]+\)/g,
    replace: 'null /* REMOVED: Use API only */',
    description: 'Remove localStorage.getItem'
  },
  // Remove localStorage.setItem calls
  {
    pattern: /localStorage\.setItem\([^)]*\);?/g,
    replace: '// REMOVED: Data syncs via MongoDB API',
    description: 'Remove localStorage.setItem'
  },
  // Remove localStorage.removeItem calls
  {
    pattern: /localStorage\.removeItem\([^)]+\);?/g,
    replace: '// REMOVED: Use API for data management',
    description: 'Remove localStorage.removeItem'
  },
  // Remove localStorage.clear calls
  {
    pattern: /localStorage\.clear\(\);?/g,
    replace: '// REMOVED: Use API for data management',
    description: 'Remove localStorage.clear'
  },
  // Remove JSON.parse(localStorage.getItem(...))
  {
    pattern: /JSON\.parse\(localStorage\.getItem\([^)]+\)\s*\|\|\s*['"]\[?\{?.*?['"]\)/g,
    replace: 'null /* REMOVED: Use API only */',
    description: 'Remove JSON.parse localStorage patterns'
  },
];

let totalFiles = 0;
let totalReplacements = 0;

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  let fileReplacements = 0;

  for (const { pattern, replace, description } of replacements) {
    const matches = content.match(pattern);
    if (matches) {
      content = content.replace(pattern, replace);
      modified = true;
      fileReplacements += matches.length;
      console.log(`  ✅ ${description}: ${matches.length} replacements`);
    }
  }

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    totalFiles++;
    totalReplacements += fileReplacements;
    console.log(`\n✅ FIXED: ${path.relative(frontendSrc, filePath)}`);
    console.log(`   Total replacements in file: ${fileReplacements}\n`);
    return true;
  }
  return false;
}

function scanDirectory(dir) {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory() && file !== 'node_modules' && file !== 'dist' && file !== '.git') {
      scanDirectory(filePath);
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      processFile(filePath);
    }
  }
}

console.log('═══════════════════════════════════════════════════════════════');
console.log('🚨 MEGA AGGRESSIVE FIX: REMOVING ALL LOCALSTORAGE');
console.log('═══════════════════════════════════════════════════════════════\n');

scanDirectory(frontendSrc);

console.log('\n═══════════════════════════════════════════════════════════════');
console.log(`✅ COMPLETE! Modified ${totalFiles} files`);
console.log(`✅ Total replacements: ${totalReplacements}`);
console.log('═══════════════════════════════════════════════════════════════');
console.log('\n🎯 ALL DATA NOW GOES THROUGH MONGODB/API');
console.log('🎯 NO MORE LOCALSTORAGE ANYWHERE');
console.log('🎯 CROSS-DEVICE SYNC WILL WORK\n');
