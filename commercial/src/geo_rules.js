/* 3.192.0 행정구역 판정 — 서버(출퇴근)와 시험이 함께 사용. 고리 = [x0,y0,dx,dy,…](도 × s의 정수 차이값). 여러 고리는 짝홀 규칙(구멍 · 섬) */
const GEOR=(()=>{
  const RD=Math.PI/180,KM=111320;
  /* 경계까지의 거리(m). 안쪽이면 0 */
  function dist(lat,lng,s,R){let inn=false,best=Infinity;const cx=Math.cos(lat*RD);
    for(const r of R){let x=0,y=0;const n=r.length;if(n<6)continue;let ax=0,ay=0;for(let i=0;i<n;i+=2){ax+=r[i];ay+=r[i+1];}   // 끝점(처음과 이어짐)
      let px=ax/s,py=ay/s;x=0;y=0;for(let i=0;i<n;i+=2){x+=r[i];y+=r[i+1];const qx=x/s,qy=y/s;
        if((qy>lat)!==(py>lat)&&lng<(px-qx)*(lat-qy)/(py-qy)+qx)inn=!inn;
        let ux=qx-lng;ux-=360*Math.round(ux/360);const vx=px-qx,vy=py-qy,X=ux*cx,Y=qy-lat,VX=vx*cx,L=VX*VX+vy*vy,t=L?Math.max(0,Math.min(1,-(X*VX+Y*vy)/L)):0,dx=X+t*VX,dy=Y+t*vy,d=dx*dx+dy*dy;if(d<best)best=d;px=qx;py=qy;}}
    return inn?0:Math.round(Math.sqrt(best)*KM);}
  /* 지역 목록의 모양 확인. 바르면 점 수, 아니면 -1 */
  function check(G){if(!Array.isArray(G)||!G.length)return -1;let n=0;for(const g of G){if(!g||typeof g!=='object'||typeof g.c!=='string'||!/^[A-Z0-9]{3}(?:[-:+][A-Za-z0-9_?+-]{1,50})?$/.test(g.c)||typeof g.ko!=='string'||!g.ko||g.ko.length>80||typeof g.en!=='string'||!g.en||g.en.length>80||(g.s!==100&&g.s!==1000)||!Array.isArray(g.r)||!g.r.length)return -1;
      for(const r of g.r){if(!Array.isArray(r)||r.length<6||r.length%2)return -1;let x=0,y=0;for(let i=0;i<r.length;i+=2){if(!Number.isInteger(r[i])||!Number.isInteger(r[i+1]))return -1;x+=r[i];y+=r[i+1];if(Math.abs(x)>181*g.s||Math.abs(y)>91*g.s)return -1;}n+=r.length/2;}}return n;}
  return {dist,check,EDGE:5000};
})();
