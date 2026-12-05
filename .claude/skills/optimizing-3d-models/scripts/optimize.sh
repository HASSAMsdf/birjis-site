#!/bin/bash
# Optimizes a GLB for phones while KEEPING the named part nodes, materials and extras (part_id, system, explode_*).
# usage: optimize.sh in.glb out.glb [simplify_ratio=0.6]
set -euo pipefail
IN="$1"; OUT="$2"; SI="${3:-0.6}"
npx --no-install gltfpack -i "$IN" -o "$OUT" -kn -km -ke -cc -si "$SI"
node "$(dirname "$0")/../../../../tools/3d/inspect.mjs" "$OUT"
