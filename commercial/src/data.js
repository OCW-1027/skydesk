/* 트리니티항공 공식 사이트 「운항 스케줄(전체)」 2026-11-27 조회분 + 2026-12-02 확인(인천공항 · 한국공항공사 실측 운항, AeroRoutes 발표):
   12-01 인천–마카오(TW641/642) · 제주–마카오(TW649/650) · 대구–간사이–괌(TW509/510) 운항 시작, 12-01부터 지난 · 칭다오 화 · 목 시각 변경, 12-18 인천–고베(TW335/336).
   간사이 · 괌 쪽 시각 중 실측이 없는 값(509 간사이 출발 · 괌 도착, 510 괌 출발 · 간사이 도착 · 출발)은 공개 자료 기준 추정값.
   형식: 편명 출발지 도착지 출발(LT) 도착(LT) 요일(1=월…7=일, D=매일) [시작일|-] [종료일] */
const SCHED_W26=`
923 GMP PUS 1055 1200 246|925 GMP PUS 1450 1555 246|927 GMP PUS 1850 1955 D
922 PUS GMP 0800 0905 D|924 PUS GMP 1250 1355 246|926 PUS GMP 1655 1800 246
701 GMP CJU 0620 0735 D|703 GMP CJU 0650 0805 D|705 GMP CJU 0745 0900 D|707 GMP CJU 0955 1110 D|709 GMP CJU 1040 1155 246|711 GMP CJU 1145 1300 D|713 GMP CJU 1255 1410 D|715 GMP CJU 1345 1500 D|717 GMP CJU 1405 1520 D|719 GMP CJU 1430 1545 246|721 GMP CJU 1540 1655 D|723 GMP CJU 1720 1835 D|725 GMP CJU 1725 1840 D|727 GMP CJU 1830 1945 D|729 GMP CJU 1905 2020 D
702 CJU GMP 0755 0910 D|704 CJU GMP 0845 1000 D|706 CJU GMP 0945 1100 D|708 CJU GMP 1055 1210 D|710 CJU GMP 1150 1305 D|712 CJU GMP 1205 1320 D|714 CJU GMP 1235 1350 246|716 CJU GMP 1340 1455 D|720 CJU GMP 1500 1615 D|718 CJU GMP 1515 1630 D|722 CJU GMP 1630 1745 246|724 CJU GMP 1710 1825 D|726 CJU GMP 1955 2110 D|728 CJU GMP 2030 2145 D|730 CJU GMP 2105 2220 D
801 TAE CJU 0610 0715 D|803 TAE CJU 0640 0745 D|805 TAE CJU 0905 1010 D|807 TAE CJU 1000 1105 D|809 TAE CJU 1020 1125 D|813 TAE CJU 2005 2110 D
802 CJU TAE 0815 0920 D|804 CJU TAE 0830 0935 D|806 CJU TAE 1755 1900 D|808 CJU TAE 1815 1920 D|810 CJU TAE 1915 2020 D|814 CJU TAE 2155 2300 D
841 CJJ CJU 0900 1010 D|831 CJJ CJU 0935 1045 D|843 CJJ CJU 1240 1350 135|833 CJJ CJU 1250 1400 D|845 CJJ CJU 1620 1730 135|835 CJJ CJU 1650 1800 123456|835 CJJ CJU 1725 1835 7|863 CJJ CJU 1800 1910 D|837 CJJ CJU 2010 2125 D
842 CJU CJJ 1050 1200 135|832 CJU CJJ 1055 1205 D|844 CJU CJJ 1430 1540 135|834 CJU CJJ 1455 1605 D|862 CJU CJJ 1610 1720 D|846 CJU CJJ 1815 1925 D|836 CJU CJJ 1905 2015 123456|836 CJU CJJ 1925 2035 7|838 CJU CJJ 2200 2310 D
901 KWJ CJU 0900 0955 D|903 KWJ CJU 1210 1305 D|905 KWJ CJU 1530 1625 D|907 KWJ CJU 1635 1730 D
902 CJU KWJ 1035 1130 D|904 CJU KWJ 1345 1440 D|906 CJU KWJ 1455 1550 D|908 CJU KWJ 1940 2035 D
671 ICN KHH 1325 1555 D|672 KHH ICN 1700 2045 D
287 ICN KMJ 0750 0925 D|288 KMJ ICN 1025 1205 D
033 ICN CXR 2010 2355 D|034 CXR ICN 0055 0755 D
011 ICN DAD 1900 2220 D|012 DAD ICN 2335 0605 D
241 ICN NRT 0835 1055 D|243 ICN NRT 1020 1250 D|245 ICN NRT 1530 1755 D|249 ICN NRT 1815 2035 D|247 ICN NRT 1945 2215 D
248 NRT ICN 0855 1150 D|242 NRT ICN 1155 1455 D|244 NRT ICN 1400 1710 D|246 NRT ICN 1855 2150 D|250 NRT ICN 2135 0035 D
405 ICN FCO 1100 1700 247|406 FCO ICN 1900 1450 247
407 ICN BCN 1130 1825 6|408 BCN ICN 2030 1650 6
3101 ICN BKK 1030 1430 4|101 ICN BKK 1950 0010 D|102 BKK ICN 0130 0900 D|3102 BKK ICN 0500 1200 5
531 ICN YVR 2040 1445 2467|532 YVR ICN 0115 0530 1357
125 ICN KLO 0920 1255 D|126 KLO ICN 1355 1905 D
285 ICN HSG 0825 0950 1357|286 HSG ICN 1050 1220 1357
263 ICN CTS 1020 1310 D|264 CTS ICN 1440 1810 D
613 ICN SHE 0930 1025 D|614 SHE ICN 1125 1425 D
501 ICN SYD 2140 1015 D|502 SYD ICN 1215 2115 D
161 ICN SIN 1530 2125 D|162 SIN ICN 2300 0635 D
301 ICN KIX 0755 0955 D|303 ICN KIX 1210 1410 D|305 ICN KIX 1550 1750 D|307 ICN KIX 2020 2210 D
302 KIX ICN 1115 1325 D|304 KIX ICN 1540 1755 D|306 KIX ICN 1910 2105 D|308 KIX ICN 2310 0120 D
281 ICN OKA 1150 1425 D|282 OKA ICN 1525 1755 D
155 ICN CGK 1505 2020 13567|156 CGK ICN 2150 0650 13567
605 ICN TNA 0815 0855 6|605 ICN TNA 0815 0910 2 - 2026-11-30|605 ICN TNA 1305 1415 13457|605 ICN TNA 1305 1415 2 2026-12-01
606 TNA ICN 0955 1315 6|606 TNA ICN 1010 1315 2 - 2026-11-30|606 TNA ICN 1510 1805 1347|606 TNA ICN 1515 1805 5|606 TNA ICN 1520 1815 2 2026-12-01
607 ICN TAO 1135 1225 123456 - 2026-11-30|607 ICN TAO 1135 1225 1356 2026-12-01|607 ICN TAO 1035 1125 2 2026-12-01|607 ICN TAO 1005 1055 4 2026-12-01|607 ICN TAO 1135 1230 7
608 TAO ICN 1255 1600 135|608 TAO ICN 1330 1600 2467
669 ICN RMQ 1425 1630 D|670 RMQ ICN 1730 2110 D
401 ICN CDG 0950 1650 135|402 CDG ICN 1930 1605 135
055 ICN PQC 1900 2305 D|056 PQC ICN 0005 0720 D
637 ICN HKG 0855 1205 D|638 HKG ICN 1345 1835 D
641 ICN MFM 0650 1000 D 2026-12-01|642 MFM ICN 2020 0045 1346 2026-12-01|642 MFM ICN 2130 0150 257 2026-12-01
203 ICN FUK 1010 1135 D|205 ICN FUK 1445 1620 D|207 ICN FUK 1750 1920 D
204 FUK ICN 1245 1420 D|206 FUK ICN 1720 1850 D|208 FUK ICN 2020 2205 D
651 GMP KHH 1050 1305 1357|652 KHH GMP 1405 1755 1357
667 GMP TSA 1110 1305 1357|668 TSA GMP 1405 1730 1357
689 CJU KHH 1105 1240 2467|690 KHH CJU 1340 1705 2467
165 CJU SIN 1945 0115 D|166 SIN CJU 0230 0930 D
331 CJU KIX 1600 1740 D|332 KIX CJU 1200 1400 D
687 CJU TPE 1205 1315 5|687 CJU TPE 1205 1325 12346|687 CJU TPE 1205 1340 7
688 TPE CJU 1425 1725 123456|688 TPE CJU 1440 1735 7
227 CJU FUK 1240 1345 D|228 FUK CJU 1030 1135 D
649 CJU MFM 1635 1900 1346 2026-12-01|649 CJU MFM 1805 2030 257 2026-12-01|650 MFM CJU 1130 1530 D 2026-12-01
037 TAE CXR 2025 2335 3467|038 CXR TAE 0035 0710 1457
029 TAE DAD 1855 2200 3467|030 DAD TAE 0100 0725 1457
251 TAE NRT 1110 1320 D|257 TAE NRT 1500 1710 D
252 NRT TAE 1420 1650 D|258 NRT TAE 1810 2040 123467|258 NRT TAE 1830 2100 5
105 TAE BKK 2125 0130 3467|106 BKK TAE 0230 0940 1457
311 TAE KIX 0800 0930 D|315 TAE KIX 1025 1155 246|313 TAE KIX 1655 1815 D
312 KIX TAE 1045 1215 D|316 KIX TAE 1255 1425 246|314 KIX TAE 1920 2055 D
681 TAE DYG 1015 1255 1357|682 DYG TAE 1355 1740 1357
663 TAE TPE 2240 0030 D|664 TPE TAE 0155 0520 D
509 TAE KIX 0800 0930 D 2026-12-01|509 KIX GUM 1050 1515 D 2026-12-01|510 GUM KIX 1615 1900 D 2026-12-01|510 KIX TAE 2010 2140 D 2026-12-01
213 TAE FUK 0820 0925 D|215 TAE FUK 1750 1900 D
214 FUK TAE 1445 1555 D|216 FUK TAE 2000 2115 D
045 CJJ CXR 2030 2350 3467|046 CXR CJJ 0105 0820 1457
025 CJJ DAD 2110 0010 36|026 DAD CJJ 0105 0745 47
327 CJJ KIX 0955 1140 D|328 KIX CJJ 1240 1430 D
225 CJJ FUK 1535 1700 D|226 FUK CJJ 1800 1920 D
041 PUS CXR 2125 0040 3467|042 CXR PUS 0140 0820 1457
269 PUS CTS 0910 1130 D|270 CTS PUS 1230 1525 D
319 PUS KIX 0925 1055 D|321 PUS KIX 1405 1535 D
322 KIX PUS 1635 1810 D|320 KIX PUS 1840 2015 D
639 PUS HKG 2150 0040 D|640 HKG PUS 0200 0620 D
231 PUS FUK 0900 1000 D|235 PUS FUK 1800 1900 D
232 FUK PUS 1100 1155 D|236 FUK PUS 2000 2100 D
341 ICN NGO 0800 0955 D 2026-12-18|342 NGO ICN 1055 1305 D 2026-12-18
335 ICN UKB 1410 1555 D 2026-12-18|336 UKB ICN 1655 1855 D 2026-12-18`;
const WIDE_FN={A333:[301,302,203,204,205,206,501,502,161,162,155,156,531,532],A332:[401,402,405,406],B77W:[407,408]};
const STN0={ICN:['인천','Asia/Seoul',1],GMP:['김포','Asia/Seoul',1],CJU:['제주','Asia/Seoul',1],TAE:['대구','Asia/Seoul',1],CJJ:['청주','Asia/Seoul',1],PUS:['부산','Asia/Seoul',1],KWJ:['광주','Asia/Seoul',1],
NRT:['나리타','Asia/Tokyo'],KIX:['간사이','Asia/Tokyo'],FUK:['후쿠오카','Asia/Tokyo'],CTS:['삿포로','Asia/Tokyo'],OKA:['오키나와','Asia/Tokyo'],KMJ:['구마모토','Asia/Tokyo'],HSG:['사가','Asia/Tokyo'],NGO:['나고야','Asia/Tokyo'],UKB:['고베','Asia/Tokyo'],
SHE:['선양','Asia/Shanghai'],TAO:['칭다오','Asia/Shanghai'],TNA:['지난','Asia/Shanghai'],DYG:['장자제','Asia/Shanghai'],HKG:['홍콩','Asia/Hong_Kong'],MFM:['마카오','Asia/Macau'],TPE:['타오위안','Asia/Taipei'],TSA:['송산','Asia/Taipei'],KHH:['가오슝','Asia/Taipei'],RMQ:['타이중','Asia/Taipei'],
SIN:['싱가포르','Asia/Singapore'],BKK:['방콕','Asia/Bangkok'],CXR:['나트랑','Asia/Ho_Chi_Minh'],DAD:['다낭','Asia/Ho_Chi_Minh'],PQC:['푸꾸옥','Asia/Ho_Chi_Minh'],KLO:['칼리보','Asia/Manila'],CGK:['자카르타','Asia/Jakarta'],
SYD:['시드니','Australia/Sydney'],CDG:['파리','Europe/Paris'],FCO:['로마','Europe/Rome'],BCN:['바르셀로나','Europe/Madrid'],FRA:['프랑크푸르트','Europe/Berlin'],PRG:['프라하','Europe/Prague'],YVR:['밴쿠버','America/Vancouver'],
UBN:['울란바토르','Asia/Ulaanbaatar'],TAS:['타슈켄트','Asia/Tashkent'],FRU:['비슈케크','Asia/Bishkek'],GUM:['괌','Pacific/Guam'],CEB:['세부','Asia/Manila']};

