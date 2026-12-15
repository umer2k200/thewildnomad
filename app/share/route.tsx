import { ImageResponse } from 'next/og'
export function GET() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        height: '100%',
        width: '100%',
        background: '#121212',
        color: '#F2EFEA',
        padding: 90,
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      <div style={{ fontSize: 36, color: '#ef834a', letterSpacing: 6 }}>THE WILD NOMAD</div>
      <div style={{ fontSize: 90, marginTop: 40, lineHeight: 1.05 }}>
        In search of roads worth remembering.
      </div>
      <div style={{ fontSize: 30, marginTop: 50 }}>
        Motorcycle journeys through Pakistan · Muhammad Umer Zeeshan
      </div>
    </div>,
    { width: 1200, height: 630 },
  )
}
