function partText(part,type) {
 if(!part||part.filename||part.mimeType==='message/rfc822')return '';
 if(part.mimeType===type&&part.body?.data){
  const raw=part.body.data.slice(0,32000).replaceAll('-','+').replaceAll('_','/');
  const text=new TextDecoder().decode(Uint8Array.from(atob(raw),x=>x.charCodeAt(0)));
  return type==='text/html'?text.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
   .replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&'):text;
 }
 for(const child of part.parts||[]){
  const result=partText(child,type);
  if(result.trim())return result;
 }
 return '';
}
export function envelope(item,cutoff,mailbox){
 const received=Number(item.internalDate);
 if(!Number.isFinite(received)||received<cutoff||
  item.labelIds?.some(l=>['SPAM','TRASH','DRAFT','SENT'].includes(l)))return null;
 const part=item.payload;
 const header=key=>String(part?.headers?.find(h=>h.name.toLowerCase()===key)?.value||'').slice(0,500);
 const body=partText(part,'text/plain')||partText(part,'text/html');
 const text=(body||item.snippet||'').trim();
 return {id:'gmail:'+mailbox+':'+item.id,receivedAt:new Date(received).toISOString(),
  subject:header('subject'),from:header('from'),
  text:text.slice(0,6000),truncated:!body||text.length>6000||header('subject').length>280};
}
// Stage progress but never advance the durable cursor before a client acknowledgment.
export async function nextBatch(cursor,cutoff,mailbox,get){
 let ids,next;
 if(cursor.remaining){
  ids=cursor.remaining;next=cursor.after;
 }else if(cursor.scan){
  const q=new URLSearchParams({maxResults:'10',q:'after:'+(Math.floor(cutoff/1000)-1)});
  if(cursor.page)q.set('pageToken',cursor.page);
  const result=await get('messages?'+q);
  if(!result&&cursor.page)return nextBatch({scan:cursor.scan},cutoff,mailbox,get);
  if(!result)throw Error('Recovery unavailable');
  ids=(result.messages||[]).map(m=>m.id);
  next=result.nextPageToken?{scan:cursor.scan,page:result.nextPageToken}:{history:cursor.scan};
 }else{
  const q=new URLSearchParams({maxResults:'10',startHistoryId:cursor.history,historyTypes:'messageAdded'});
  const result=await get('history?'+q);
  if(!result){
   const watermark=(await get('profile')).historyId;
   if(!watermark)throw Error('Missing history');
   return nextBatch({scan:watermark},cutoff,mailbox,get);
  }
  const rows=result.history||[];
  ids=rows.flatMap(h=>(h.messagesAdded||[]).map(m=>m.message.id));
  const history=result.nextPageToken?rows.at(-1)?.id:result.historyId;
  if(!history)throw Error('Missing history');
  next={history,more:!!result.nextPageToken};
 }
 ids=[...new Set(ids)];
 if(ids.length>10)next={remaining:ids.slice(10),after:next};
 const messages=[];
 for(const id of ids.slice(0,10)){
  const record=await get('messages/'+encodeURIComponent(id)+'?format=full');
  if(!record)continue;
  const message=envelope(record,cutoff,mailbox);
  if(message)messages.push(message);
 }
 return {messages,next,more:Boolean(next.more||next.scan||next.remaining)};
}
