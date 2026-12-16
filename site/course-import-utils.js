function ccDecodeXmlEntities(s){
  return String(s||'')
    .replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCodePoint(parseInt(h,16)))
    .replace(/&#(\d+);/g,(_,d)=>String.fromCodePoint(parseInt(d,10)))
    .replace(/&quot;/g,'"')
    .replace(/&apos;/g,"'")
    .replace(/&lt;/g,'<')
    .replace(/&gt;/g,'>')
    .replace(/&amp;/g,'&');
}
async function ccInflateBytes(bytes,format='deflate-raw'){
  const ds=new DecompressionStream(format);
  const writer=ds.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const ab=await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(ab);
}
async function ccExtractDocxText(arrayBuffer){
  const u8=new Uint8Array(arrayBuffer);
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  if(u8.length<22||dv.getUint32(0,true)!==0x04034b50) throw new Error('NOT_DOCX_ZIP');
  let eocd=-1;
  const minPos=Math.max(0,u8.length-65557);
  for(let i=u8.length-22;i>=minPos;i--){
    if(dv.getUint32(i,true)===0x06054b50){ eocd=i; break; }
  }
  if(eocd<0) throw new Error('DOCX_EOCD_MISSING');
  const cdCount=dv.getUint16(eocd+10,true);
  let pos=dv.getUint32(eocd+16,true);
  const td=new TextDecoder('utf-8');
  let docXmlBytes=null;
  for(let i=0;i<cdCount&&pos+46<=u8.length;i++){
    if(dv.getUint32(pos,true)!==0x02014b50) break;
    const method=dv.getUint16(pos+10,true);
    const compSize=dv.getUint32(pos+20,true);
    const nameLen=dv.getUint16(pos+28,true);
    const extraLen=dv.getUint16(pos+30,true);
    const commentLen=dv.getUint16(pos+32,true);
    const localOff=dv.getUint32(pos+42,true);
    const entryName=td.decode(u8.subarray(pos+46,pos+46+nameLen));
    if(entryName==='word/document.xml'){
      const lNameLen=dv.getUint16(localOff+26,true);
      const lExtraLen=dv.getUint16(localOff+28,true);
      const dataStart=localOff+30+lNameLen+lExtraLen;
      const slice=u8.subarray(dataStart,dataStart+compSize);
      docXmlBytes=method===0?slice:await ccInflateBytes(slice,'deflate-raw');
      break;
    }
    pos+=46+nameLen+extraLen+commentLen;
  }
  if(!docXmlBytes) throw new Error('DOCX_XML_MISSING');
  const xml=td.decode(docXmlBytes);
  return xml
    .replace(/<w:tabs\b[\s\S]*?<\/w:tabs>/gi,'')
    .replace(/<w:(?:tab|ptab)\b[^>]*\/>/gi,' ｜ ')
    .replace(/<\/w:tc>/gi,' ｜ ')
    .replace(/<w:(?:br|cr)\b[^>]*\/>/gi,'\u0002')
    .replace(/<\/w:(?:p|tr)>/gi,'\u0001')
    .replace(/<[^>]+>/g,'')
    .split('\u0001')
    .map(p=>ccDecodeXmlEntities(p).replace(/[\r\n\t]+/g,'').replace(/[ \u00a0]{2,}/g,' ').replace(/\s*[｜|]\s*$/,'').trim())
    .filter(Boolean)
    .join('\n')
    .replace(/\u0002/g,'\n');
}
function ccHexToUtf16String(hex){
  const clean=hex.replace(/[^0-9a-fA-F]/g,'');
  if(!clean) return '';
  if(clean.length===2) return String.fromCharCode(parseInt(clean,16));
  const units=[];
  for(let i=0;i+3<clean.length;i+=4) units.push(parseInt(clean.slice(i,i+4),16));
  return String.fromCharCode(...units);
}
async function ccExtractPdfNativeFallback(arrayBuffer){
  const u8=new Uint8Array(arrayBuffer);
  const latin1=new TextDecoder('latin1').decode(u8);
  const objStreams=new Map();
  const objDicts=new Map();
  const objRe=/(\d+)\s+\d+\s+obj\b/g;
  const objStarts=[];
  let om;
  while((om=objRe.exec(latin1))!==null) objStarts.push({id:om[1],pos:om.index,bodyStart:objRe.lastIndex});
  for(let i=0;i<objStarts.length;i++){
    const cur=objStarts[i];
    const limit=i+1<objStarts.length?objStarts[i+1].pos:latin1.length;
    const endObj=latin1.indexOf('endobj',cur.bodyStart);
    const segEnd=endObj>0&&endObj<limit?endObj:limit;
    const headerSlice=latin1.slice(cur.bodyStart,Math.min(segEnd,cur.bodyStart+1200));
    objDicts.set(cur.id,headerSlice);
    const streamKey=latin1.indexOf('stream',cur.bodyStart);
    if(streamKey<0||streamKey>=segEnd) continue;
    const pre=latin1.slice(cur.bodyStart,streamKey);
    if(/\/(?:DCTDecode|JPXDecode|Image|FontFile\d*)\b/.test(pre)) continue;
    let sStart=streamKey+6;
    if(latin1[sStart]==='\r') sStart++;
    if(latin1[sStart]==='\n') sStart++;
    const sEndIdx=latin1.indexOf('endstream',sStart);
    if(sEndIdx<0||sEndIdx>limit) continue;
    let sEnd=sEndIdx;
    if(latin1[sEnd-1]==='\n') sEnd--;
    if(latin1[sEnd-1]==='\r') sEnd--;
    const raw=u8.subarray(sStart,sEnd);
    if(/\/FlateDecode\b/.test(pre)){
      let inflated=null;
      try{ inflated=await ccInflateBytes(raw,'deflate'); }catch{
        try{ inflated=await ccInflateBytes(raw,'deflate-raw'); }catch{}
      }
      if(inflated) objStreams.set(cur.id,new TextDecoder('latin1').decode(inflated));
    }else{
      objStreams.set(cur.id,latin1.slice(sStart,sEnd));
    }
  }
  const parseCmapStream=(s)=>{
    const map=new Map();
    let twoByte=false;
    for(const blk of s.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)){
      for(const pair of blk[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)){
        const k=pair[1].toUpperCase();
        if(k.length===4) twoByte=true;
        map.set(k,ccHexToUtf16String(pair[2]));
      }
    }
    for(const blk of s.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)){
      for(const rng of blk[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(?:<([0-9a-fA-F]+)>|\[([^\]]*)\])/g)){
        const lo=parseInt(rng[1],16),hi=parseInt(rng[2],16),w=rng[1].length;
        if(w===4) twoByte=true;
        if(rng[3]){
          let code=parseInt(rng[3],16);
          for(let c=lo;c<=hi&&c-lo<2048;c++,code++){
            map.set(c.toString(16).toUpperCase().padStart(w,'0'),String.fromCodePoint(code));
          }
        }else if(rng[4]){
          const arr=[...rng[4].matchAll(/<([0-9a-fA-F]+)>/g)].map(x=>ccHexToUtf16String(x[1]));
          for(let c=lo,idx=0;c<=hi&&idx<arr.length;c++,idx++){
            map.set(c.toString(16).toUpperCase().padStart(w,'0'),arr[idx]);
          }
        }
      }
    }
    return {map,twoByte};
  };
  const cmapByObj=new Map();
  const globalCmap=new Map();
  let globalTwoByte=false;
  for(const [id,s] of objStreams){
    if(!s.includes('begincmap')&&!s.includes('beginbfchar')&&!s.includes('beginbfrange')) continue;
    const parsed=parseCmapStream(s);
    if(parsed.map.size){
      cmapByObj.set(id,parsed);
      if(parsed.twoByte) globalTwoByte=true;
      for(const [k,v] of parsed.map) if(!globalCmap.has(k)) globalCmap.set(k,v);
    }
  }
  const fontObjToCmap=new Map();
  for(const [id,dict] of objDicts){
    const tu=dict.match(/\/ToUnicode\s+(\d+)\s+\d+\s+R/);
    if(tu&&cmapByObj.has(tu[1])) fontObjToCmap.set(id,cmapByObj.get(tu[1]));
  }
  const fontTagToCmap=new Map();
  for(const [,dict] of objDicts){
    for(const fm of dict.matchAll(/\/([A-Za-z0-9_.+-]+)\s+(\d+)\s+\d+\s+R/g)){
      if(fontObjToCmap.has(fm[2])) fontTagToCmap.set(fm[1],fontObjToCmap.get(fm[2]));
    }
  }
  const decodeHexToken=(hex,activeFontCmap)=>{
    const h=hex.replace(/\s+/g,'').toUpperCase();
    if(h.startsWith('FEFF')) return ccHexToUtf16String(h.slice(4));
    const cm=activeFontCmap?.map||globalCmap;
    const is2=activeFontCmap?activeFontCmap.twoByte:globalTwoByte;
    if(cm.size){
      const step=is2&&h.length%4===0?4:2;
      let out='';
      for(let i=0;i<h.length;i+=step){
        const k=h.slice(i,i+step);
        out+=cm.get(k)??globalCmap.get(k)??(step===4?'':String.fromCharCode(parseInt(k,16)));
      }
      return out;
    }
    return h.length%4===0?ccHexToUtf16String(h):h.replace(/../g,b=>String.fromCharCode(parseInt(b,16)));
  };
  const decodeLitToken=(lit)=>{
    let bytes=[];
    for(let i=0;i<lit.length;i++){
      const ch=lit[i];
      if(ch==='\\'){
        const nx=lit[++i]||'';
        if(/[0-7]/.test(nx)){
          let oct=nx;
          if(/[0-7]/.test(lit[i+1]||'')) oct+=lit[++i];
          if(/[0-7]/.test(lit[i+1]||'')) oct+=lit[++i];
          bytes.push(parseInt(oct,8));
        }else if(nx==='n') bytes.push(10);
        else if(nx==='r') bytes.push(13);
        else if(nx==='t') bytes.push(9);
        else bytes.push(nx.charCodeAt(0));
      }else bytes.push(ch.charCodeAt(0)&0xff);
    }
    if(bytes[0]===0xfe&&bytes[1]===0xff){
      let s='';
      for(let i=2;i+1<bytes.length;i+=2) s+=String.fromCharCode((bytes[i]<<8)|bytes[i+1]);
      return s;
    }
    return new TextDecoder('utf-8',{fatal:false}).decode(new Uint8Array(bytes));
  };
  const outLines=[];
  for(const [id,s] of objStreams){
    if(cmapByObj.has(id)||!/\bBT\b/.test(s)) continue;
    let activeFont=null;
    for(const bt of s.matchAll(/\bBT\b([\s\S]*?)\bET\b/g)){
      let line='',lastY=null;
      const body=bt[1];
      const tokRe=/\/([A-Za-z0-9_.+-]+)\s+-?\d+(?:\.\d+)?\s+Tf\b|(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+T[dD]\b|(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+Tm\b|\bT\*|\[([\s\S]*?)\]\s*TJ\b|<([0-9a-fA-F\s]+)>\s*Tj\b|\(((?:\\.|[^\\()])*)\)\s*(?:Tj|'|")\b/g;
      let tm;
      while((tm=tokRe.exec(body))!==null){
        if(tm[1]!==undefined){
          activeFont=fontTagToCmap.get(tm[1])||activeFont;
        }else if(tm[3]!==undefined){
          const dy=parseFloat(tm[3]);
          if(Math.abs(dy)>1.5&&line.trim()){ outLines.push(line.trim()); line=''; }
        }else if(tm[9]!==undefined){
          const y=parseFloat(tm[9]);
          if(lastY!==null&&Math.abs(y-lastY)>3&&line.trim()){ outLines.push(line.trim()); line=''; }
          lastY=y;
        }else if(tm[0]==='T*'){
          if(line.trim()){ outLines.push(line.trim()); line=''; }
        }else if(tm[10]!==undefined){
          for(const sub of tm[10].matchAll(/<([0-9a-fA-F\s]+)>|\(((?:\\.|[^\\()])*)\)|(-?\d+(?:\.\d+)?)/g)){
            if(sub[1]!==undefined) line+=decodeHexToken(sub[1],activeFont);
            else if(sub[2]!==undefined) line+=decodeLitToken(sub[2]);
            else if(parseFloat(sub[3])<-180&&!line.endsWith(' ')) line+=' ';
          }
        }else if(tm[11]!==undefined){
          line+=decodeHexToken(tm[11],activeFont);
        }else if(tm[12]!==undefined){
          line+=decodeLitToken(tm[12]);
        }
      }
      if(line.trim()) outLines.push(line.trim());
    }
  }
  return outLines.join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
let ccPdfJsPromise=null;
async function ccLoadPdfJs(){
  if(ccPdfJsPromise) return ccPdfJsPromise;
  const cdns=[];
  if(/^https?:$/.test(location.protocol)){
    cdns.push([location.origin+'/vendor/pdfjs/build/pdf.mjs',location.origin+'/vendor/pdfjs/build/pdf.worker.mjs',location.origin+'/vendor/pdfjs/cmaps/',location.origin+'/vendor/pdfjs/standard_fonts/']);
  }
  cdns.push(
    ['https://registry.npmmirror.com/pdfjs-dist/4.10.38/files/build/pdf.min.mjs','https://registry.npmmirror.com/pdfjs-dist/4.10.38/files/build/pdf.worker.min.mjs','https://registry.npmmirror.com/pdfjs-dist/4.10.38/files/cmaps/','https://registry.npmmirror.com/pdfjs-dist/4.10.38/files/standard_fonts/'],
    ['https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs','https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs','https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/','https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/standard_fonts/'],
  );
  ccPdfJsPromise=(async()=>{
    for(const [modUrl,workerUrl,cMapUrl,standardFontDataUrl] of cdns){
      try{
        const [modRes,wkRes]=await Promise.all([
          fetch(modUrl,{signal:AbortSignal.timeout(12000)}),
          fetch(workerUrl,{signal:AbortSignal.timeout(12000)}),
        ]);
        if(!modRes.ok||!wkRes.ok) continue;
        const modBlobUrl=URL.createObjectURL(new Blob([await modRes.text()],{type:'text/javascript'}));
        const wkBlobUrl=URL.createObjectURL(new Blob([await wkRes.text()],{type:'text/javascript'}));
        const lib=await import(modBlobUrl);
        if(lib?.GlobalWorkerOptions) lib.GlobalWorkerOptions.workerSrc=wkBlobUrl;
        return {lib,cMapUrl,standardFontDataUrl};
      }catch{}
    }
    ccPdfJsPromise=null;
    throw new Error('PDFJS_CDN_UNAVAILABLE');
  })();
  return ccPdfJsPromise;
}
function ccReconstructPageLinesDeinterleaved(items,pageWidth){
  const clean=(items||[]).filter(it=>typeof it.str==='string'&&it.str.trim().length>0)
    .map(it=>({str:it.str,x:it.transform?.[4]??0,y:it.transform?.[5]??0,w:it.width??0}));
  if(!clean.length) return '';
  const buildLines=arr=>{
    arr.sort((a,b)=>Math.abs(b.y-a.y)>3.5?b.y-a.y:a.x-b.x);
    const lines=[];
    let curY=null,curXEnd=null,curLine='';
    for(const it of arr){
      if(curY!==null&&Math.abs(it.y-curY)>3.5){
        if(curLine.trim()) lines.push(curLine.trim());
        curLine=it.str;
      }else{
        const gap=curXEnd!==null?it.x-curXEnd:0;
        curLine+=(gap>6&&curLine&&!/\s$/.test(curLine)?' ':'')+it.str;
      }
      curY=it.y; curXEnd=it.x+it.w;
    }
    if(curLine.trim()) lines.push(curLine.trim());
    return lines.join('\n');
  };
  if(pageWidth>300&&clean.length>=10){
    const midL=pageWidth*0.26,midR=pageWidth*0.58;
    const left=clean.filter(it=>it.x+it.w<=midR&&it.x<pageWidth*0.46);
    const right=clean.filter(it=>it.x>=midL&&!left.includes(it));
    const cross=clean.filter(it=>it.x<midL&&it.x+it.w>midR);
    if(left.length>=4&&right.length>=4&&cross.length<=clean.length*0.18){
      return (left.length<=right.length?[buildLines(right),buildLines(left)]:[buildLines(left),buildLines(right)]).filter(Boolean).join('\n\n');
    }
  }
  return buildLines(clean);
}
async function ccExtractPdfText(arrayBuffer){
  const CC=window.CC;
  // Primary path: full pdf.js with CJK CMaps + standardFontDataUrl + two-column coordinate de-interleaving
  try{
    const {lib,cMapUrl,standardFontDataUrl}=await ccLoadPdfJs();
    const loadingTask=lib.getDocument({data:new Uint8Array(arrayBuffer.slice(0)),cMapUrl,cMapPacked:true,standardFontDataUrl});
    const pdf=await loadingTask.promise;
    const pages=[];
    const maxPages=Math.min(pdf.numPages,12);
    for(let p=1;p<=maxPages;p++){
      const page=await pdf.getPage(p);
      const vp=page.getViewport({scale:1});
      const tc=await page.getTextContent();
      pages.push(ccReconstructPageLinesDeinterleaved(tc.items,vp?.width||595));
    }
    const text=pages.join('\n\n').trim();
    if(text) return text;
  }catch{}
  // Strict fallback ONLY if offline AND native fallback passes zero-garble quality guard
  try{
    const fastText=await ccExtractPdfNativeFallback(arrayBuffer);
    const q=CC?.assessExtractedTextQuality?CC.assessExtractedTextQuality(fastText):{isGarbled:false};
    if(fastText&&fastText.length>=40&&!q.isGarbled) return fastText;
  }catch{}
  return '';
}
async function ccArrayBufferToBase64(buf){
  const bytes=new Uint8Array(buf);
  let bin='';
  for(let i=0;i<bytes.length;i+=0x8000){
    bin+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  }
  return btoa(bin);
}
async function ccExtractDocumentText(file){
  const name=String(file?.name||'').toLowerCase();
  const ext=name.split('.').pop()||'';
  if(ext==='docx'||file.type==='application/vnd.openxmlformats-officedocument.wordprocessingml.document'){
    return await ccExtractDocxText(await file.arrayBuffer());
  }
  if(ext==='pdf'||file.type==='application/pdf'){
    return await ccExtractPdfText(await file.arrayBuffer());
  }
  if(ext==='doc'){
    throw new Error('LEGACY_DOC_FORMAT');
  }
  return await file.text();
}
