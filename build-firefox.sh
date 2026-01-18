#!/bin/bash
# Build script for Firefox extension

set -e

VERSION=$(node -p "require('./manifest.json').version")

echo "Building for Firefox v$VERSION"

# Clean previous build
rm -rf build-firefox
rm -f *-firefox-*.zip

# Create build directory
mkdir -p build-firefox

# Copy extension files
echo "Copying extension files..."
cp manifest.json build-firefox/
cp -r popup build-firefox/
cp -r content-scripts build-firefox/
cp -r background build-firefox/
cp -r lib build-firefox/
cp -r icons build-firefox/

# Adapt manifest for Firefox (change service_worker to scripts)
echo "Adapting manifest for Firefox..."
cd build-firefox
node -e "
const fs = require('fs');
const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
if (manifest.background && manifest.background.service_worker) {
  manifest.background = {
    scripts: [manifest.background.service_worker]
  };
}
fs.writeFileSync('manifest.json', JSON.stringify(manifest, null, 2));
"
cd ..

# Create ZIP package
echo "Creating ZIP package..."
cd build-firefox
zip -r ../unima-cas-autologin-firefox-v${VERSION}.zip .
cd ..

echo "✓ Firefox build complete: unima-cas-autologin-firefox-v${VERSION}.zip"
