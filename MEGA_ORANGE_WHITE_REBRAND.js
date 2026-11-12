const fs = require('fs');
const path = require('path');

// 🔥 AGGRESSIVE COLOR REPLACEMENT: WHITE + ORANGE ONLY
// Replace ALL colors with orange/white theme

const COLOR_MAP = {
  // Amber → Orange
  'amber-50': 'orange-50',
  'amber-100': 'orange-100',
  'amber-200': 'orange-200',
  'amber-300': 'orange-300',
  'amber-400': 'orange-400',
  'amber-500': 'orange-500',
  'amber-600': 'orange-600',
  'amber-700': 'orange-700',
  'amber-800': 'orange-800',
  'amber-900': 'orange-900',
  
  // All other colors → Orange or White
  'blue-50': 'orange-50',
  'blue-100': 'orange-100',
  'blue-200': 'orange-200',
  'blue-300': 'orange-300',
  'blue-400': 'orange-400',
  'blue-500': 'orange-500',
  'blue-600': 'orange-600',
  'blue-700': 'orange-700',
  'blue-800': 'orange-800',
  'blue-900': 'orange-900',
  
  'indigo-50': 'orange-50',
  'indigo-100': 'orange-100',
  'indigo-200': 'orange-200',
  'indigo-300': 'orange-300',
  'indigo-400': 'orange-400',
  'indigo-500': 'orange-500',
  'indigo-600': 'orange-600',
  'indigo-700': 'orange-700',
  'indigo-800': 'orange-800',
  'indigo-900': 'orange-900',
  
  'purple-50': 'orange-50',
  'purple-100': 'orange-100',
  'purple-200': 'orange-200',
  'purple-300': 'orange-300',
  'purple-400': 'orange-400',
  'purple-500': 'orange-500',
  'purple-600': 'orange-600',
  'purple-700': 'orange-700',
  'purple-800': 'orange-800',
  'purple-900': 'orange-900',
  
  'pink-50': 'orange-50',
  'pink-100': 'orange-100',
  'pink-200': 'orange-200',
  'pink-300': 'orange-300',
  'pink-400': 'orange-400',
  'pink-500': 'orange-500',
  'pink-600': 'orange-600',
  'pink-700': 'orange-700',
  'pink-800': 'orange-800',
  'pink-900': 'orange-900',
  
  'rose-50': 'orange-50',
  'rose-100': 'orange-100',
  'rose-200': 'orange-200',
  'rose-300': 'orange-300',
  'rose-400': 'orange-400',
  'rose-500': 'orange-500',
  'rose-600': 'orange-600',
  'rose-700': 'orange-700',
  'rose-800': 'orange-800',
  'rose-900': 'orange-900',
  
  'teal-50': 'orange-50',
  'teal-100': 'orange-100',
  'teal-200': 'orange-200',
  'teal-300': 'orange-300',
  'teal-400': 'orange-400',
  'teal-500': 'orange-500',
  'teal-600': 'orange-600',
  'teal-700': 'orange-700',
  'teal-800': 'orange-800',
  'teal-900': 'orange-900',
  
  'cyan-50': 'orange-50',
  'cyan-100': 'orange-100',
  'cyan-200': 'orange-200',
  'cyan-300': 'orange-300',
  'cyan-400': 'orange-400',
  'cyan-500': 'orange-500',
  'cyan-600': 'orange-600',
  'cyan-700': 'orange-700',
  'cyan-800': 'orange-800',
  'cyan-900': 'orange-900',
  
  'emerald-50': 'orange-50',
  'emerald-100': 'orange-100',
  'emerald-200': 'orange-200',
  'emerald-300': 'orange-300',
  'emerald-400': 'orange-400',
  'emerald-500': 'orange-500',
  'emerald-600': 'orange-600',
  'emerald-700': 'orange-700',
  'emerald-800': 'orange-800',
  'emerald-900': 'orange-900',
  
  'green-50': 'orange-50',
  'green-100': 'orange-100',
  'green-200': 'orange-200',
  'green-300': 'orange-300',
  'green-400': 'orange-400',
  'green-500': 'orange-500',
  'green-600': 'orange-600',
  'green-700': 'orange-700',
  'green-800': 'orange-800',
  'green-900': 'orange-900',
  
  'lime-50': 'orange-50',
  'lime-100': 'orange-100',
  'lime-200': 'orange-200',
  'lime-300': 'orange-300',
  'lime-400': 'orange-400',
  'lime-500': 'orange-500',
  'lime-600': 'orange-600',
  'lime-700': 'orange-700',
  'lime-800': 'orange-800',
  'lime-900': 'orange-900',
  
  'yellow-50': 'orange-50',
  'yellow-100': 'orange-100',
  'yellow-200': 'orange-200',
  'yellow-300': 'orange-300',
  'yellow-400': 'orange-400',
  'yellow-500': 'orange-500',
  'yellow-600': 'orange-600',
  'yellow-700': 'orange-700',
  'yellow-800': 'orange-800',
  'yellow-900': 'orange-900',
  
  'sky-50': 'orange-50',
  'sky-100': 'orange-100',
  'sky-200': 'orange-200',
  'sky-300': 'orange-300',
  'sky-400': 'orange-400',
  'sky-500': 'orange-500',
  'sky-600': 'orange-600',
  'sky-700': 'orange-700',
  'sky-800': 'orange-800',
  'sky-900': 'orange-900',
  
  'violet-50': 'orange-50',
  'violet-100': 'orange-100',
  'violet-200': 'orange-200',
  'violet-300': 'orange-300',
  'violet-400': 'orange-400',
  'violet-500': 'orange-500',
  'violet-600': 'orange-600',
  'violet-700': 'orange-700',
  'violet-800': 'orange-800',
  'violet-900': 'orange-900',
  
  'fuchsia-50': 'orange-50',
  'fuchsia-100': 'orange-100',
  'fuchsia-200': 'orange-200',
  'fuchsia-300': 'orange-300',
  'fuchsia-400': 'orange-400',
  'fuchsia-500': 'orange-500',
  'fuchsia-600': 'orange-600',
  'fuchsia-700': 'orange-700',
  'fuchsia-800': 'orange-800',
  'fuchsia-900': 'orange-900',
};