/* 자주 쓰는 공항: 코드를 넣으면 이름과 시간대를 채워 줌 */
const APT0=`NRT 도쿄(나리타) Asia/Tokyo|HND 도쿄(하네다) Asia/Tokyo|KIX 오사카(간사이) Asia/Tokyo|NGO 나고야 Asia/Tokyo|FUK 후쿠오카 Asia/Tokyo|CTS 삿포로 Asia/Tokyo|OKA 오키나와 Asia/Tokyo|KOJ 가고시마 Asia/Tokyo|KMJ 구마모토 Asia/Tokyo|OIT 오이타 Asia/Tokyo|HSG 사가 Asia/Tokyo|NGS 나가사키 Asia/Tokyo|KKJ 기타큐슈 Asia/Tokyo|HIJ 히로시마 Asia/Tokyo|OKJ 오카야마 Asia/Tokyo|TAK 다카마쓰 Asia/Tokyo|MYJ 마쓰야마 Asia/Tokyo|KMQ 고마쓰 Asia/Tokyo|TOY 도야마 Asia/Tokyo|KIJ 니가타 Asia/Tokyo|SDJ 센다이 Asia/Tokyo|AOJ 아오모리 Asia/Tokyo|FSZ 시즈오카 Asia/Tokyo|IBR 이바라키 Asia/Tokyo|YGJ 요나고 Asia/Tokyo|UBJ 야마구치 우베 Asia/Tokyo|HKD 하코다테 Asia/Tokyo|AKJ 아사히카와 Asia/Tokyo|ISG 이시가키 Asia/Tokyo|SHI 시모지시마 Asia/Tokyo|
PEK 베이징(서우두) Asia/Shanghai|PKX 베이징(다싱) Asia/Shanghai|PVG 상하이(푸둥) Asia/Shanghai|SHA 상하이(훙차오) Asia/Shanghai|CAN 광저우 Asia/Shanghai|SZX 선전 Asia/Shanghai|TAO 칭다오 Asia/Shanghai|YNT 옌타이 Asia/Shanghai|WEH 웨이하이 Asia/Shanghai|DLC 다롄 Asia/Shanghai|SHE 선양 Asia/Shanghai|YNJ 옌지 Asia/Shanghai|HRB 하얼빈 Asia/Shanghai|CGQ 창춘 Asia/Shanghai|TSN 톈진 Asia/Shanghai|TNA 지난 Asia/Shanghai|NKG 난징 Asia/Shanghai|HGH 항저우 Asia/Shanghai|WUH 우한 Asia/Shanghai|CSX 창사 Asia/Shanghai|DYG 장자제 Asia/Shanghai|XIY 시안 Asia/Shanghai|CTU 청두 Asia/Shanghai|CKG 충칭 Asia/Shanghai|KMG 쿤밍 Asia/Shanghai|XMN 샤먼 Asia/Shanghai|SYX 싼야 Asia/Shanghai|HAK 하이커우 Asia/Shanghai|URC 우루무치 Asia/Urumqi|HKG 홍콩 Asia/Hong_Kong|MFM 마카오 Asia/Macau|TPE 타이베이(타오위안) Asia/Taipei|TSA 타이베이(쑹산) Asia/Taipei|KHH 가오슝 Asia/Taipei|RMQ 타이중 Asia/Taipei|
UBN 울란바토르 Asia/Ulaanbaatar|VVO 블라디보스토크 Asia/Vladivostok|KHV 하바롭스크 Asia/Vladivostok|UUS 유즈노사할린스크 Asia/Sakhalin|
HAN 하노이 Asia/Ho_Chi_Minh|SGN 호찌민 Asia/Ho_Chi_Minh|DAD 다낭 Asia/Ho_Chi_Minh|CXR 나트랑(깜라인) Asia/Ho_Chi_Minh|PQC 푸꾸옥 Asia/Ho_Chi_Minh|HPH 하이퐁 Asia/Ho_Chi_Minh|DLI 달랏 Asia/Ho_Chi_Minh|BKK 방콕(수완나품) Asia/Bangkok|DMK 방콕(돈므앙) Asia/Bangkok|CNX 치앙마이 Asia/Bangkok|HKT 푸껫 Asia/Bangkok|VTE 비엔티안 Asia/Vientiane|PNH 프놈펜 Asia/Phnom_Penh|REP 시엠레아프 Asia/Phnom_Penh|RGN 양곤 Asia/Yangon|MNL 마닐라 Asia/Manila|CRK 클라크 Asia/Manila|CEB 세부 Asia/Manila|KLO 칼리보(보라카이) Asia/Manila|TAG 보홀 Asia/Manila|PPS 푸에르토프린세사 Asia/Manila|SIN 싱가포르 Asia/Singapore|KUL 쿠알라룸푸르 Asia/Kuala_Lumpur|BKI 코타키나발루 Asia/Kuala_Lumpur|JHB 조호르바루 Asia/Kuala_Lumpur|CGK 자카르타 Asia/Jakarta|DPS 발리(덴파사르) Asia/Makassar|MDC 마나도 Asia/Makassar|BTH 바탐 Asia/Jakarta|BWN 브루나이 Asia/Brunei|
GUM 괌 Pacific/Guam|SPN 사이판 Pacific/Saipan|ROR 팔라우 Pacific/Palau|HNL 호놀룰루 Pacific/Honolulu|SYD 시드니 Australia/Sydney|MEL 멜버른 Australia/Melbourne|BNE 브리즈번 Australia/Brisbane|OOL 골드코스트 Australia/Brisbane|PER 퍼스 Australia/Perth|AKL 오클랜드 Pacific/Auckland|
DEL 델리 Asia/Kolkata|BOM 뭄바이 Asia/Kolkata|KTM 카트만두 Asia/Kathmandu|DAC 다카 Asia/Dhaka|CMB 콜롬보 Asia/Colombo|MLE 말레 Indian/Maldives|ALA 알마티 Asia/Almaty|NQZ 아스타나 Asia/Almaty|TAS 타슈켄트 Asia/Tashkent|FRU 비슈케크 Asia/Bishkek|TBS 트빌리시 Asia/Tbilisi|DXB 두바이 Asia/Dubai|AUH 아부다비 Asia/Dubai|DOH 도하 Asia/Qatar|RUH 리야드 Asia/Riyadh|JED 제다 Asia/Riyadh|TLV 텔아비브 Asia/Jerusalem|IST 이스탄불 Europe/Istanbul|CAI 카이로 Africa/Cairo|
CDG 파리 Europe/Paris|FRA 프랑크푸르트 Europe/Berlin|MUC 뮌헨 Europe/Berlin|BER 베를린 Europe/Berlin|LHR 런던(히스로) Europe/London|LGW 런던(개트윅) Europe/London|AMS 암스테르담 Europe/Amsterdam|FCO 로마 Europe/Rome|MXP 밀라노 Europe/Rome|VCE 베네치아 Europe/Rome|BCN 바르셀로나 Europe/Madrid|MAD 마드리드 Europe/Madrid|LIS 리스본 Europe/Lisbon|ZRH 취리히 Europe/Zurich|VIE 빈 Europe/Vienna|PRG 프라하 Europe/Prague|BUD 부다페스트 Europe/Budapest|WAW 바르샤바 Europe/Warsaw|ZAG 자그레브 Europe/Zagreb|ATH 아테네 Europe/Athens|CPH 코펜하겐 Europe/Copenhagen|ARN 스톡홀름 Europe/Stockholm|OSL 오슬로 Europe/Oslo|HEL 헬싱키 Europe/Helsinki|DUB 더블린 Europe/Dublin|BRU 브뤼셀 Europe/Brussels|
YVR 밴쿠버 America/Vancouver|YYZ 토론토 America/Toronto|LAX 로스앤젤레스 America/Los_Angeles|SFO 샌프란시스코 America/Los_Angeles|SEA 시애틀 America/Los_Angeles|LAS 라스베이거스 America/Los_Angeles|JFK 뉴욕(JFK) America/New_York|EWR 뉴욕(뉴어크) America/New_York|ORD 시카고 America/Chicago|DFW 댈러스 America/Chicago|ATL 애틀랜타 America/New_York|IAD 워싱턴 America/New_York|BOS 보스턴 America/New_York|ANC 앵커리지 America/Anchorage|
ICN 인천 Asia/Seoul 1|GMP 김포 Asia/Seoul 1|PUS 부산(김해) Asia/Seoul 1|CJU 제주 Asia/Seoul 1|TAE 대구 Asia/Seoul 1|CJJ 청주 Asia/Seoul 1|KWJ 광주 Asia/Seoul 1|MWX 무안 Asia/Seoul 1|YNY 양양 Asia/Seoul 1|RSU 여수 Asia/Seoul 1|USN 울산 Asia/Seoul 1|HIN 사천 Asia/Seoul 1|KPO 포항경주 Asia/Seoul 1|KUV 군산 Asia/Seoul 1|WJU 원주 Asia/Seoul 1`;
const APT={};APT0.replace(/\n/g,'').split('|').forEach(r=>{const a=r.trim().split(' ');if(a.length<3)return;const kr=a[a.length-1]==='1';if(kr)a.pop();const z=a.pop();APT[a[0]]=[a.slice(1).join(' '),z,kr?1:0];});
