// 시험용 BSP 보고 파일: node tests/mk_bsp.js <기준일> <출력.csv> — BSP 한국 최근 주기의 가상 파일에서 일치하는 발권 1건의 순액을 10,000원 낮춘다(기대값은 .json)
for(const f of ['gen','calc','feed','bsp','cc','auth','ops','x15'])require('../src/engine_'+f+'.js');
const RV=globalThis.RV,fs=require('fs'),[asof,out]=process.argv.slice(2),D=RV.gen(asof),S=RV.newState(),L=RV.build(D,S);
const P=RV.bspPers(D,'BSPKR',1)[0],x=RV.bspExport(D,'BSPKR',P.key),R0=RV.bspRecon(D,S,L,RV.bspParse(x.text)),row=R0.rows.find(r=>r.k==='ok'&&r.ty==='SALE'),ls=x.text.split('\r\n');
const li=ls.findIndex(l=>l.split(',')[3]===row.tk&&l.split(',')[2]==='SALE');ls[li]=ls[li].replace(/,("?)([\d,]+)\1,(CC|CA),$/,(m,q,n,f)=>',"'+(+n.replace(/,/g,'')-10000).toLocaleString('en-US')+'",'+f+',');
fs.writeFileSync(out,'﻿'+ls.join('\r\n'));fs.writeFileSync(out.replace(/\.csv$/,'.json'),JSON.stringify({tk:row.tk,amt:R0.sum.amt+1,ok:R0.sum.ok-1,rows:x.rows}));
