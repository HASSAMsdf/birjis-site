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
/* ---------- the old flat cockpit ----------
   The Cessna has one cockpit, the 3D one (186t; docs/cockpit-unify-contract.md). The flat panel (186k) and the old Cessna flight with its strip
   (186m, 186n, 186o) stay in the project and come back only with ?flat=1 in the address or localStorage birjis-flat = "1": their tests run so */
const C7_FLAT=(()=>{ try{ return /[?&]flat=1\b/.test(location.search)||localStorage.getItem("birjis-flat")==="1"; }catch(e){ return false; } })();
/* ---------- which library lessons the site shows ----------
   The owner's prompt 5 (2026-12-23): a library lesson whose subject belongs to other aircraft is hidden with the airliners, by a mark and
   never by deleting or moving it: a student's progress, notes, stars and review box are saved by the lesson's place in its book ("itf:8").
   The marks are LES_HIDE (000-visible~lessons.gen.js, written from content/legacy/lesson-class.json by tools/legacy/lesson_class.mjs).
   Every list, count, search, quiz pool and link asks lesOn(book,index); the number a student reads is the lesson's number among the shown
   ones (lesNo). With the airliners back on the site (JETS) every lesson shows. */
const lesOn=(b,i)=>JETS||!LES_HIDE[b]||LES_HIDE[b].indexOf(+i)<0;
const lesN=b=>(LESSONS[b]||[]).reduce((a,l,i)=>a+(lesOn(b,i)?1:0),0);
/* the order a book is read in. A new Cessna lesson always joins its book at the end, because progress is saved by the place; when its unit
   began earlier in the book it is still listed, numbered and walked with its unit */
const LES_ORD={};
const lesOrd=b=>{ const L=LESSONS[b]||[], c=LES_ORD[b]; if(c&&c.length===L.length) return c; const u=l=>l&&l.mod?+String(l.mod).slice(1)||0:0;
  return LES_ORD[b]=L.map((l,i)=>i).sort((x,y)=>u(L[x])-u(L[y])||x-y); };
const lesNo=(b,i)=>{ let n=0; for(const k of lesOrd(b)){ if(lesOn(b,k)) n++; if(k===+i) break; } return n; };
/* the next shown lesson of the book after (d=1) or before (d=-1) lesson i, or -1 */
const lesStep=(b,i,d)=>{ const o=lesOrd(b); for(let k=o.indexOf(+i)+d;k>=0&&k<o.length;k+=d) if(lesOn(b,o[k])) return o[k]; return -1; };
/* [book, index] of the lesson itself, or of the nearest shown one: an old link or «last lesson» can name a hidden lesson */
const lesNear=(b,i)=>{ i=+i; if(lesOn(b,i)) return [b,i]; let k=lesStep(b,i,1); if(k<0) k=lesStep(b,i,-1); if(k>=0) return [b,k];
  const o=Object.keys(LESSONS).find(x=>lesN(x)); return o?[o,lesOn(o,0)?0:lesStep(o,0,1)]:[b,i]; };
