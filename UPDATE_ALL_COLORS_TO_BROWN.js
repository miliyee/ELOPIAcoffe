const fs = require('fs');
const path = require('path');

/**
 * MEGA COLOR UPDATE - Change ALL sections to brown/amber theme
 * Replaces all color variations with uniform brown color scheme
 */

const frontendSrc = path.join(__dirname, 'packages', 'frontend', 'src');

// Color replacement mappings - from various colors TO brown/amber
const colorReplacements = [
  // Primary button colors - all to brown
  { from: /bg-blue-(\d+)/g, to: 'bg-amber-$1', desc: 'Blue backgrounds to amber' },
  { from: /text-blue-(\d+)/g, to: 'text-amber-$1', desc: 'Blue text to amber' },
  { from: /border-blue-(\d+)/g, to: 'border-amber-$1', desc: 'Blue borders to amber' },
  { from: /hover:bg-blue-(\d+)/g, to: 'hover:bg-amber-$1', desc: 'Blue hovers to amber' },
  
  { from: /bg-green-(\d+)/g, to: 'bg-amber-$1', desc: 'Green backgrounds to amber' },
  { from: /text-green-(\d+)/g, to: 'text-amber-$1', desc: 'Green text to amber' },
  { from: /border-green-(\d+)/g, to: 'border-amber-$1', desc: 'Green borders to amber' },
  { from: /hover:bg-green-(\d+)/g, to: 'hover:bg-amber-$1', desc: 'Green hovers to amber' },
  
  { from: /bg-purple-(\d+)/g, to: 'bg-amber-$1', desc: 'Purple backgrounds to amber' },
  { from: /text-purple-(\d+)/g, to: 'text-amber-$1', desc: 'Purple text to amber' },
  { from: /border-purple-(\d+)/g, to: 'border-amber-$1', desc: 'Purple borders to amber' },
  
  { from: /bg-indigo-(\d+)/g, to: 'bg-amber-$1', desc: 'Indigo backgrounds to amber' },
  { from: /text-indigo-(\d+)/g, to: 'text-amber-$1', desc: 'Indigo text to amber' },
  { from: /border-indigo-(\d+)/g, to: 'border-amber-$1', desc: 'Indigo borders to amber' },
  
  { from: /bg-teal-(\d+)/g, to: 'bg-amber-$1', desc: 'Teal backgrounds to amber' },
  { from: /text-teal-(\d+)/g, to: 'text-amber-$1', desc: 'Teal text to amber' },
  
  { from: /bg-cyan-(\d+)/g, to: 'bg-amber-$1', desc: 'Cyan backgrounds to amber' },
  { from: /text-cyan-(\d+)/g, to: 'text-amber-$1', desc: 'Cyan text to amber' },
  
  { from: /bg-emerald-(\d+)/g, to: 'bg-amber-$1', desc: 'Emerald backgrounds to amber' },
  { from: /text-emerald-(\d+)/g, to: 'text-amber-$1', desc: 'Emerald text to amber' },
  
  { from: /bg-sky-(\d+)/g, to: 'bg-amber-$1', desc: 'Sky backgrounds to amber' },
  { from: /text-sky-(\d+)/g, to: 'text-amber-$1', desc: 'Sky text to amber' },
  
  { from: /bg-violet-(\d+)/g, to: 'bg-amber-$1', desc: 'Violet backgrounds to amber' },
  { from: /text-violet-(\d+)/g, to: 'text-amber-$1', desc: 'Violet text to amber' },
  
  // Gradient colors
  { from: /from-blue-(\d+)/g, to: 'from-amber-$1', desc: 'Blue gradient start to amber' },
  { from: /to-blue-(\d+)/g, to: 'to-amber-$1', desc: 'Blue gradient end to amber' },
  { from: /via-blue-(\d+)/g, to: 'via-amber-$1', desc: 'Blue gradient middle to amber' },
  
  { from: /from-green-(\d+)/g, to: 'from-amber-$1', desc: 'Green gradient start to amber' },
  { from: /to-green-(\d+)/g, to: 'to-amber-$1', desc: 'Green gradient end to amber' },
  { from: /via-green-(\d+)/g, to: 'via-amber-$1', desc: 'Green gradient middle to amber' },
  
  { from: /from-purple-(\d+)/g, to: 'from-amber-$1', desc: 'Purple gradient start to amber' },
  { from: /to-purple-(\d+)/g, to: 'to-amber-$1', desc: 'Purple gradient end to amber' },
  { from: /via-purple-(\d+)/g, to: 'via-amber-$1', desc: 'Purple gradient middle to amber' },
  
  { from: /from-indigo-(\d+)/g, to: 'from-amber-$1', desc: 'Indigo gradient start to amber' },
  { from: /to-indigo-(\d+)/g, to: 'to-amber-$1', desc: 'Indigo gradient end to amber' },
  
  // Custom brand colors to brown
  { from: /bg-coffee-(\d+)/g, to: 'bg-amber-$1', desc: 'Coffee to amber (unify)' },
  { from: /text-coffee-(\d+)/g, to: 'text-amber-$1', desc: 'Coffee text to amber' },
  { from: /border-coffee-(\d+)/g, to: 'border-amber-$1', desc: 'Coffee border to amber' },
  { from: /from-coffee-(\d+)/g, to: 'from-amber-$1', desc: 'Coffee gradient to amber' },
  { from: /to-coffee-(\d+)/g, to: 'to-amber-$1', desc: 'Coffee gradient to amber' },
  { from: /via-coffee-(\d+)/g, to: 'via-amber-$1', desc: 'Coffee gradient to amber' },
  
  { from: /bg-leaf-(\d+)/g, to: 'bg-amber-$1', desc: 'Leaf to amber' },
  { from: /text-leaf-(\d+)/g, to: 'text-amber-$1', desc: 'Leaf text to amber' },
  { from: /border-leaf-(\d+)/g, to: 'border-amber-$1', desc: 'Leaf border to amber' },
  { from: /from-leaf-(\d+)/g, to: 'from-amber-$1', desc: 'Leaf gradient to amber' },
  { from: /to-leaf-(\d+)/g, to: 'to-amber-$1', desc: 'Leaf gradient to amber' },
  { from: /via-leaf-(\d+)/g, to: 'via-amber-$1', desc: 'Leaf gradient to amber' },
  
  { from: /bg-cherry-(\d+)/g, to: 'bg-amber-$1', desc: 'Cherry to amber' },
  { from: /text-cherry-(\d+)/g, to: 'text-amber-$1', desc: 'Cherry text to amber' },
  { from: /border-cherry-(\d+)/g, to: 'border-amber-$1', desc: 'Cherry border to amber' },
  { from: /from-cherry-(\d+)/g, to: 'from-amber-$1', desc: 'Cherry gradient to amber' },
  { from: /to-cherry-(\d+)/g, to: 'to-amber-$1', desc: 'Cherry gradient to amber' },
  { from: /via-cherry-(\d+)/g, to: 'via-amber-$1', desc: 'Cherry gradient to amber' },
  
  // Ring colors
  { from: /ring-blue-(\d+)/g, to: 'ring-amber-$1', desc: 'Blue ring to amber' },
  { from: /ring-green-(\d+)/g, to: 'ring-amber-$1', desc: 'Green ring to amber' },
  { from: /ring-purple-(\d+)/g, to: 'ring-amber-$1', desc: 'Purple ring to amber' },
  
  // Focus colors
  { from: /focus:ring-blue-(\d+)/g, to: 'focus:ring-amber-$1', desc: 'Focus ring to amber' },
  { from: /focus:border-blue-(\d+)/g, to: 'focus:border-amber-$1', desc: 'Focus border to amber' },
  { from: /focus:ring-green-(\d+)/g, to: 'focus:ring-amber-$1', desc: 'Focus ring to amber' },
  
  // Divide colors
  { from: /divide-blue-(\d+)/g, to: 'divide-amber-$1', desc: 'Divide blue to amber' },
  { from: /divide-green-(\d+)/g, to: 'divide-amber-$1', desc: 'Divide green to amber' },
];

