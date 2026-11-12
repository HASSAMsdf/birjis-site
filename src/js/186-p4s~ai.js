/* ---------- AI: one shared sample capability for the chat tab ---------- */
let SAMPLE;
async function getSample(){
  if(SAMPLE!==undefined) return SAMPLE;
  try{ SAMPLE = (window.claude && window.claude.use) ? ((await window.claude.use("sample"))||null) : null; }catch(e){ SAMPLE=null; }
  try{ if(SAMPLE&&typeof ilWrapSample==="function") SAMPLE=ilWrapSample(SAMPLE); }catch(e){}   /* English site: every AI prompt gets a reply-language line (x_i18n.js) */
  return SAMPLE;
}
