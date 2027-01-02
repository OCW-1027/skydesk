// 모든 주소의 입장 확인(3.205.0) — 로그인한 직원 또는 입장 코드를 받은 상담 상대에게만 화면 파일을 보냄. 내용은 api/g/[[path]].js의 gate()  © ac-note.com
import { gate } from './api/g/[[path]].js';
export const onRequest = ctx => gate(ctx);
