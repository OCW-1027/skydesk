// 모든 주소의 입장 확인(3.205.0) — 로그인한 직원 또는 입장 코드를 받은 상담 상대에게만 화면 파일을 보냄. 내용은 api/g/[[path]].js의 gate()  © ac-note.com
import { gate } from './api/g/[[path]].js';
import { revenueGate } from '../revenue/gate/skin.js';   // Revenue 입장 화면의 모양(예전 로그인 화면과 같게). 확인은 gate()가 그대로 함
export const onRequest = ctx => revenueGate(ctx, gate);