const GRADIENT_MAP = {
  // All gradients → Orange gradients
  'from-amber-': 'from-orange-',
  'to-amber-': 'to-orange-',
  'via-amber-': 'via-orange-',
  
  'from-blue-': 'from-orange-',
  'to-blue-': 'to-orange-',
  'via-blue-': 'via-orange-',
  
  'from-indigo-': 'from-orange-',
  'to-indigo-': 'to-orange-',
  'via-indigo-': 'via-orange-',
  
  'from-purple-': 'from-orange-',
  'to-purple-': 'to-orange-',
  'via-purple-': 'via-orange-',
  
  'from-pink-': 'from-orange-',
  'to-pink-': 'to-orange-',
  'via-pink-': 'via-orange-',
  
  'from-rose-': 'from-orange-',
  'to-rose-': 'to-orange-',
  'via-rose-': 'via-orange-',
  
  'from-teal-': 'from-orange-',
  'to-teal-': 'to-orange-',
  'via-teal-': 'via-orange-',
  
  'from-cyan-': 'from-orange-',
  'to-cyan-': 'to-orange-',
  'via-cyan-': 'via-orange-',
  
  'from-emerald-': 'from-orange-',
  'to-emerald-': 'to-orange-',
  'via-emerald-': 'via-orange-',
  
  'from-green-': 'from-orange-',
  'to-green-': 'to-orange-',
  'via-green-': 'via-orange-',
  
  'from-lime-': 'from-orange-',
  'to-lime-': 'to-orange-',
  'via-lime-': 'via-orange-',
  
  'from-yellow-': 'from-orange-',
  'to-yellow-': 'to-orange-',
  'via-yellow-': 'via-orange-',
  
  'from-sky-': 'from-orange-',
  'to-sky-': 'to-orange-',
  'via-sky-': 'via-orange-',
  
  'from-violet-': 'from-orange-',
  'to-violet-': 'to-orange-',
  'via-violet-': 'via-orange-',
  
  'from-fuchsia-': 'from-orange-',
  'to-fuchsia-': 'to-orange-',
  'via-fuchsia-': 'via-orange-',
};

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let changes = 0;
  const originalContent = content;

  // Replace individual color classes
  for (const [oldColor, newColor] of Object.entries(COLOR_MAP)) {
    const regex = new RegExp(`\\b${oldColor}\\b`, 'g');
    const matches = content.match(regex);
    if (matches) {
      content = content.replace(regex, newColor);
      changes += matches.length;
    }
  }

  // Replace gradient colors
  for (const [oldGradient, newGradient] of Object.entries(GRADIENT_MAP)) {
    const regex = new RegExp(oldGradient, 'g');
    const matches = content.match(regex);
    if (matches) {
      content = content.replace(regex, newGradient);
      changes += matches.length;
    }
  }

  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    return changes;
  }

  return 0;
}

function walkDirectory(dir, filePattern = /\.(tsx?|jsx?)$/) {
  const files = fs.readdirSync(dir);
  let totalChanges = 0;
  let filesModified = 0;

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
      const result = walkDirectory(filePath, filePattern);
      totalChanges += result.totalChanges;
      filesModified += result.filesModified;
    } else if (stat.isFile() && filePattern.test(file)) {
      const changes = processFile(filePath);
      if (changes > 0) {
        console.log(`✅ ${filePath}: ${changes} replacements`);
        totalChanges += changes;
        filesModified++;
      }
    }
  }

  return { totalChanges, filesModified };
}

// 🔥 RUN THE MEGA COLOR REPLACEMENT
console.log('🔥 MEGA ORANGE + WHITE REBRAND STARTING...\n');
console.log('Converting ALL colors to Orange + White theme\n');

const srcDir = path.join(__dirname, 'packages', 'frontend', 'src');
const result = walkDirectory(srcDir);

console.log('\n✅ REBRAND COMPLETE!');
console.log(`📊 Files modified: ${result.filesModified}`);
console.log(`📊 Total color replacements: ${result.totalChanges}`);
console.log('\n🎨 Your app is now Orange + White ONLY! 🧡');
