// A lesson's elements lit in the cockpit. This is the flight lane's stand-in until the hotspot lane's spot.js (with hotmap.js: the
// regions of the displays, the notes) takes its place: the same signature, the controls of a hotspot only.
//   createSpot({ layout, rig, hits, displays, stage, ui }) → { show(ids, panel) → { ids, note_ar, note_en }, clear() }
export function createSpot({ layout, rig } = {}) {
  const rows = () => [...layout.byId.values()].filter((c) => layout.inVariant(c));
  return {
    show(ids, panel) {
      const found = [...new Set((ids || []).flatMap((id) => rows().filter((c) => c.id === id || c.hotspot === id).map((c) => c.id)))];
      if (found.length) try { rig.focus(found); } catch { /* an element with no place of its own */ }
      return { ids: found, note_ar: panel === "classic" ? "باللوحة الكلاسيكية هذا عدّاد مدوّر، وبهذه القمرة القراءة نفسها هنا." : "", note_en: panel === "classic" ? "On the classic panel this is a round gauge; this cockpit shows the same reading here." : "" };
    },
    clear() {},
  };
}
