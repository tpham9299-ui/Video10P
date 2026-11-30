import React from 'react';
import { Img, staticFile, useCurrentFrame } from 'remotion';
import type { BangMau, Canh } from '../kieu_dai';
import { CongThucMath } from '../daocu/CongThucMath';
import {
  chonChuDeMinhHoaBaoChi,
  chuanHoaChuInHoaTiengViet,
  tinhBienDoiBaoChiCo,
  type ChuDeMinhHoaBaoChi,
} from './ke_chuyen_v35_logic';

type Props = {
  canh: Canh;
  bangMau: BangMau;
};

/** Tranh minh hoa bao co phang (khong blur, khong Math.random) phu hop boi canh lich su (v3.6) */
const MinhHoaBaoChiTheoBoiCanh: React.FC<{
  chuDe: ChuDeMinhHoaBaoChi;
  frame: number;
}> = ({ chuDe, frame }) => {
  const nhip = Math.sin(frame * 0.14) * 3;
  switch (chuDe) {
    case 'nha_tu':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#1E293B" />
          {/* Cua so song sat nha tu & anh trang */}
          <rect x={165} y={24} width={190} height={110} rx={6} fill="#0F172A" stroke="#64748B" strokeWidth={5} />
          <circle cx={300} cy={64} r={18} fill="#E2E8F0" />
          <circle cx={307} cy={59} r={15} fill="#0F172A" />
          {[198, 232, 266, 300, 334].map((bx) => (
            <rect key={`b-bar-${bx}`} x={bx - 3} y={24} width={6} height={110} fill="#475569" />
          ))}
          <polygon points="168,134 352,134 420,270 100,270" fill="#93C5FD" fillOpacity={0.12} />
          {/* Ban go, ban thao va ngon nen sang trong nguc */}
          <rect x={75} y={218} width={370} height={16} rx={4} fill="#78350F" stroke="#1A1A1A" strokeWidth={3} />
          <polygon points="145,218 265,218 282,196 162,196" fill="#FEF3C7" stroke="#1A1A1A" strokeWidth={2.5} />
          <line x1={174} y1={204} x2={252} y2={204} stroke="#78350F" strokeWidth={2.2} />
          <line x1={168} y1={211} x2={244} y2={211} stroke="#78350F" strokeWidth={2.2} />
          <g transform="translate(345, 196)">
            <rect x={-9} y={-2} width={18} height={24} rx={3} fill="#FEF9C3" stroke="#1A1A1A" strokeWidth={2.2} />
            <circle cx={0} cy={-16} r={24 + nhip * 0.6} fill="#FACC15" fillOpacity={0.22} />
            <path d={`M 0 ${(-30 + nhip * 0.7).toFixed(1)} Q 8 -16 0 -6 Q -8 -16 0 ${(-30 + nhip * 0.7).toFixed(1)} Z`} fill="#F97316" />
          </g>
        </svg>
      );

    case 'hoc_vien':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#3F2E21" />
          {/* Bang den giang duong + hinh hoc phan trang */}
          <rect x={68} y={32} width={384} height={170} rx={8} fill="#11382C" stroke="#92400E" strokeWidth={9} />
          <circle cx={175} cy={116} r={44} fill="none" stroke="#FEF08A" strokeWidth={3} strokeDasharray="7 5" />
          <polygon points="175,72 214,142 136,142" fill="none" stroke="#E2E8F0" strokeWidth={2.8} />
          <line x1={255} y1={84} x2={415} y2={84} stroke="#E2E8F0" strokeWidth={3} strokeLinecap="round" />
          <line x1={255} y1={116} x2={392} y2={116} stroke="#FEF08A" strokeWidth={3} strokeLinecap="round" />
          <line x1={255} y1={148} x2={365} y2={148} stroke="#BAE6FD" strokeWidth={3} strokeLinecap="round" />
          {/* Buc giang & vien phan */}
          <rect x={60} y={200} width={400} height={12} rx={3} fill="#B45309" stroke="#1A1A1A" strokeWidth={2.5} />
          <rect x={145} y={193} width={28} height={7} rx={2} fill="#FFFFFF" />
          <rect x={182} y={193} width={22} height={7} rx={2} fill="#FEF08A" />
          <rect x={210} y={232} width={100} height={58} rx={4} fill="#78350F" stroke="#1A1A1A" strokeWidth={3} />
        </svg>
      );

    case 'pho_co':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#CBD5E1" />
          <rect x={0} y={0} width={520} height={175} fill="#94A3B8" />
          {/* Mai vom Paris / Vien Han Lam the ky 19 */}
          <path d="M 190 160 Q 260 44 330 160 Z" fill="#334155" stroke="#1A1A1A" strokeWidth={3.5} />
          <rect x={252} y={62} width={16} height={26} fill="#1E293B" />
          <rect x={156} y={156} width={208} height={78} fill="#E7D3B1" stroke="#1A1A1A" strokeWidth={3} />
          {[184, 222, 260, 298, 336].map((cx) => (
            <rect key={`p-col-${cx}`} x={cx - 6} y={168} width={12} height={64} fill="#F8FAFC" stroke="#475569" strokeWidth={2} />
          ))}
          {/* Day nha co hai ben & den duong */}
          <rect x={22} y={118} width={118} height={116} fill="#D6BE96" stroke="#1A1A1A" strokeWidth={3} />
          <rect x={380} y={124} width={118} height={110} fill="#D6BE96" stroke="#1A1A1A" strokeWidth={3} />
          <rect x={0} y={232} width={520} height={58} fill="#475569" />
          <line x1={84} y1={232} x2={84} y2={150} stroke="#0F172A" strokeWidth={5} />
          <circle cx={84} cy={144} r={14 + nhip * 0.4} fill="#FEF08A" fillOpacity={0.35} />
          <rect x={76} y={136} width={16} height={16} rx={3} fill="#FEF08A" stroke="#0F172A" strokeWidth={2.5} />
        </svg>
      );

    case 'hanh_trinh':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#1E3A5F" />
          <rect x={0} y={182} width={520} height={108} fill="#0F2942" />
          {/* Tau thuy co luot song */}
          <g transform={`translate(260, ${(178 + nhip * 0.8).toFixed(1)})`}>
            <path d="M -98 8 L 106 8 L 82 36 L -78 36 Z" fill="#451A03" stroke="#1A1A1A" strokeWidth={3} />
            <line x1={-12} y1={8} x2={-12} y2={-98} stroke="#FEF3C7" strokeWidth={4} />
            <line x1={38} y1={8} x2={38} y2={-78} stroke="#FEF3C7" strokeWidth={3.5} />
            <path d="M -10 -92 Q 36 -54 22 -4 L -10 -4 Z" fill="#F6ECD4" stroke="#1A1A1A" strokeWidth={2.5} />
            <path d="M 40 -72 Q 74 -42 64 -4 L 40 -4 Z" fill="#FEF3C7" stroke="#1A1A1A" strokeWidth={2.5} />
          </g>
          {/* La ban co goc tren trai */}
          <g transform="translate(74, 72)">
            <circle cx={0} cy={0} r={32} fill="#F6ECD4" fillOpacity={0.2} stroke="#FEF08A" strokeWidth={2.5} />
            <polygon points="0,-24 7,0 0,24 -7,0" fill="#FEF08A" />
            <polygon points="-24,0 0,-7 24,0 0,7" fill="#93C5FD" />
          </g>
        </svg>
      );

    case 'vu_tru':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#0F172A" />
          <ellipse cx={260} cy={145} rx={185} ry={66} fill="none" stroke="#38BDF8" strokeWidth={2.8} strokeDasharray="10 7" />
          <ellipse cx={260} cy={145} rx={118} ry={42} fill="none" stroke="#FACC15" strokeWidth={2.8} />
          <circle cx={260} cy={145} r={34} fill="#F59E0B" stroke="#FEF08A" strokeWidth={4} />
          <circle cx={378} cy={145} r={12} fill="#7DD3FC" stroke="#FFFFFF" strokeWidth={2} />
          {[
            [62, 54],
            [128, 82],
            [412, 56],
            [455, 118],
            [92, 232],
            [428, 224],
          ].map(([sx, sy], idx) => (
            <circle key={`vt-st-${idx}`} cx={sx} cy={sy} r={3} fill="#FEF9C3" />
          ))}
        </svg>
      );

    case 'chien_tranh':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#3F3A36" />
          <rect x={0} y={0} width={520} height={160} fill="#7C6F64" />
          {/* Khoi bui xa & doi thap */}
          <circle cx={120} cy={120} r={46 + nhip} fill="#A8A29E" fillOpacity={0.55} />
          <circle cx={170} cy={104} r={34} fill="#D6D3D1" fillOpacity={0.5} />
          <path d="M 0 176 Q 140 132 260 170 Q 380 140 520 172 L 520 290 L 0 290 Z" fill="#57534E" />
          {/* Xe tang phang hoa */}
          <g transform="translate(300, 176)">
            <rect x={-92} y={18} width={184} height={38} rx={18} fill="#44403C" stroke="#1A1A1A" strokeWidth={3.5} />
            {[-64, -32, 0, 32, 64].map((wx) => (
              <circle key={`ct-w-${wx}`} cx={wx} cy={37} r={11} fill="#292524" stroke="#A8A29E" strokeWidth={2} />
            ))}
            <rect x={-66} y={-12} width={132} height={32} rx={6} fill="#65713F" stroke="#1A1A1A" strokeWidth={3.5} />
            <rect x={-26} y={-34} width={62} height={26} rx={8} fill="#65713F" stroke="#1A1A1A" strokeWidth={3} />
            <rect x={34} y={-28} width={98} height={10} rx={4} fill="#4D5530" stroke="#1A1A1A" strokeWidth={2.5} />
          </g>
          {/* Day thep gai tien canh */}
          <line x1={0} y1={258} x2={520} y2={250} stroke="#1A1A1A" strokeWidth={2.5} />
          {[40, 110, 180, 250, 320, 390, 460].map((gx) => (
            <path key={`ct-g-${gx}`} d={`M ${gx - 8} 248 L ${gx + 8} 262 M ${gx + 8} 248 L ${gx - 8} 262`} stroke="#1A1A1A" strokeWidth={2.2} />
          ))}
        </svg>
      );

    case 'mat_ma':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#1F2937" />
          {/* Hop may mat ma co ban phim & 3 banh xe roto */}
          <rect x={92} y={70} width={336} height={196} rx={14} fill="#5B3A1E" stroke="#1A1A1A" strokeWidth={4} />
          <rect x={112} y={86} width={296} height={60} rx={8} fill="#111827" stroke="#78716C" strokeWidth={3} />
          {[200, 260, 320].map((rx, idx) => (
            <g key={`mm-r-${rx}`}>
              <rect x={rx - 18} y={92} width={36} height={48} rx={6} fill="#D6D3D1" stroke="#1A1A1A" strokeWidth={2.5} />
              <line x1={rx - 12} y1={108 + ((Math.floor(frame / 9) + idx) % 3) * 8} x2={rx + 12} y2={108 + ((Math.floor(frame / 9) + idx) % 3) * 8} stroke="#1A1A1A" strokeWidth={3} />
            </g>
          ))}
          {[0, 1, 2].map((hang) =>
            Array.from({ length: 9 - hang }).map((_, k) => (
              <circle
                key={`mm-k-${hang}-${k}`}
                cx={150 + hang * 14 + k * 28}
                cy={176 + hang * 28}
                r={10}
                fill={(Math.floor(frame / 6) + k + hang) % 11 === 0 ? '#FACC15' : '#F5F5F4'}
                stroke="#1A1A1A"
                strokeWidth={2}
              />
            )),
          )}
          {/* Bang den chu so sang */}
          <circle cx={440} cy={58} r={18 + nhip * 0.5} fill="#FACC15" fillOpacity={0.28} />
          <circle cx={440} cy={58} r={9} fill="#FACC15" />
        </svg>
      );

    case 'xe_dap':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#D9E2E4" />
          <rect x={0} y={208} width={520} height={82} fill="#B7AE97" />
          <path d="M 0 208 Q 130 196 260 206 T 520 202 L 520 214 L 0 214 Z" fill="#8F9E7A" />
          {/* Hang rao & cot den pho xa */}
          {[40, 90, 140, 380, 430, 480].map((cx) => (
            <rect key={`xd-r-${cx}`} x={cx} y={168} width={8} height={42} fill="#7A6A55" />
          ))}
          <rect x={30} y={176} width={130} height={6} fill="#7A6A55" />
          <rect x={370} y={176} width={130} height={6} fill="#7A6A55" />
          {/* Xe dap co dien + nguoi dap xe bong toi (silhouette) */}
          <g transform={`translate(${(258 + nhip * 2.4).toFixed(1)}, 222)`}>
            <circle cx={-66} cy={0} r={40} fill="none" stroke="#2A211B" strokeWidth={5} />
            <circle cx={66} cy={0} r={40} fill="none" stroke="#2A211B" strokeWidth={5} />
            {[0, 45, 90, 135].map((g) => (
              <g key={`xd-nan-${g}`}>
                <line x1={-66} y1={0} x2={-66 + Math.cos((g * Math.PI) / 180) * 38} y2={Math.sin((g * Math.PI) / 180) * 38} stroke="#6B5E52" strokeWidth={1.4} />
                <line x1={66} y1={0} x2={66 + Math.cos(((g + frame * 4) * Math.PI) / 180) * 38} y2={Math.sin(((g + frame * 4) * Math.PI) / 180) * 38} stroke="#6B5E52" strokeWidth={1.4} />
              </g>
            ))}
            <path d="M -66 0 L -12 0 L 34 -56 L -30 -56 Z M -12 0 L -34 -60 M 34 -56 L 66 0" fill="none" stroke="#8C2F25" strokeWidth={5} strokeLinejoin="round" />
            <path d="M -44 -64 L -22 -64" stroke="#2A211B" strokeWidth={7} strokeLinecap="round" />
            <path d="M 34 -56 L 28 -78 L 50 -82" fill="none" stroke="#2A211B" strokeWidth={4} strokeLinecap="round" />
            {/* Nguoi dap xe: than, dau doi mu bao hiem/mat na, chan dap */}
            <path d="M -30 -66 Q -18 -118 6 -126 L 18 -116 Q 0 -100 -10 -64 Z" fill="#3A4A5A" stroke="#1E2830" strokeWidth={3} strokeLinejoin="round" />
            <circle cx={14} cy={-138} r={15} fill="#E6B48E" stroke="#5A3A2A" strokeWidth={3} />
            <path d="M 0 -146 Q 14 -162 30 -146 Z" fill="#4C5B3E" stroke="#2A211B" strokeWidth={2.5} />
            <circle cx={24} cy={-136} r={5} fill="#9AA79A" stroke="#2A211B" strokeWidth={2} />
            <path d="M 14 -116 Q 30 -98 44 -80" fill="none" stroke="#3A4A5A" strokeWidth={8} strokeLinecap="round" />
            <path d="M -20 -66 Q -4 -36 -12 0" fill="none" stroke="#2C3540" strokeWidth={9} strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'ban_do_chien_su':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#4A3B2C" />
          <rect x={34} y={26} width={452} height={238} rx={6} fill="#E8DAB6" stroke="#2A211B" strokeWidth={4} />
          {/* Duong bo bien & song */}
          <path d="M 60 70 Q 140 50 200 90 Q 250 120 220 170 Q 200 220 260 240 L 60 240 Z" fill="#B9C7A0" stroke="#5A4A36" strokeWidth={2.5} />
          <path d="M 300 50 Q 380 70 460 60 L 460 140 Q 400 160 340 130 Q 300 100 300 50 Z" fill="#B9C7A0" stroke="#5A4A36" strokeWidth={2.5} />
          <path d="M 120 110 Q 160 150 150 200" fill="none" stroke="#6E8FB0" strokeWidth={3} />
          {/* Luoi toa do */}
          {[90, 150, 210, 270, 330, 390, 450].map((gx) => (
            <line key={`bd-gx-${gx}`} x1={gx} y1={30} x2={gx} y2={260} stroke="#8C7A5C" strokeOpacity={0.35} strokeWidth={1} />
          ))}
          {[70, 120, 170, 220].map((gy) => (
            <line key={`bd-gy-${gy}`} x1={38} y1={gy} x2={482} y2={gy} stroke="#8C7A5C" strokeOpacity={0.35} strokeWidth={1} />
          ))}
          {/* Mui ten chien dich & co hieu */}
          <path d={`M 120 200 Q 230 ${(150 + nhip).toFixed(1)} 330 112`} fill="none" stroke="#9E2B25" strokeWidth={6} strokeLinecap="round" strokeDasharray="14 8" />
          <path d="M 320 96 L 346 108 L 322 126 Z" fill="#9E2B25" />
          <path d="M 380 190 Q 330 200 270 180" fill="none" stroke="#2F4F7A" strokeWidth={5} strokeLinecap="round" />
          <path d="M 278 166 L 258 178 L 280 192 Z" fill="#2F4F7A" />
          {[
            [120, 200, '#9E2B25'],
            [390, 190, '#2F4F7A'],
          ].map(([cx, cy, mau], i) => (
            <g key={`bd-co-${i}`} transform={`translate(${cx}, ${cy})`}>
              <line x1={0} y1={0} x2={0} y2={-30} stroke="#2A211B" strokeWidth={3} />
              <path d="M 0 -30 L 22 -24 L 0 -16 Z" fill={String(mau)} stroke="#2A211B" strokeWidth={1.5} />
            </g>
          ))}
          <circle cx={460} cy={232} r={18} fill="none" stroke="#5A4A36" strokeWidth={2} />
          <path d="M 460 214 L 465 232 L 460 250 L 455 232 Z" fill="#5A4A36" />
        </svg>
      );

    case 'sach_co':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#33271E" />
          <rect x={20} y={214} width={480} height={76} fill="#5C3F2A" stroke="#1E1610" strokeWidth={3} />
          {/* Cuon sach co mo rong, trang giay ngà + chu viet tay */}
          <path d="M 260 82 Q 190 62 112 74 L 112 222 Q 190 210 260 230 Z" fill="#F2E6C8" stroke="#3A2A1E" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M 260 82 Q 330 62 408 74 L 408 222 Q 330 210 260 230 Z" fill="#EADBB8" stroke="#3A2A1E" strokeWidth={3.5} strokeLinejoin="round" />
          <line x1={260} y1={82} x2={260} y2={230} stroke="#8C7356" strokeWidth={2.5} />
          {[100, 120, 140, 160, 180, 200].map((ly) => (
            <g key={`sc-l-${ly}`}>
              <path d={`M 128 ${ly} Q 190 ${ly - 6} 246 ${ly + 2}`} fill="none" stroke="#5B4A3E" strokeWidth={2.4} strokeLinecap="round" />
              <path d={`M 274 ${ly + 2} Q 330 ${ly - 6} 392 ${ly}`} fill="none" stroke="#5B4A3E" strokeWidth={2.4} strokeLinecap="round" />
            </g>
          ))}
          <rect x={136} y={86} width={22} height={22} rx={2} fill="#9E2B25" />
          {/* Chong sach cu & dai danh dau */}
          <rect x={410} y={150} width={84} height={22} rx={3} fill="#6B2E26" stroke="#1E1610" strokeWidth={2.5} />
          <rect x={404} y={172} width={92} height={22} rx={3} fill="#2F4F5A" stroke="#1E1610" strokeWidth={2.5} />
          <rect x={414} y={194} width={80} height={22} rx={3} fill="#7A5A2A" stroke="#1E1610" strokeWidth={2.5} />
          <path d={`M 300 228 L 300 ${(262 + nhip).toFixed(1)} L 308 254 L 316 ${(262 + nhip).toFixed(1)} L 316 228`} fill="#B5382C" />
        </svg>
      );

    case 'hinh_hoc':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#E9E0C9" />
          {[40, 80, 120, 160, 200, 240].map((gy) => (
            <line key={`hh-g-${gy}`} x1={0} y1={gy} x2={520} y2={gy} stroke="#B9AE95" strokeOpacity={0.5} strokeWidth={1} />
          ))}
          {/* Hinh hoc ve tay: duong tron ngoai tiep, tam giac, da giac deu */}
          <circle cx={170} cy={150} r={90} fill="none" stroke="#2F4F7A" strokeWidth={3.5} />
          <polygon points="170,60 248,195 92,195" fill="#F2B544" fillOpacity={0.35} stroke="#8C2F25" strokeWidth={3.5} strokeLinejoin="round" />
          <line x1={170} y1={60} x2={170} y2={195} stroke="#5B4A3E" strokeWidth={2} strokeDasharray="7 6" />
          <rect x={170} y={183} width={12} height={12} fill="none" stroke="#5B4A3E" strokeWidth={2} />
          <polygon points="380,70 436,110 416,176 344,176 324,110" fill="none" stroke="#2F6B4F" strokeWidth={3.5} strokeLinejoin="round" />
          {/* Com-pa dang quay */}
          <g transform={`translate(380, 150) rotate(${(nhip * 6).toFixed(1)})`}>
            <line x1={0} y1={-90} x2={-26} y2={0} stroke="#3A2A1E" strokeWidth={5} strokeLinecap="round" />
            <line x1={0} y1={-90} x2={26} y2={0} stroke="#3A2A1E" strokeWidth={5} strokeLinecap="round" />
            <circle cx={0} cy={-92} r={7} fill="#B08A3A" stroke="#3A2A1E" strokeWidth={2.5} />
          </g>
          <rect x={60} y={238} width={300} height={22} rx={3} fill="#D9B98A" stroke="#5B4A3E" strokeWidth={2.5} />
          {[80, 110, 140, 170, 200, 230, 260, 290, 320].map((tx) => (
            <line key={`hh-t-${tx}`} x1={tx} y1={238} x2={tx} y2={248} stroke="#5B4A3E" strokeWidth={2} />
          ))}
        </svg>
      );

    case 'chan_dung':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#3E3128" />
          {/* Khung anh co dien hinh oval + chan dung ban than kieu khac go */}
          <rect x={150} y={14} width={220} height={262} rx={10} fill="#8C6A3E" stroke="#2A211B" strokeWidth={4} />
          <ellipse cx={260} cy={145} rx={88} ry={112} fill="#E6DCC4" stroke="#2A211B" strokeWidth={3.5} />
          <path d="M 196 248 Q 204 186 260 176 Q 316 186 324 248 Z" fill="#3A4A5A" stroke="#2A211B" strokeWidth={3} />
          <path d="M 244 178 L 260 204 L 276 178 Z" fill="#F2EDE2" stroke="#2A211B" strokeWidth={2} />
          <ellipse cx={260} cy={124} rx={34} ry={40} fill="#D9A983" stroke="#5A3A2A" strokeWidth={3} />
          <path d="M 226 112 Q 230 80 260 78 Q 292 80 294 112 Q 280 96 260 98 Q 240 96 226 112 Z" fill="#4A3426" />
          <circle cx={248} cy={126} r={3} fill="#3A2418" />
          <circle cx={272} cy={126} r={3} fill="#3A2418" />
          <path d="M 250 146 Q 260 152 270 146" fill="none" stroke="#5A3A2A" strokeWidth={2.4} strokeLinecap="round" />
          {/* Net khac go cheo (stipple) */}
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <line key={`cd-k-${k}`} x1={186 + k * 6} y1={60 + k * 10} x2={206 + k * 6} y2={44 + k * 10} stroke="#B8AA8C" strokeWidth={1.2} />
          ))}
          <circle cx={432} cy={64} r={16 + nhip * 0.4} fill="#F2B544" fillOpacity={0.22} />
        </svg>
      );

    case 'phuong_tien':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#C9D6DC" />
          <rect x={0} y={214} width={520} height={76} fill="#9C9480" />
          <line x1={0} y1={232} x2={520} y2={232} stroke="#5B4A3E" strokeWidth={4} />
          {Array.from({ length: 14 }).map((_, k) => (
            <rect key={`pt-tv-${k}`} x={k * 40 - ((frame * 3) % 40)} y={228} width={18} height={8} fill="#6B5A48" />
          ))}
          {/* Dau may hoi nuoc co dien + toa xe (phuong tien chung, xe dap co tranh rieng) */}
          <g transform={`translate(${(150 + nhip * 1.5).toFixed(1)}, 0)`}>
            <rect x={0} y={130} width={170} height={82} rx={8} fill="#2F4F5A" stroke="#1E2830" strokeWidth={3.5} />
            <rect x={110} y={96} width={66} height={116} rx={6} fill="#3A2F2A" stroke="#1E2830" strokeWidth={3.5} />
            <rect x={122} y={110} width={40} height={30} rx={3} fill="#F2E6C8" stroke="#1E2830" strokeWidth={2.5} />
            <rect x={28} y={96} width={22} height={36} fill="#3A2F2A" stroke="#1E2830" strokeWidth={3} />
            <circle cx={40} cy={74 - nhip} r={14} fill="#EDEAE2" fillOpacity={0.85} />
            <circle cx={58} cy={52 - nhip * 1.5} r={18} fill="#EDEAE2" fillOpacity={0.7} />
            {[30, 86, 146].map((cx) => (
              <g key={`pt-bx-${cx}`}>
                <circle cx={cx} cy={214} r={22} fill="#8C2F25" stroke="#1E2830" strokeWidth={3.5} />
                <circle cx={cx} cy={214} r={6} fill="#1E2830" />
              </g>
            ))}
            <path d="M -4 206 L -26 220 L 0 220 Z" fill="#8C2F25" stroke="#1E2830" strokeWidth={2.5} />
          </g>
        </svg>
      );

    case 'may_tinh':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#E7E5E4" />
          <rect x={0} y={236} width={520} height={54} fill="#78716C" />
          {/* Tu may tinh co dai voi den & banh xe */}
          {[70, 210, 350].map((tx, idx) => (
            <g key={`mt-t-${tx}`}>
              <rect x={tx} y={44} width={110} height={192} rx={6} fill="#44403C" stroke="#1A1A1A" strokeWidth={3.5} />
              {[0, 1, 2, 3].map((hang) => (
                <g key={`mt-h-${tx}-${hang}`}>
                  {[0, 1, 2].map((cot) => (
                    <circle
                      key={`mt-d-${tx}-${hang}-${cot}`}
                      cx={tx + 28 + cot * 27}
                      cy={74 + hang * 34}
                      r={9}
                      fill={(Math.floor(frame / 7) + hang + cot + idx) % 4 === 0 ? '#FACC15' : '#A8A29E'}
                      stroke="#1A1A1A"
                      strokeWidth={2}
                    />
                  ))}
                </g>
              ))}
              <rect x={tx + 18} y={206} width={74} height={14} rx={3} fill="#D6D3D1" />
            </g>
          ))}
          {/* Bang giay dong lo chay giua cac tu */}
          <rect x={60} y={20} width={400} height={16} rx={4} fill="#FEF3C7" stroke="#1A1A1A" strokeWidth={2} />
          {Array.from({ length: 16 }).map((_, k) => (
            <circle key={`mt-l-${k}`} cx={76 + ((k * 24 + frame * 2) % 380)} cy={28} r={3} fill="#1A1A1A" />
          ))}
        </svg>
      );

    case 'toan_hoc':
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#2B2118" />
          <rect x={30} y={194} width={460} height={96} fill="#5C3A21" stroke="#1A1A1A" strokeWidth={3.5} />
          <rect x={112} y={56} width={250} height={172} rx={6} fill="#FAF2DC" stroke="#1A1A1A" strokeWidth={4} />
          <circle cx={194} cy={138} r={44} fill="none" stroke="#92400E" strokeWidth={3} />
          <polygon points="194,94 232,162 156,162" fill="none" stroke="#1E3A8A" strokeWidth={2.8} />
          <line x1={258} y1={96} x2={340} y2={96} stroke="#44403C" strokeWidth={3.5} strokeLinecap="round" />
          <line x1={258} y1={122} x2={334} y2={122} stroke="#44403C" strokeWidth={3} strokeLinecap="round" />
          <line x1={258} y1={148} x2={342} y2={148} stroke="#B91C1C" strokeWidth={3} strokeLinecap="round" />
          <path d="M 332 198 Q 374 134 404 106 Q 386 154 342 204 Z" fill="#F8FAFC" stroke="#1A1A1A" strokeWidth={2.5} />
        </svg>
      );

    case 'ban_thao':
    default:
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#2B2118" />
          {/* Ban go & cuon ban thao mo rong + den nen + compa */}
          <rect x={30} y={194} width={460} height={96} fill="#5C3A21" stroke="#1A1A1A" strokeWidth={3.5} />
          {/* Trang thu tay / ban thao chi co dong chu (v3.7: KHONG ve hinh hoc khi chu thich khong noi ve Toan) */}
          <rect x={112} y={56} width={250} height={172} rx={6} fill="#FAF2DC" stroke="#1A1A1A" strokeWidth={4} />
          {[86, 110, 134, 158, 182, 206].map((ly, idx) => (
            <line key={`bt-l-${ly}`} x1={136} y1={ly} x2={idx % 2 === 0 ? 340 : 318} y2={ly} stroke="#44403C" strokeWidth={3} strokeLinecap="round" />
          ))}
          <path d="M 300 214 Q 318 204 336 214" fill="none" stroke="#B91C1C" strokeWidth={3} strokeLinecap="round" />
          {/* But long ngong & ngon nen am */}
          <path d="M 332 198 Q 374 134 404 106 Q 386 154 342 204 Z" fill="#F8FAFC" stroke="#1A1A1A" strokeWidth={2.5} />
          <g transform="translate(432, 184)">
            <rect x={-12} y={-24} width={24} height={48} rx={4} fill="#FEF3C7" stroke="#1A1A1A" strokeWidth={2.5} />
            <circle cx={0} cy={-44} r={34 + nhip * 0.7} fill="#FACC15" fillOpacity={0.22} />
            <path d={`M 0 ${(-60 + nhip * 0.8).toFixed(1)} Q 10 -44 0 -30 Q -10 -44 0 ${(-60 + nhip * 0.8).toFixed(1)} Z`} fill="#F97316" />
          </g>
        </svg>
      );
  }
};

