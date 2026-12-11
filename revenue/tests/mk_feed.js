// 화면 시험용 파일 만들기: 오류 포함 가상 추출 파일(전월) — node tests/mk_feed.js 기준일 출력경로
require('../src/engine_gen.js');require('../src/engine_calc.js');require('../src/engine_feed.js');
const fs=require('fs'),RV=globalThis.RV,D=RV.gen(process.argv[2]),out=process.argv[3],m=D.M0-1,fd=fs.openSync(out,'w');
fs.writeSync(fd,'﻿');const st=RV.feedExport(D,{from:RV.ymFirst(m),to:RV.ymLast(m),bad:1},s=>fs.writeSync(fd,s));fs.closeSync(fd);
fs.writeFileSync(out.replace(/\.csv$/,'.json'),JSON.stringify(st));console.log('feed file',out,st.rows,JSON.stringify(st.bad));
