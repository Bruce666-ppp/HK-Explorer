import type { EventData, Tr } from './model.ts'
const palettes = [
  ['#143c45', '#32988c', '#cbe6cf', '#f19a50'],
  ['#28324e', '#5c70aa', '#ffc885', '#ee644a'],
  ['#5c282e', '#bd4945', '#f7ba68', '#f48d69'],
  ['#123453', '#2a8188', '#f7dca2', '#db613b'],
  ['#33433a', '#63866b', '#edcb84', '#df6639'],
  ['#453253', '#935b86', '#ffcaa6', '#e36859'],
]
export function Print({ e, t }: { e: EventData; t: Tr }) {
  const id = Number(e.id.replace(/\D/g, '')) || e.title.length
  const [dark, mid, light, red] = palettes[id % palettes.length]
  const music = e.categories.includes('music'),
    stage = e.categories.includes('show'),
    film = e.categories.includes('film')
  return (
    <svg
      className="print"
      role="img"
      aria-label={t(
        '主題插畫，非官方海報',
        'Thematic illustration, not an official poster',
      )}
      viewBox="0 0 360 132"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="360" height="132" fill={light} />
      {music ? (
        <>
          <rect width="360" height="132" fill={dark} />
          <circle cx="94" cy="18" r="104" fill={mid} />
          {Array.from({ length: 12 }, (_, i) => (
            <circle
              key={i}
              cx="94"
              cy="18"
              r={43 + i * 5}
              fill="none"
              stroke={dark}
              opacity=".55"
            />
          ))}
          <circle cx="94" cy="18" r="38" fill={red} />
          <circle cx="94" cy="18" r="6" fill={light} />
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              d={`M-20 ${125 + i * 5} C130 ${185 + i * 3} 235 ${-40 + i * 10} 385 ${36 + i * 7}`}
              fill="none"
              stroke={light}
              strokeWidth="2"
            />
          ))}
          <path
            d="M215 0v86a21 14 -20 1 0 6 11V30l62-17v48a21 14 -20 1 0 6 11V0Z"
            fill={red}
          />
        </>
      ) : stage ? (
        <>
          <rect width="360" height="132" fill={dark} />
          <circle cx="180" cy="85" r="71" fill={red} />
          <path d="M170 0 103 132H266L205 0Z" fill={light} opacity=".9" />
          {[0, 1].map((i) => (
            <g key={i} transform={i ? 'translate(360 0) scale(-1 1)' : ''}>
              {Array.from({ length: 9 }, (_, j) => (
                <path
                  key={j}
                  d={`M0 0H${157 - 15 * j}Q${126 - j * 14} 58 ${68 - j * 8} 79Q${94 - j * 10} 106 ${94 - j * 10} 132H0Z`}
                  fill={j % 2 ? red : mid}
                />
              ))}
              <path
                d="M0 80Q50 93 72 79"
                fill="none"
                stroke={light}
                strokeWidth="7"
              />
            </g>
          ))}
          <path
            fill={dark}
            d="m180 40 7 24 23 3-20 13 6 24-17-16-16 16 6-24-20-13 24-3Z"
          />
        </>
      ) : film ? (
        <>
          <rect width="360" height="132" fill={mid} />
          <g transform="rotate(-14 180 65)">
            <rect x="-20" width="410" height="130" fill={dark} />
            {Array.from({ length: 31 }, (_, i) => (
              <g key={i} fill={light}>
                <rect x={i * 15 - 30} y="6" width="8" height="7" />
                <rect x={i * 15 - 30} y="117" width="8" height="7" />
              </g>
            ))}
            {[0, 1, 2].map((i) => (
              <rect
                x={-24 + i * 140}
                y="19"
                width="130"
                height="92"
                key={i}
                fill={[mid, red, light][i]}
              />
            ))}
            <path d="M165 42v46l38-23Z" fill={light} />
          </g>
        </>
      ) : id % 3 === 0 ? (
        <>
          <rect width="360" height="132" fill={mid} />
          <circle cx="236" cy="40" r="70" fill={light} />
          <path d="M0 25 210 93 360 63V132H0Z" fill={dark} />
          {Array.from({ length: 6 }, (_, i) => (
            <path
              key={i}
              d={`M${160 + i * 25} 132V43L${181 + i * 25} 32V132`}
              fill={i % 2 ? red : light}
            />
          ))}
          <path fill={red} d="M0 94 122 55V132H0Z" />
        </>
      ) : (
        <>
          <circle cx={id % 2 ? 275 : 85} cy="37" r="42" fill={red} />
          <path
            d="M0 75 57 41 90 57 141 38 202 59 300 31 360 46V132H0Z"
            fill={mid}
            opacity=".7"
          />
          <path
            d="M0 100 69 72 127 84 189 62 288 90 360 60V132H0Z"
            fill={dark}
          />
          <path d="M0 117q85-36 178-15t182-11v41H0" fill={mid} />
          {Array.from({ length: 6 }, (_, i) => (
            <path
              d={`M${(id + 73 * i) % 270} ${107 + 4 * i}h${20 + 6 * i}`}
              stroke={light}
              key={i}
            />
          ))}
          <path
            d="M179 39q12-1 16 6 4-8 14-10M142 28q10-2 13 4 2-5 10-7"
            stroke={dark}
            fill="none"
            strokeWidth="2"
          />
          <path d="M211 105h56l-7 7h-39z" fill={dark} />
          <path d="M239 49v53h-29q8-40 29-53m5 8 18 45h-18" fill={red} />
        </>
      )}
    </svg>
  )
}
