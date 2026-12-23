/* ---------- which aircraft the site shows ----------
   The owner's decision (2026-12-23): only the Cessna 172 is on the site. The A380, 747 and 737 stay in the project as they are (models,
   parts, cockpits, flight data), but nothing on the page names them, lists them, counts them or opens them. This list is the one place
   that says so: the header selector, setAc, the parts library and its counts, Home, the flight form, the deep links and Meyslon's answers
   all ask acVis(ac) or partShown(id) (002). To bring an aircraft back, add its key here ("a380", "b747", "b737").
   window.BIRJIS_VIS, set before this script, replaces the list: the regression tests of the airliners' own content use it.
   A student's saved work that names a hidden aircraft (atlas-fav, atlas-notes, atlas-lastpart, atlas-fly-best, atlas-amm, birjis-xp ...) is
   never rewritten or deleted because of this list: it is only not shown. */
const AC_VIS=typeof window!=="undefined"&&Array.isArray(window.BIRJIS_VIS)&&window.BIRJIS_VIS.length?window.BIRJIS_VIS.slice():["c172"];
const acVis=ac=>AC_VIS.indexOf(ac)>=0;
const JETS=AC_VIS.some(ac=>ac!=="c172");   /* is any airliner on the site */
/* the tabs whose whole content is an airliner's: the materials table, the control unit (MCDU) and the electrical simulator of a transport
   aircraft. Their data and code stay; the maintenance-manual tab keeps its general part and hides its airliner task cards (160) */
const TAB_HIDE=JETS?[]:["mat","ctl","sim"];
