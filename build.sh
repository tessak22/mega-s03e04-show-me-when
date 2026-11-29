#!/bin/sh
# Stamps the current git sha into dist/ (R6). Deploy dist/.
set -e
cd "$(dirname "$0")"
SHA=$(git rev-parse HEAD)
rm -rf dist && cp -R app dist
sed -i '' "s/__BUILD_SHA__/$SHA/g" dist/index.html
echo "built $SHA -> dist/"
