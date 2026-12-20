// Static BR Code. ASCII-only fields keep TLV lengths equal to UTF-8 byte lengths.
const tlv=(id,v)=>id+String(v.length).padStart(2,'0')+v;
export function crc16(text){
 let crc=0xffff;
 for(const c of text){
  crc^=c.charCodeAt(0)<<8;
  for(let i=0;i<8;i++)crc=((crc<<1)^((crc&0x8000)?0x1021:0))&65535;
 }
 return crc.toString(16).toUpperCase().padStart(4,'0');
}
export const isEvp=k=>typeof k==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(k);
export function brcode({key,name,city,cents,txid}){
 const titular=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9 ]/g,' ').replace(/ +/g,' ').trim().slice(0,25).trim();
 if(!titular||(!isEvp(key)&&!/^([0-9]{11}|[0-9]{14})$/.test(key))||!/^[A-Z][A-Z -]{1,14}$/.test(city)||!/^[a-zA-Z0-9]{1,25}$/.test(txid)||![2590,5590].includes(cents))throw Error('invalid_charge');
 const payload='000201'+tlv('26',tlv('00','br.gov.bcb.pix')+tlv('01',key))+'520400005303986'+tlv('54',(cents/100).toFixed(2))+'5802BR'+tlv('59',titular)+tlv('60',city)+tlv('62',tlv('05',txid))+'6304';
 return payload+crc16(payload);
}
