---
name: optimizing-3d-models
description: Optimizes a Birjis aircraft GLB for mid-range Android phones while keeping the named teaching-part nodes, materials and glTF extras, then prints its size, triangles and which of the 100 part ids it contains. Use it when a new or changed GLB is added under assets/source-models/ or site/v2/models/.
---

# تحسين مجسّم GLB لبيرجس

شغّل هذا السكربت **بالضبط** ولا تعدّل الأمر (الخيارات ‎-kn ‎-km ‎-ke تحفظ أسماء العقد والمواد والـextras التي يعتمد عليها اختيار القطع):

```bash
bash ${CLAUDE_SKILL_DIR}/scripts/optimize.sh <in.glb> <out.glb> 0.6
```

- للنسخة الخفيفة الأولى (hero) استعمل `0.3`، وللاستكشاف (detail) `0.6`.
- الأهداف: 100–300 ألف مثلث، أقل من 200 draw call، 3–10 MB بعد الضغط.
- بعده: `npm run check:3d` وانظر للعقد الناقصة. لا تضع ملف GLB بلا سجل ترخيص في `docs/licenses/`.
- خطوات التقسيم والتسمية في `tools/3d/README.md`.
