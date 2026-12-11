// VELA AIR 공통 기준 자료 내보내기 — node tools/export_master.js <빌드> > dist/vela_master.json
// 내용은 src/engine_master.js의 RV.masterOf(화면 내려받기와 같은 함수). 여기서는 엔진 기본값(source 'build')
require('../src/engine_gen.js');require('../src/engine_calc.js');require('../src/engine_feed.js');require('../src/engine_bsp.js');require('../src/engine_cc.js');require('../src/engine_master.js');
process.stdout.write(globalThis.RV.masterOf(process.argv[2]||''));
