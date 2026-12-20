import QRCode from './qr-matrix.mjs';
const u32=n=>[n>>>24,(n>>>16)&255,(n>>>8)&255,n&255];
function chunk(type,body){
 const bytes=[...new TextEncoder().encode(type),...body];
 let c=0xffffffff;
 for(const byte of bytes){c^=byte;for(let n=0;n<8;n++)c=(c>>>1)^((c&1)?0xedb88320:0)}
 return [...u32(body.length),...bytes,...u32(~c)];
}
export async function png(data){
 const q=new QRCode(0,0);q.addData(data);q.make();
 const scale=10, size=(q.getModuleCount()+8)*scale;
 const raw=new Uint8Array((size+1)*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  raw[y*(size+1)+1+x]=q.modules[Math.floor(y/scale)-4]?.[Math.floor(x/scale)-4]?0:255;
 }
 const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'));
 const compressed=new Uint8Array(await new Response(stream).arrayBuffer());
 return new Uint8Array([137,80,78,71,13,10,26,10,...chunk('IHDR',[...u32(size),...u32(size),8,0,0,0,0]),...chunk('IDAT',compressed),...chunk('IEND',[])]);
}
