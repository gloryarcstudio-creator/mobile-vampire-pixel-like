#!/bin/bash
# (run from the repository root; then: dotnet run -c Release --project unity/Tools/JsFix -- unity/Assets/Scripts/Core Sim.NAME.cs)
# port.sh NAME FROM TO "comment": transpile core.js lines into unity/Assets/Scripts/Core/Sim/Sim.NAME.cs
name=$1; a=$2; b=$3; note=$4
out=unity/Assets/Scripts/Core/Sim/Sim.$name.cs
{
  echo "// core.js lines $a–$b: $note"
  echo "using System;"
  echo "using System.Collections.Generic;"
  echo "using static Twilight.Core.Config;"
  echo "using static Twilight.Core.JsMath;"
  echo "using static Twilight.Core.Js;"
  echo ""
  echo "#pragma warning disable IDE1006   // lower-case names, as in core.js"
  echo "namespace Twilight.Core"
  echo "{"
  echo "    public static partial class Sim"
  echo "    {"
  python3 unity/Tools/js2cs.py src/core.js $a $b | sed 's/^/        /;s/^ *$//'
  echo "    }"
  echo "}"
} > $out
wc -l $out
