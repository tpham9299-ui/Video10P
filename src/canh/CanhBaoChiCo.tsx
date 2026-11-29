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

    case 'ban_thao':
    default:
      return (
        <svg width={520} height={290} viewBox="0 0 520 290">
          <rect x={0} y={0} width={520} height={290} fill="#2B2118" />
          {/* Ban go & cuon ban thao mo rong + den nen + compa */}
          <rect x={30} y={194} width={460} height={96} fill="#5C3A21" stroke="#1A1A1A" strokeWidth={3.5} />
          {/* Trang giay ban thao co so do hinh hoc */}
          <rect x={112} y={56} width={250} height={172} rx={6} fill="#FAF2DC" stroke="#1A1A1A" strokeWidth={4} />
          <circle cx={194} cy={138} r={44} fill="none" stroke="#92400E" strokeWidth={3} />
          <polygon points="194,94 232,162 156,162" fill="none" stroke="#1E3A8A" strokeWidth={2.8} />
          <line x1={258} y1={96} x2={340} y2={96} stroke="#44403C" strokeWidth={3.5} strokeLinecap="round" />
          <line x1={258} y1={122} x2={334} y2={122} stroke="#44403C" strokeWidth={3} strokeLinecap="round" />
          <line x1={258} y1={148} x2={342} y2={148} stroke="#B91C1C" strokeWidth={3} strokeLinecap="round" />
          <line x1={258} y1={174} x2={318} y2={174} stroke="#44403C" strokeWidth={3} strokeLinecap="round" />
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
