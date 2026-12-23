import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

// Produces an older-reader view of an exported backup. The original remains the recovery source.
export function legacyCopy(exported) {
  if (!exported.records || typeof exported.records !== 'object') throw Error('Choose a VALDRÆX JSON export.');
  const copy=structuredClone(exported);
  for(const [key,t] of Object.entries(copy.records)){
    if(key.startsWith('plan~')){delete copy.records[key];continue}
    if(!key.startsWith('trade~') || t.version!==2)continue;
    if(t.legacyOriginal){copy.records[key]=t.legacyOriginal;continue}
    if(['Missed','Backtested'].includes(t.kind)){delete copy.records[key];continue}
    // Legacy readers subtract costs from pnl. Net is already reconciled in the v2 record.
    copy.records[key]={...t,pnl:t.netValue??'',fees:0,slippage:0};
  }
  return copy;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2]||!process.argv[3])throw Error('Pass input JSON and a new output JSON path.');
  await writeFile(process.argv[3],JSON.stringify(legacyCopy(JSON.parse(await readFile(process.argv[2],'utf8'))),null,2),{flag:'wx'});
}
