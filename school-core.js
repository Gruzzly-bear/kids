// Schedule storage and school-site import helpers.
const LABELS={ela:'Language Arts',math:'Math',science:'Science',social:'Social Studies',stem:'STEM',tech:'Technology',pe:'Physical Education',art:'Art',spanish:'Spanish',edtech:'Ed Tech'};
const SCHEDULE_SUBJECTS=['ela','math','science','social','stem','tech','pe','art','spanish','edtech'];
const state={view:null,assignments:null,schedules:{leon:[],logan:[]},scheduledDays:{leon:{},logan:{}},scheduleDates:{leon:'',logan:''},displayCards:{leon:[],logan:[],monitor:[]},announcements:{leon:[],logan:[]},familyCalendar:[],calendarMonth:'',calendarDate:'',calendarReturnView:null,scheduleMessage:'',showEditor:false,auth:null,parentReturnSession:null,assignmentSubjectCatalogs:{leon:{added:[],hidden:[]},logan:{added:[],hidden:[]}}};
const esc=s=>String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));

const SCHOOL_LINKS={
  star:['Star Store','https://www.reachattendancerewards.org/'],
  horizon:['Horizon','https://horizon.reachcyber.org/events/?year=2026&month=10&registration=Open&my_students=1'],
  support:['Support Portal','https://login.microsoftonline.com/d2700aef-1433-4902-aa8f-3ac82615f2d9/saml2?SAMLRequest=fZJBi9swEIX%2Fim86yZYU20lEHDAJhcC2lGzbQy%2FLRB5vBLKUauRu99%2FXdli6PbRXvfe%2BN8xoRzC4m27HdPVn%2FDEipawlwphs8IfgaRwwPmL8aQ1%2BPT807JrSjXRRRARzNa8XjPmEAA%2FPmJswFDOvOM%2FiYRZZdpyQ1sPM%2B5N24dn6fLAmBgp9Ct5Zf893ai0EYM9luVrxcisUB9j0fAVmo2pZ9arbLiWKZadjw56MFAbFpeLrTSl5KTeGgzEXrrBco%2Bi3dV2Vk5VoxJOnBD41TAlVcym4UF%2BU1FWtq%2FI7y75hpGVKlQuW%2FRqcJz03NWyMXgcgS9rDgKST0Y%2Ftxwc9GTW8bet95Pb%2FzC2GFExwbL%2Bb3XqZLu4pOIgv1nc0r2JXvNd290N9mlin4%2BfgrHnNWufCy2G6RMKGpTgiyz6EOED6d7vM5fJiO94vVo0DWNd2XUQiVuzvrX%2F%2FiP1v&RelayState=EOd9iVT5dAgRun7wcqEyTE%252FFN%252BQ610lfmzkupB9i3cFReSkTrfyQh%252B8iQIbx%250AJYKG%250A'],
  focus:['Focus Parent Portal','https://rccs.focusschoolsoftware.com/focus/Modules.php?force_package=SIS&modname=misc/Portal.php']
};
function mandatoryScheduleSubject(label){const text=String(label||'').trim().replace(/^\(?optional\)?\s*[-:·]?\s*/i,'').toLowerCase();if(/^(?:physical education|physical ed|p\.?e\.?)(?:$|\s|:)/.test(text))return'pe';if(/^art(?:$|\s|:)/.test(text))return'art';if(/^(?:ed\s*tech(?:nology)?|educational\s+technology)(?:$|\s|:)/.test(text))return'edtech';if(/^stem(?:$|\s|:)/.test(text))return'stem';return''}
function copySchedule(items){return JSON.parse(JSON.stringify(items||[])).map(item=>{const copy={...item},label=String(copy.label||''),activity=/\b(?:help|small\s*group|open\s*office|office\s*hours?|mentor|club|coding)\b/i.test(label),required=['pe','art','edtech','stem'].includes(copy.subject)?copy.subject:copy.subject==='custom'&&!activity?mandatoryScheduleSubject(label):'';if(required){copy.subject=required;if(!activity)copy.optional=false}return copy})}
function loadSchedules(raw){for(const student of ['leon','logan']){const stored=raw?.[student],days={...(stored?.days||{})};if(stored?.date&&Array.isArray(stored.today))days[stored.date]=stored.today;state.scheduledDays[student]=cleanScheduledDays(days);state.scheduleDates[student]=scheduleDay();state.schedules[student]=scheduleFor(student)}}
function schedulePayload(){return Object.fromEntries(['leon','logan'].map(student=>[student,{days:cleanScheduledDays(state.scheduledDays[student])}]))}
function loadCards(raw){state.reminderDisplay={leon:raw?.reminderDisplay?.leon===true,logan:raw?.reminderDisplay?.logan===true};const defaults={leon:['🎯 Focus on today','📚 One class at a time','💧 Take a water break','⭐ You’ve got this'],logan:['🎯 Focus on today','📚 One class at a time','💧 Take a water break','⭐ You’ve got this']};for(const scope of ['leon','logan'])state.displayCards[scope]=Array.from({length:4},(_,i)=>String(raw?.[scope]?.[i]??defaults[scope][i]));state.displayCards.monitor=[];for(const student of ['leon','logan']){const saved=raw?.announcements?.[student],legacy=!Array.isArray(saved),items=Array.isArray(saved)?saved:saved&&(saved.title||saved.message)?[saved]:[];state.announcements[student]=items.slice(0,30).filter(item=>item&&typeof item==='object').map((item,index)=>({id:String(item.id||`announcement-${student}-${index}`),enabled:legacy?!!item.enabled:item.enabled!==false,title:String(item.title||'').slice(0,80),message:String(item.message||'').slice(0,240),style:['celebration','encouragement','notice'].includes(item.style)?item.style:'celebration',startsAt:/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(item.startsAt||'')?item.startsAt:''}));}}
function selectScheduleDate(date){const student=state.editorStudent||'leon';state.scheduleDates[student]=date||scheduleDay();state.schedules[student]=scheduleFor(student,state.scheduleDates[student]);state.scheduleMessage=state.scheduledDays[student]?.[state.scheduleDates[student]]?'Loaded saved day':'No schedule saved for this day';refreshScheduleEditor()}
function commitOpenSchedule(){const student=state.editorStudent||'leon',date=state.scheduleDates[student]||scheduleDay();state.scheduledDays[student][date]=copySchedule(state.schedules[student])}
function removeScheduleEntry(index){const student=state.editorStudent||'leon';state.schedules[student].splice(index,1);state.scheduleMessage='Unsaved changes';refreshScheduleEditor()}
function saveOpenSchedule(){const student=state.editorStudent||'leon',date=state.scheduleDates[student]||scheduleDay();commitOpenSchedule();state.scheduleMessage='Saved this day';return saveScheduleChanges(student,date)}
function clearOpenSchedule(){const student=state.editorStudent||'leon';state.schedules[student]=[];state.scheduleMessage='Unsaved changes';refreshScheduleEditor()}
function importModal(){return document.getElementById('import-modal')}function closeImport(){importModal()?.remove()}function normalizeTitle(value){return String(value).replace(/\*/g,'').replace(/\s+/g,' ').trim().toLowerCase()}
function importedDueDate(value){
  const iso=String(value).match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  const us=String(value).match(/\b([A-Z][a-z]{2})\s+(\d{1,2}),\s+(\d{4})\b/);
  const date=iso?new Date(`${iso[1]}-${iso[2]}-${iso[3]}T12:00:00`):us?new Date(`${us[1]} ${us[2]}, ${us[3]} 12:00:00`):null;
  return date&&!isNaN(date)?`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`:'';
}
function importedAssignmentTitle(value){
  return String(value).replace(/<[^>]*>/g,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1 ').replace(/https?:\/\/\S+/gi,'').replace(/(?:Submitted|Completed|Missing)\b[\s\S]*$/i,'').replace(/\bLate\s+[A-Z][a-z]{2},[\s\S]*$/i,'').replace(/\*/g,'').replace(/[|\t]+/g,' ').replace(/\s+/g,' ').replace(/^[-\s]+|[-\s]+$/g,'').trim();
}
function isCompletionMark(value){return /[✓✔☑✅√🗸](?:[\uFE0E\uFE0F])?/u.test(String(value))}
function assignmentScore(value){const text=String(value),fraction=text.match(/(?:^|\s)(-|\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(?:\s*(?:pts?|points?))?(?=\s|$)/i);if(fraction)return{present:true,earned:fraction[1]==='-'?null:Number(fraction[1])};const points=text.match(/\b(\d+(?:\.\d+)?)\s*(?:pts?|points?)(?=Out\b|\b)/i);return points?{present:true,earned:Number(points[1])}:null}
function assignmentImportSignals(values){const text=values.map(String).join(' '),notDone=/\b(?:not(?: yet)?|never)\s+(?:completed|submitted|done)\b|\b(?:unsubmitted|incomplete|missing)\b/i.test(text),submitted=/\bsubmitted\b/i.test(text)&&!notDone,completed=/\bcompleted\b/i.test(text)&&!notDone,late=/\blate\b/i.test(text),scores=values.map(assignmentScore).filter(Boolean),zeroPoints=scores.some(score=>score.earned===0),hasPoints=scores.some(score=>score.earned!==null),positivePoints=scores.some(score=>score.earned>0),feedback=values.some(value=>/\bview\s+feedback\b/i.test(String(value)));let status=null;if(notDone)status=false;else if(submitted||completed||isCompletionMark(text)||late&&hasPoints||positivePoints)status=true;return{status,notDone,submitted,late,hasPoints,zeroPoints,positivePoints,submittedZeroPoints:submitted&&zeroPoints,lateWithPoints:late&&hasPoints,viewFeedback:feedback}}
function mergeAssignmentSignals(previous,next){const merged={};for(const key of ['notDone','submitted','completed','late','hasPoints','zeroPoints','positivePoints','viewFeedback'])merged[key]=!!previous[key]||!!next[key];merged.lateWithPoints=merged.late&&merged.hasPoints;merged.submittedZeroPoints=merged.submitted&&merged.zeroPoints;merged.status=merged.notDone?false:merged.submitted||merged.completed||merged.lateWithPoints||merged.positivePoints||next.status===true?true:next.status===false?false:null;return merged}
function parsePastedAssignments(text){
  const lines=String(text).replace(/&#x9;/g,'\t').split(/\r?\n/).map(line=>line.trim()).filter(Boolean),items=[];
  const add=(titleText,dueText,signals)=>{const title=importedAssignmentTitle(titleText),due=importedDueDate(dueText);if(title&&due&&!/^(Assignment|Due Date|Assignment Group|Score)$/i.test(title)){const item={title,due,done:signals.status===true,statusKnown:signals.status!==null,submittedZeroPoints:signals.submittedZeroPoints,lateWithPoints:signals.lateWithPoints,viewFeedback:signals.viewFeedback};items.push(item);return item;}};
  let title='',signals=assignmentImportSignals([]),lastItem=null;
  for(const line of lines){
    const isMarkdown=line.includes('|'),cells=isMarkdown?line.split('|').map(cell=>cell.trim()):line.includes('\t')?line.split('\t').map(cell=>cell.trim()):null;
    if(cells){
      const nonempty=cells.filter(Boolean);
      if(nonempty.length>=2){
        const dueCell=nonempty.findIndex((cell,index)=>index>0&&importedDueDate(cell));
        if(dueCell>0){lastItem=add(nonempty[0],nonempty[dueCell],assignmentImportSignals(nonempty));title='';signals=assignmentImportSignals([]);continue;}
        if(/^(?:[-: ]+)$/.test(nonempty.join('')))continue;
        if(/Assignment/i.test(nonempty[0])&&/Due Date/i.test(nonempty[1]||''))continue;
      }
    }
    if(/\bview\s+feedback\b/i.test(line)){signals=mergeAssignmentSignals(signals,assignmentImportSignals([line]));if(lastItem)lastItem.viewFeedback=true;continue;}
    if(/^Late\b/i.test(line)){signals=mergeAssignmentSignals(signals,assignmentImportSignals([line]));if(lastItem&&signals.status!==null){lastItem.done=signals.status;lastItem.statusKnown=true;lastItem.lateWithPoints=signals.lateWithPoints;}continue;}
    const lineSignals=assignmentImportSignals([line]);
    if(lineSignals.status!==null&&/^(?:Late\b.*?[, :]\s*)?(?:Status:\s*)?(?:Submitted|Completed|Not(?: yet)? (?:submitted|completed|done)|Incomplete|Unsubmitted|Missing)\b/i.test(line)){signals=mergeAssignmentSignals(signals,lineSignals);if(lastItem){lastItem.done=signals.status;lastItem.statusKnown=true;lastItem.submittedZeroPoints=signals.submittedZeroPoints;}continue;}
    const due=importedDueDate(line);
    if(due){signals=mergeAssignmentSignals(signals,lineSignals);lastItem=add(title,due,signals);title='';continue;}
    if(assignmentScore(line)){signals=mergeAssignmentSignals(signals,lineSignals);if(lastItem){if(signals.status!==null){lastItem.done=signals.status;lastItem.statusKnown=true;}lastItem.submittedZeroPoints=signals.submittedZeroPoints;lastItem.lateWithPoints=signals.lateWithPoints;}continue;}
    if(isCompletionMark(line)){signals=mergeAssignmentSignals(signals,{...assignmentImportSignals([]),status:true,completed:true});if(lastItem){lastItem.done=true;lastItem.statusKnown=true;}continue;}
    if(/^(Assignments|Assignment Group|Score|Total:|Totals |View feedback|Out of |—|\d+ pts)/i.test(line))continue;
    if(!/^Brady |^Assignment\s+Due Date/i.test(line)){const candidate=importedAssignmentTitle(line);if(candidate){title=candidate;signals=assignmentImportSignals([line]);lastItem=null;}}
  }
  return [...new Map(items.map(item=>[`${normalizeTitle(item.title)}|${item.due}`,item])).values()];
}
function openImport(){const student=state.editorStudent||'leon',subject=state.editorSubject;document.body.insertAdjacentHTML('beforeend',`<section id="import-modal" class="import-modal"><div class="import-box"><button class="button light" onclick="closeImport()">Close</button><h2>Import ${student==='leon'?'Leon':'Logan'}’s ${subjectLabel(subject,student)} assignments</h2><p class="small">Due dates are imported. Submitted or completed items, positive scores, and late items with a recorded score are marked complete. A zero score alone doesn’t change completion; “Submitted” remains complete even at 0 points. Any item marked View feedback is highlighted in the preview and added to that child’s feedback check. Scores and feedback text aren’t stored.</p><textarea id="import-text" placeholder="Paste assignments here"></textarea><div class="actions import-actions"><button class="button" onclick="previewImport()">Preview import</button><button id="apply-import" class="button" onclick="applyImport()" hidden>Apply imported items and statuses</button></div><p id="import-save-progress" class="small" role="status"></p><p id="import-save-error" class="form-error" role="alert"></p><div id="import-preview"></div></div></section>`)}
function previewImport(){
  const student=state.editorStudent||'leon',subject=state.editorSubject,parsed=parsePastedAssignments(document.getElementById('import-text').value),existing=state.assignments[student][subject];
  const rows=parsed.map(item=>{const match=existing.find(x=>normalizeTitle(x.title)===normalizeTitle(item.title));let status=!match?'new':!match.due?'add-date':match.due===item.due?'unchanged':'review';if(match&&item.statusKnown&&item.done!==!!match.done&&status!=='review')status=item.done?'complete':'reopen';const willComplete=!!item.done&&(!match||!match.done),willReopen=!!match&&item.statusKnown&&!item.done&&!!match.done,feedbackNotice=!!item.viewFeedback;return {...item,status,willComplete,willReopen,willFeedbackNotice:feedbackNotice&&!match?.feedbackNotice,id:match?.id||crypto.randomUUID?.()||Date.now().toString()+Math.random()}});
  state.importRows=rows;
  const completions=rows.filter(x=>x.willComplete).length;
  document.getElementById('apply-import').hidden=!rows.some(x=>['new','add-date','complete','reopen'].includes(x.status)||x.willComplete||x.willReopen||x.willFeedbackNotice);
  document.getElementById('import-preview').innerHTML=`<h3>Preview</h3><p class="small">${rows.filter(x=>x.status==='new').length} new · ${rows.filter(x=>x.status==='add-date').length} dates to add · ${rows.filter(x=>x.status==='unchanged').length} unchanged · ${rows.filter(x=>x.status==='review').length} date changes to review${completions?' · '+completions+' to mark complete':''}${rows.filter(x=>x.willReopen).length?' · '+rows.filter(x=>x.willReopen).length+' to reopen':''}</p>${rows.map(x=>`<div class="import-row ${x.status}"><strong>${esc(x.title)}</strong><span>${x.due} · ${x.status.replace('-',' ')}${x.willComplete?' · completed/submitted → complete':''}${x.willReopen?' · not completed → reopen':''}${x.submittedZeroPoints?' · Submitted · 0 points':''}${x.viewFeedback?' · View feedback':''}</span>${x.viewFeedback?`<strong class="import-feedback-alert">⚠ Add to ${esc(student==='leon'?'Leon':'Logan')}’s feedback check${x.submittedZeroPoints?' · submitted with 0 points':''}</strong>`:''}</div>`).join('')}`;
}
async function applyImport(){
  const student=state.editorStudent||'leon',subject=state.editorSubject,rows=state.importRows||[],button=document.getElementById('apply-import'),progress=document.getElementById('import-save-progress'),errorNode=document.getElementById('import-save-error');
  if(button){button.disabled=true;button.textContent='Saving…';}if(errorNode)errorNode.textContent='';
  try{
    if(state.syncPhase==='failed'&&state.pending.length&&!await retryWrites())throw Error(state.syncError||'Could not save. Retry when the connection is available.');
    for(let index=0;index<rows.length;index++){
      const row=rows[index];if(row.saved)continue;let request=null,found=findTask(row.id);
      if(row.status==='new'){
        let x=found?.x;if(!x){x={id:row.id,title:row.title,due:row.due,done:!!row.done};state.assignments[student][subject].push(x);}
        if(row.viewFeedback)x.feedbackNotice=true;
        request=saveAssignmentChange('add',{student,subject,x});
      }else if(row.status==='add-date'&&found){found.x.due=row.due;if(row.viewFeedback)found.x.feedbackNotice=true;if(row.willFeedbackNotice)found.x.feedbackNoticeSeen=false;if(row.willComplete||row.willReopen){found.x.done=!!row.willComplete;found.x.needsHelp=false;if(!found.x.done){found.x.completedDate='';found.x.submittedDate='';}}request=saveAssignmentChange('update',found);
      }else if(found&&(row.willComplete||row.willReopen||row.willFeedbackNotice)){if(row.willComplete)found.x.done=true;if(row.willReopen){found.x.done=false;found.x.needsHelp=false;found.x.completedDate='';found.x.submittedDate='';}if(row.viewFeedback)found.x.feedbackNotice=true;if(row.willFeedbackNotice)found.x.feedbackNoticeSeen=false;request=saveAssignmentChange('status',found);}
      if(request&&!await request)throw Error(state.syncError||'Could not save this assignment. Retry the import when the connection is available.');
      row.saved=true;if(progress)progress.textContent=`Saved ${index+1} of ${rows.length} assignments…`;
    }
    closeImport();editor();
  }catch(error){if(errorNode)errorNode.textContent=`${error.message||'Could not save the import.'} Your import is still here; retry saving when ready.`;if(button)button.textContent='Retry saving';}
  finally{if(button?.isConnected)button.disabled=false;}
}
function closeScheduleImport(){document.getElementById('schedule-import-modal')?.remove()}
function openScheduleImport(){closeScheduleEditor();document.body.insertAdjacentHTML('beforeend',`<section id="schedule-import-modal" class="import-modal"><div class="import-box"><button class="button light" onclick="closeScheduleImport()">Close</button><h2>Import several schedule days</h2><p class="small">Paste the calendar copied from the class site. The preview keeps recognized required classes, including STEM, Physical Education, Art, and Ed Tech. Overlapping Ed Tech, STEM, Art, and PE classes alternate across days, preferring the later class first. Other classes are kept whenever their times don’t overlap. Help sessions, open office hours, and small groups are skipped. Other optional activities are skipped, except VEXcode and Wendy Bell, which are included as regular classes.</p><textarea id="schedule-import-text" placeholder="Paste the calendar here"></textarea><div class="actions schedule-import-actions"><button class="button" onclick="previewScheduleImport()">Build schedule preview</button><button id="add-schedule-days" class="button" onclick="applyScheduleImport()" hidden>Add these days</button></div><div id="schedule-import-preview"></div></div></section>`)}
function calendarISO(label){const now=new Date(),parsed=new Date(`${label}, ${now.getFullYear()} 12:00:00`);if(isNaN(parsed))return'';if(parsed<new Date(now.getTime()-120*86400000))parsed.setFullYear(parsed.getFullYear()+1);return `${parsed.getFullYear()}-${String(parsed.getMonth()+1).padStart(2,'0')}-${String(parsed.getDate()).padStart(2,'0')}`}
function importedSubject(line){if(/^optional classes$/i.test(line))return'optionalclasses';if(/\b(?:coding|computer coding)\b|\bclub\b/i.test(line))return'codingclub';if(/(?:Brady ELA|Kochkodin ELA|English Language Arts 4)/i.test(line))return'ela';if(/\bSocial Studies(?:\s+\d+)?\b/i.test(line))return'social';if(/\bSTEM\b/i.test(line))return'stem';if(/\bScience(?:\s+\d+)?\b/i.test(line))return'science';if(/(?:Trimble-? Math|Smith-Math|Math with Ms\. Smith)/i.test(line))return'math';if(/\bPhysical Education\b|\bPhysical Ed\b|(?:^|\s)P\.?\s*E\.?(?=$|\s)/i.test(line))return'pe';if(/\b(?:Ed\s*Tech(?:nology)?|Educational Technology)\b/i.test(line))return'edtech';if(/\bArts?\b/i.test(line)&&!/(martial|language arts)/i.test(line))return'art';if(/Spanish/i.test(line)&&/(Wittie|Elementary Spanish)/i.test(line))return'spanish';return''}
function importedMinutes(value,ampm){let [h,m]=value.split(':').map(Number);if(ampm==='PM'&&h!==12)h+=12;if(ampm==='AM'&&h===12)h=0;return h*60+m}
function minutesTime(value){return `${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`}
function lunchSlot(items){for(let start=690;start<=750;start+=15)if(items.every(x=>start+30<=x.start||start>=x.end))return start;return null}
function chooseDailyClasses(candidates,rotations={}){
  const grouped={};for(const item of candidates)(grouped[item.subject]??=[]).push(item);
  const groups=Object.values(grouped),conflictPairs=new Map(),rotatingSubjects=new Set(['edtech','stem','art','pe']);
  for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++){
    const a=candidates[i],b=candidates[j];if(a.subject===b.subject||!rotatingSubjects.has(a.subject)||!rotatingSubjects.has(b.subject)||a.start>=b.end||b.start>=a.end)continue;
    const key=[a.subject,b.subject].sort().join('|'),count=rotations[key]||0;
    const later=a.start!==b.start?(a.start>b.start?a:b):(a.subject>b.subject?a:b);
    if(!conflictPairs.has(key))conflictPairs.set(key,{key,preferred:count%2?(later===a?b:a):later,other:count%2?later:(later===a?b:a)});
  }
  const conflicts=[...conflictPairs.values()];
  let best=[],bestCount=-1,bestRotation=-Infinity,bestLater=-Infinity;
  function visit(index,chosen){
    if(index===groups.length){
      const rotationScore=conflicts.reduce((sum,pair)=>sum+(chosen.includes(pair.preferred)?1:chosen.includes(pair.other)?-1:0),0);
      const laterScore=chosen.reduce((sum,item)=>sum+item.start,0);
      if(chosen.length>bestCount||chosen.length===bestCount&&(rotationScore>bestRotation||rotationScore===bestRotation&&laterScore>bestLater)){best=[...chosen];bestCount=chosen.length;bestRotation=rotationScore;bestLater=laterScore;}return;
    }
    visit(index+1,chosen);
    for(const item of groups[index])if(chosen.every(x=>item.start>=x.end||item.end<=x.start))visit(index+1,[...chosen,item]);
  }
  visit(0,[]);
  for(const {key,preferred,other} of conflicts)if(best.includes(preferred)||best.includes(other))rotations[key]=(rotations[key]||0)+1;
  return best.sort((a,b)=>a.start-b.start);
}
function parseSchedulePaste(text,student=state.editorStudent||'leon'){
  const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),days={},skipped=[];let date='',subject='';
  for(let i=0;i<lines.length;i++){
    const line=lines[i],dated=line.match(/^(?:Yesterday|Tomorrow|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),\s+(.+)$/i);
    if(dated){date=calendarISO(dated[1]);subject='';continue}
    if(/^T?oday$/i.test(line)&&lines[i+1]){date=calendarISO(lines[++i]);subject='';continue}
    const foundSubject=importedSubject(line);if(foundSubject){subject=foundSubject;continue}
    if(/(Family Mentor|Community Portal|My Career Journey)/i.test(line)){subject='';continue}
    const time=line.match(/^(\d{1,2}:\d{2})\s*(AM|PM)\s+to\s+(\d{1,2}:\d{2})\s*(AM|PM)$/i);if(!date||!subject||!time)continue;
    const title=lines[i-1]||'',titleSubject=importedSubject(title),specialClass=/\b(?:vexcode|wendy bell)\b/i.test(title),requiredSubject=['pe','art','edtech','stem'].includes(subject)?subject:['pe','art','edtech','stem'].includes(titleSubject)?titleSubject:'',optionalClass=subject==='optionalclasses'||/\boptional class(?:es)?\b/i.test(title),supportActivity=/(help[ -]sessions?|open[ -]office|office[ -]hours?|small[ -]groups?|mentor|\bclub\b|\bcoding\b)/i.test(title),optionalLabel=/\boptional\b/i.test(title);
    if(supportActivity)continue;
    if(!specialClass&&!requiredSubject&&(optionalClass||optionalLabel||subject==='codingclub'))continue;
    const classSubject=specialClass?'codingclub':requiredSubject||subject,start=importedMinutes(time[1],time[2].toUpperCase()),end=importedMinutes(time[3],time[4].toUpperCase());
    (days[date]??=[]).push({subject:classSubject,title,start,end,optional:false});
  }
  const output={},rotations={};
  for(const day of Object.keys(days).sort()){
    const candidates=days[day],chosen=chooseDailyClasses(candidates,rotations);for(const item of candidates)if(!chosen.includes(item))skipped.push({...item,date:day,reason:'time conflict'});
    const lunch=lunchSlot(chosen);if(lunch!==null)chosen.push({subject:'break',title:'Lunch',start:lunch,end:lunch+30});
    output[day]=chosen.sort((a,b)=>a.start-b.start).map(x=>({type:x.subject==='break'?'break':'class',subject:x.subject==='break'?'break':x.subject==='codingclub'?'custom':x.subject,optional:false,label:x.subject==='codingclub'?x.title:x.subject==='spanish'?'Spanish':x.subject==='pe'?'Physical Education':x.subject==='art'?'Art':x.subject==='edtech'?'Ed Tech':x.title,time:minutesTime(x.start),endTime:minutesTime(x.end)}));
  }
  return{days:output,skipped};
}
function previewScheduleImport(){const parsed=parseSchedulePaste(document.getElementById('schedule-import-text').value),dates=Object.keys(parsed.days).sort();state.scheduleImport=parsed;document.getElementById('add-schedule-days').hidden=!dates.length;document.getElementById('schedule-import-preview').innerHTML=dates.length?`<h3>Preview</h3><p class="small">${dates.length} days found · overlapping Ed Tech, STEM, Art, and PE classes alternate, preferring the later class first. Other classes are kept when they don’t overlap.</p><div class="schedule-preview">${dates.map(date=>`<section class="due-class"><h3>${new Date(date+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'})}</h3><div class="schedule-preview-day">${parsed.days[date].map(x=>`<div class="schedule-item ${x.type==='break'?'break':''}" style="${scheduleItemStyle(x)}"><span>${esc(scheduleLabel(x,state.editorStudent||'leon'))}</span><time>${formatScheduleTime(x.time)}</time></div>`).join('')}</div></section>`).join('')}</div>${parsed.skipped.length?`<details><summary>Classes left out on a day</summary>${parsed.skipped.map(x=>`<p class="small">${esc(x.title)} on ${x.date} — ${x.reason}</p>`).join('')}</details>`:''}`:'<p class="notice">No live classes or optional sessions were found. Make sure the copied text includes the course names and meeting times.</p>'}
async function applyScheduleImport(){const student=state.editorStudent||'leon',parsed=state.scheduleImport;if(!parsed)return;for(const [date,items] of Object.entries(parsed.days)){state.scheduledDays[student][date]=copySchedule(items);await saveScheduleChanges(student,date)}state.scheduleDates[student]=Object.keys(parsed.days).sort()[0]||scheduleDay();state.schedules[student]=scheduleFor(student,state.scheduleDates[student]);state.scheduleMessage=`Imported ${Object.keys(parsed.days).length} schedule days`;closeScheduleImport();editor();openScheduleEditor()}
