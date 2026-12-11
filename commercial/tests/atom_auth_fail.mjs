// S45-04 원자 갱신 단위 시험: 같은 초기 값에서 여러 UPSERT가 순서대로 실행되어도 수가 정확한지(node:sqlite)
import { DatabaseSync } from 'node:sqlite';
const db=new DatabaseSync(':memory:');db.exec('CREATE TABLE auth_fail(k TEXT PRIMARY KEY, n INTEGER, until INTEGER, first INTEGER)');
const ip=db.prepare(`INSERT INTO auth_fail(k, n, until, first) VALUES(?1, 1, 0, ?2) ON CONFLICT(k) DO UPDATE SET n = auth_fail.n + 1,
        until = CASE WHEN auth_fail.n + 1 >= 5 THEN ?2 + 3600000 WHEN auth_fail.n + 1 >= 3 THEN ?2 + 600000 ELSE 0 END`);
const gl=db.prepare(`INSERT INTO auth_fail(k, n, until, first) VALUES(?1, 1, 0, ?2) ON CONFLICT(k) DO UPDATE SET
        n = CASE WHEN ?2 - auth_fail.first < 3600000 THEN auth_fail.n + 1 ELSE 1 END,
        first = CASE WHEN ?2 - auth_fail.first < 3600000 THEN auth_fail.first ELSE ?2 END,
        until = CASE WHEN ?2 - auth_fail.first < 3600000 AND auth_fail.n + 1 >= 20 THEN ?2 + 3600000 ELSE 0 END`);
const t=1e12;for(let i=0;i<7;i++)ip.run('r:a',t+i);for(let i=0;i<25;i++)gl.run('r:*',t+i);
const a=db.prepare('SELECT * FROM auth_fail WHERE k=?').get('r:a'),g=db.prepare('SELECT * FROM auth_fail WHERE k=?').get('r:*');
gl.run('r:*',t+3600000+5);const g2=db.prepare('SELECT * FROM auth_fail WHERE k=?').get('r:*');
const ok=a.n===7&&a.until===t+6+3600000&&g.n===25&&g.until===t+24+3600000&&g.first===t&&g2.n===1&&g2.until===0&&g2.first===t+3600000+5;
console.log(JSON.stringify({a,g,g2}));console.log(ok?'ATOM PASS':'ATOM FAIL');
