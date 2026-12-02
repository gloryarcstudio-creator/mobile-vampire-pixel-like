#!/bin/sh
# Inlines src/*.js into one self-contained page: dist/index.html (artifact body) and dist/standalone.html
set -e
cd "$(dirname "$0")"
mkdir -p dist
ORDER="config pixelforge sprites core render input audio main"
{
  echo "<script>{"
  for f in $ORDER; do echo "// ---- $f.js ----"; cat src/$f.js; done
  echo "}</script>"
} > dist/_scripts.html
sed -e '/<!-- SCRIPTS -->/{r dist/_scripts.html' -e 'd}' src/index.template.html > dist/index.html
{
  echo '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"></head><body>'
  cat dist/index.html
  echo '</body></html>'
} > dist/standalone.html
rm dist/_scripts.html
echo built: $(wc -c < dist/index.html) bytes