/**
 * CanhBaoChiCo (v3.6):
 * - To bao giay co xoay/phong ra man hinh tat dinh 100% (do hoa phang sac net)
 * - Giu nguyen 100% tieng Viet co dau cho tieu de bao & chu thich anh (cam ham bo dau ASCII)
 * - Ve minh hoa phu hop boi canh lich su thay vi 1 bieu tuong phong bi cung.
 */
export const CanhBaoChiCo: React.FC<Props> = ({ canh }) => {
  const frame = useCurrentFrame();
  const thoiLuong = Math.max(1, canh.denFrame - canh.tuFrame);
  const bd = tinhBienDoiBaoChiCo(frame, thoiLuong);
  const data = canh.baoChiCo;

  const tenToBao = chuanHoaChuInHoaTiengViet(
    data?.tenToBao || 'NHẬT BÁO TOÁN HỌC THẾ KỶ',
  );
  const ngayPhatHanh = chuanHoaChuInHoaTiengViet(
    data?.ngayPhatHanh || canh.namMoc || 'ẤN BẢN ĐẶC BIỆT',
  );
  const tieuDeBao = chuanHoaChuInHoaTiengViet(
    data?.tieuDeBao || canh.tieuDeNho || 'CHẤN ĐỘNG GIỚI HỌC THUẬT!',
  );
  const tieuDePhu = (data?.tieuDePhu || '').trim().normalize('NFC');
  const nhanAnhMinhHoa = (data?.nhanAnhMinhHoa || 'Ảnh minh họa tại hiện trường')
    .trim()
    .normalize('NFC');
  const chuDeMinhHoa = chonChuDeMinhHoaBaoChi(canh);
  const congThucMinhHoa = (data?.congThucMinhHoa || canh.congThucLatex?.[0]?.latex || '').trim();

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#27201A',
        overflow: 'hidden',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {/* Tia nen kich tinh phang (khong blur) */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <rect x={0} y={0} width={1920} height={1080} fill="#2A2118" />
        {Array.from({ length: 18 }).map((_, i) => {
          const a1 = (i / 18) * Math.PI * 2;
          const a2 = ((i + 0.42) / 18) * Math.PI * 2;
          const r = 1350;
          return (
            <polygon
              key={`bao-tia-${i}`}
              points={`960,540 ${(960 + Math.cos(a1) * r).toFixed(1)},${(540 + Math.sin(a1) * r).toFixed(1)} ${(960 + Math.cos(a2) * r).toFixed(1)},${(540 + Math.sin(a2) * r).toFixed(1)}`}
              fill="#F59E0B"
              fillOpacity={0.12}
            />
          );
        })}
      </svg>

      {/* To bao giay co xoay phong ra giua khung hinh */}
      <div
        style={{
          width: 1360,
          minHeight: 770,
          backgroundColor: '#F6ECD4',
          border: '6px solid #1A1A1A',
          borderRadius: 8,
          boxShadow: '18px 20px 0px rgba(10, 8, 6, 0.72)',
          padding: '30px 44px 36px',
          boxSizing: 'border-box',
          opacity: bd.opacity,
          transform: `rotate(${bd.xoayDeg}deg) scale(${bd.scale})`,
          fontFamily: 'Georgia, "Times New Roman", serif',
          color: '#1A1A1A',
          position: 'relative',
        }}
      >
        {/* Dau moc TIN NONG goc tren phai */}
        <div
          style={{
            position: 'absolute',
            top: 22,
            right: 30,
            backgroundColor: '#B91C1C',
            color: '#FEF08A',
            border: '3px solid #1A1A1A',
            padding: '5px 16px',
            fontSize: 20,
            fontWeight: 900,
            letterSpacing: 1.8,
            transform: 'rotate(5deg)',
            fontFamily: 'Segoe UI, Arial, sans-serif',
          }}
        >
          TIN CHẤN ĐỘNG
        </div>

        {/* Masthead ten to bao */}
        <div
          style={{
            borderBottom: '5px double #1A1A1A',
            paddingBottom: 12,
            marginBottom: 16,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 44, fontWeight: 900, letterSpacing: 4 }}>{tenToBao}</div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 8,
              borderTop: '2px solid #1A1A1A',
              paddingTop: 6,
              fontSize: 18,
              fontWeight: 700,
              color: '#57534E',
              fontFamily: 'Segoe UI, Arial, sans-serif',
            }}
          >
            <span>SỐ ĐẶC BIỆT • LỊCH SỬ TOÁN HỌC</span>
            <span>{ngayPhatHanh}</span>
            <span>GIÁ BÁN: 1 NỤ CƯỜI</span>
          </div>
        </div>

        {/* Dong tieu de giat gan */}
        <div
          style={{
            fontSize: tieuDeBao.length > 42 ? 52 : 64,
            fontWeight: 900,
            lineHeight: 1.1,
            textAlign: 'center',
            marginBottom: 16,
            letterSpacing: -0.5,
            fontFamily: 'Segoe UI, Arial, sans-serif',
          }}
        >
          {tieuDeBao}
        </div>

        {/* Tieu de phu hai huoc */}
        {tieuDePhu && bd.hienTieuDePhu && (
          <div
            style={{
              backgroundColor: '#1A1A1A',
              color: '#FEF08A',
              padding: '10px 22px',
              fontSize: 26,
              fontWeight: 800,
              textAlign: 'center',
              marginBottom: 22,
              fontFamily: 'Segoe UI, Arial, sans-serif',
            }}
          >
            {tieuDePhu}
          </div>
        )}

        {/* Phan than bao 2 cot: anh minh hoa nho ben trai + bai bao cach dieu ben phai */}
        <div style={{ display: 'flex', gap: 30, alignItems: 'stretch' }}>
          {/* Khung anh minh hoa nho */}
          <div
            style={{
              width: 560,
              flexShrink: 0,
              border: '4px solid #1A1A1A',
              backgroundColor: '#E8D8B2',
              padding: 12,
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div
              style={{
                width: '100%',
                height: 290,
                backgroundColor: '#1E293B',
                border: '2.5px solid #1A1A1A',
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              {canh.anhBoiCanh ? (
                <Img
                  src={staticFile(canh.anhBoiCanh)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <MinhHoaBaoChiTheoBoiCanh chuDe={chuDeMinhHoa} frame={frame} />
              )}
              {congThucMinhHoa && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: 10,
                    right: 10,
                    backgroundColor: 'rgba(15, 23, 42, 0.92)',
                    border: '2px solid #FACC15',
                    borderRadius: 10,
                    padding: '6px 14px',
                  }}
                >
                  <CongThucMath latex={congThucMinhHoa} fontSize={28} mau="#FEF08A" />
                </div>
              )}
            </div>
            <div
              style={{
                marginTop: 8,
                fontSize: 18,
                fontStyle: 'italic',
                fontWeight: 700,
                color: '#44403C',
                textAlign: 'center',
                fontFamily: 'Segoe UI, Arial, sans-serif',
              }}
            >
              {nhanAnhMinhHoa}
            </div>
          </div>

          {/* Cot bai bao kieu giay in co */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div
              style={{
                fontSize: 25,
                fontWeight: 700,
                lineHeight: 1.45,
                color: '#292524',
                borderLeft: '5px solid #B91C1C',
                paddingLeft: 18,
                fontFamily: 'Segoe UI, Arial, sans-serif',
              }}
            >
              {canh.loiThoai}
            </div>

            {/* Cac dong chu gia bao in tao ket cau to bao chan that */}
            <div style={{ display: 'flex', gap: 20, marginTop: 18 }}>
              {[0, 1].map((col) => (
                <div key={`bcol-${col}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[0.96, 0.88, 0.92, 0.74].map((w, li) => (
                    <div
                      key={`bl-${col}-${li}`}
                      style={{
                        height: 8,
                        width: `${Math.round(w * 100)}%`,
                        backgroundColor: '#78716C',
                        opacity: 0.35,
                        borderRadius: 2,
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
