#!/bin/bash
# Build script for Chrome/Edge extension

set -e

VERSION=$(node -p "require('./manifest.json').version")

echo "Building for Chrome/Edge v$VERSION"

# Clean previous build
rm -rf build-chrome
rm -f *-chrome-*.zip

# Create build directory
mkdir -p build-chrome

# Copy extension files
echo "Copying extension files..."
cp manifest.json build-chrome/
cp -r popup build-chrome/
cp -r content-scripts build-chrome/
cp -r background build-chrome/
cp -r lib build-chrome/
cp -r icons build-chrome/

# Remove Firefox-specific settings from manifest
echo "Adapting manifest for Chrome..."
cd build-chrome
node -e "
const fs = require('fs');
const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
delete manifest.browser_specific_settings;
fs.writeFileSync('manifest.json', JSON.stringify(manifest, null, 2));
"
cd ..

# Create ZIP package
echo "Creating ZIP package..."
cd build-chrome
zip -r ../unima-cas-autologin-chrome-v${VERSION}.zip .
cd ..

echo "✓ Chrome build complete: unima-cas-autologin-chrome-v${VERSION}.zip"