let totalFiles = 0;
let totalReplacements = 0;
const filesModified = new Set();

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  let fileReplacements = 0;

  for (const { from, to, desc } of colorReplacements) {
    const matches = content.match(from);
    if (matches) {
      const before = content;
      content = content.replace(from, to);
      if (content !== before) {
        modified = true;
        fileReplacements += matches.length;
      }
    }
  }

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    totalReplacements += fileReplacements;
    filesModified.add(path.relative(frontendSrc, filePath));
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
    } else if (file.endsWith('.tsx') || file.endsWith('.ts') || file.endsWith('.jsx') || file.endsWith('.js') || file.endsWith('.css')) {
      if (processFile(filePath)) {
        totalFiles++;
      }
    }
  }
}

console.log('═══════════════════════════════════════════════════════════════');
console.log('🎨 MEGA COLOR UPDATE: CHANGING ALL SECTIONS TO BROWN/AMBER');
console.log('═══════════════════════════════════════════════════════════════\n');

scanDirectory(frontendSrc);

console.log('\n═══════════════════════════════════════════════════════════════');
console.log(`✅ COMPLETE! Modified ${totalFiles} files`);
console.log(`✅ Total color replacements: ${totalReplacements}`);
console.log('═══════════════════════════════════════════════════════════════');
console.log('\n📝 Files modified:');
filesModified.forEach(file => console.log(`   - ${file}`));
console.log('\n🎨 ALL SECTIONS NOW USE BROWN/AMBER COLOR SCHEME');
console.log('🎨 PROFESSIONAL UNIFORM BRANDING APPLIED\n');
