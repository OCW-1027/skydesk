/* W540-13: 給与支払報告書 提出先 市区町村 — 주소 문자열에서 시구정촌을 정식 규칙으로 뽑음.
   都道府県을 떼고 → 東京都 특별구(23구)는 구 → 시(政令市는 구를 떼고 시) → 郡 + 町村 → 町村.
   시 이름에 「市」가 들어간 곳(四日市市 · 廿日市市 · 野々市市)과 「村」 · 「町」이 들어간 시(武蔵村山市 · 町田市 등)도 맞게. */
const JP_CITY = (() => {
  const W23 = '千代田区 中央区 港区 新宿区 文京区 台東区 墨田区 江東区 品川区 目黒区 大田区 世田谷区 渋谷区 中野区 杉並区 豊島区 北区 荒川区 板橋区 練馬区 足立区 葛飾区 江戸川区'.split(' ');
  const SPC = ['四日市市', '廿日市市', '野々市市'], GUN_SHI = ['余市郡', '高市郡'];
  const PREF = /^(北海道|東京都|京都府|大阪府|[^\s都道府県]{2,3}県)/;
  function city(addr) {
    let t = String(addr || '').replace(/^\s*〒?\s*\d{3}-?\d{4}\s*/, '').replace(/[\s　]+/g, '');
    if (!t) return { ok: 0, nm: '' };
    const pm = PREF.exec(t), pref = pm ? pm[1] : ''; if (pm) t = t.slice(pref.length);
    if (pref === '東京都') { const w = W23.find(x => t.startsWith(x)); if (w) return { ok: 1, nm: pref + w, kind: 'ku' }; }
    const sp = SPC.find(x => t.startsWith(x)); if (sp) return { ok: 1, nm: pref + sp, kind: 'shi' };
    /* W541-03: 郡 이름 · 町村 이름 안의 「市」(余市郡余市町 · 中新川郡上市町 · 芳賀郡市貝町 · 西八代郡市川三郷町)도 맞게.
       郡 이름에 市가 든 것은 실제 郡(余市郡 · 高市郡)만 인정 — 鹿児島市郡元 같은 시 안 지명은 시 */
    const g = /^([^郡]+?郡)([^郡]+?[町村])/.exec(t), c = /^(.+?市)/.exec(t);
    if (g && (!g[1].includes('市') || GUN_SHI.includes(g[1]))) return { ok: 1, nm: pref + g[1] + g[2], kind: 'gun' };
    if (c) return { ok: 1, nm: pref + c[1], kind: 'shi' };
    const k = /^(.+?[町村])/.exec(t); if (k) return { ok: 1, nm: pref + k[1], kind: 'cho' };
    return { ok: 0, nm: pref };
  }
  return { city, W23 };
})();
if (typeof globalThis !== 'undefined') globalThis.JP_CITY = JP_CITY;
