import { envelope,nextBatch } from '../supabase/functions/gmail/engine.mjs';
const check=(ok,name)=>{if(!ok)throw Error(name)};
const record=id=>({id,internalDate:id==='old'?'999':'1000',snippet:'test',payload:{headers:[{name:'From',value:'sample@example.invalid'}]}});
const item=envelope(record('a'),1000,'box');
check(item.id==='gmail:box:a'&&item.receivedAt==='1970-01-01T00:00:01.000Z'&&item.from==='sample@example.invalid','envelope');
check(!envelope(record('old'),1000,'box'),'cutoff');
check(!envelope({...record('a'),labelIds:['SENT']},1000,'box'),'exclude outgoing');
const ids=Array.from({length:12},(_,i)=>String(i));
const get=async path=>path.startsWith('history?')?
 {history:[{id:'2',messagesAdded:[...ids,'0'].map(id=>({message:{id}}))}],historyId:'9',nextPageToken:'more'}:
 record(path.split('/')[1].split('?')[0]);
const batch=await nextBatch({history:'1'},1000,'box',get);
check(batch.messages.length===10&&batch.more,'bounded batch');
const next=await nextBatch(batch.next,1000,'box',get);
check(next.messages.length===2&&next.next.history==='2'&&next.more,'duplicate and pending ids');
const recover=async path=>path.startsWith('history?')?null:path==='profile'?{historyId:'7'}:
 path.startsWith('messages?')?{messages:[{id:'old'},{id:'fresh'}]}:get(path);
const recovered=await nextBatch({history:'1'},1000,'box',recover);
check(recovered.messages.length===1&&recovered.messages[0].id.endsWith(':fresh')&&recovered.next.history==='7','expired history');
