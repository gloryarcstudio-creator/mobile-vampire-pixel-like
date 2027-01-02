#!/bin/bash
# (run from the repository root; then: dotnet run -c Release --project unity/Tools/JsFix -- unity/Assets/Scripts/Core Render.NAME.cs)
# port_render.sh NAME FROM TO "comment": transpile lines of render.js's createRenderer body (dedented: the body starts on
# render.js line 26, so body line N is render.js line N + 25) into unity/Assets/Scripts/Core/Draw/Render.NAME.cs
name=$1; a=$2; b=$3; note=$4
body=/tmp/render-body.js
sed -n 26,7155p src/render.js | sed 's/^  //' > $body
out=unity/Assets/Scripts/Core/Draw/Render.$name.cs
{
  echo "// render.js lines $((a + 25))–$((b + 25)): $note"
  echo "using System;"
  echo "using System.Collections.Generic;"
  echo "using static Twilight.Core.Config;"
  echo "using static Twilight.Core.JsMath;"
  echo "using static Twilight.Core.Js;"
  echo "using static Twilight.Core.Sim;"
  echo ""
  echo "#pragma warning disable IDE1006   // lower-case names, as in render.js"
  echo "namespace Twilight.Core"
  echo "{"
  echo "    public static partial class Render"
  echo "    {"
  JS2CS_MODE=render python3 unity/Tools/js2cs.py $body $a $b | sed 's/^/        /;s/^ *$//'
  echo "    }"
  echo "}"
} > $out
wc -l $out
