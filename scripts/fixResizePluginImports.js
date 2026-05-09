const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');

const files = [
  path.join(
    projectRoot,
    'node_modules',
    'vision-camera-resize-plugin',
    'android',
    'src',
    'main',
    'java',
    'com',
    'visioncameraresizeplugin',
    'ResizePlugin.kt',
  ),
  path.join(
    projectRoot,
    'node_modules',
    'vision-camera-resize-plugin',
    'android',
    'src',
    'main',
    'java',
    'com',
    'visioncameraresizeplugin',
    'VisionCameraResizePluginPackage.kt',
  ),
];

const replacements = [
  [
    'com.mrousavy.camera.frameprocessor.',
    'com.mrousavy.camera.frameprocessors.',
  ],
];

let patchedAny = false;

for (const filePath of files) {
  if (!fs.existsSync(filePath)) {
    continue;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  let updated = content;
  for (const [from, to] of replacements) {
    updated = updated.split(from).join(to);
  }

  if (updated !== content) {
    fs.writeFileSync(filePath, updated, 'utf8');
    patchedAny = true;
    console.log(`Patched ${path.relative(projectRoot, filePath)}`);
  }
}

if (!patchedAny) {
  console.log('No resize-plugin import patch needed.');
}
