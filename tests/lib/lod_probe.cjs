// lesson of the day over two years of days, the daily plan and the journey's book list, in the page (186l C7): a Cessna lesson this copy
// does not show (c7lShown) never comes up. same = the days whose pick equals the walk over the 14 library books alone, i.e. the pick
// from before the Cessna books were added (a copy that shows no Cessna lesson must keep it on every day). Used by regression.js, c172_test.js and review_book_test.js.
module.exports.LOD_PROBE = `(()=>{ const o=Date.now, t0=o.call(Date), bad=[], c7=new Set(); let same=0;
  const lib=()=>{ const bs=Object.keys(LESSONS).filter((b)=>LESSONS[b].length&&LBOOK[b].ac!=="c172"), tot=bs.reduce((a,b)=>a+LESSONS[b].length,0); let k=uiHash(tot,7); for(const b of bs){ if(k<LESSONS[b].length) return b+":"+k; k-=LESSONS[b].length; } return ""; };
  try{ for(let d=0;d<730;d++){ Date.now=()=>t0+d*864e5; const r=uiLessonOfDay(), k=r?r.b+":"+r.i:""; if(!r||!c7lShown(r.b,r.i)) bad.push(k); if(/^c7/.test(k)) c7.add(LESSONS[r.b][r.i].id); if(k===lib()) same++; } }finally{ Date.now=o; }
  const plan=nextLessons(600), dash=dashHTML().match(/class="dbk" data-dbook="c7[ep]"/g)||[];
  return { bad, same, c7:[...c7].sort(), planBad:plan.filter(([b,i])=>!c7lShown(b,i)).map((x)=>x.join(":")), planC7:plan.filter(([b])=>/^c7/.test(b)).map(([b,i])=>LESSONS[b][i].id), dash:dash.length }; })()`;
