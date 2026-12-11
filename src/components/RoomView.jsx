import { height as tideAt } from '../lib/tide.js'

// The view from a room's window, drawn for the water at this instant. The sea rises up the mud,
// the creeks in the saltmarsh fill, and boats on the hard float or lean on their keels.
const BOATS = [
  { x: 92, hull: 'a' },
  { x: 214, hull: 'b' },
]

export default function RoomView({ room, at, label }) {
  const h = tideAt(at)
  const water = 214 - (h / 6) * 88 // y of the water's surface, from 214 at datum to 126 at 6 m
  const decorative = !label
  return (
    <svg className={`room-view room-view--${room.faces}`} viewBox="0 0 320 220" role={decorative ? undefined : 'img'} aria-hidden={decorative || undefined} aria-label={label}>
      <defs>
        <clipPath id={`pane-${room.slug}`}>
          <path d="M14 220V96a146 82 0 0 1 292 0v124Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#pane-${room.slug})`}>
        <rect className="room-view__sky" width="320" height="220" />
        <circle className="room-view__sun" cx="238" cy="64" r="15" />
        <rect className="room-view__far" y="104" width="320" height="8" />
        {room.faces === 'sea' && (
          <>
            <path className="room-view__mud" d="M0 132c60-6 130-4 190 2s100 2 130-2v88H0Z" />
            <rect className="room-view__water" y={Math.min(water, 214)} width="320" height="220" />
            <path className="room-view__post" d="M70 150h5v70h-5zM112 156h4v64h-4z" />
          </>
        )}
        {room.faces === 'marsh' && (
          <>
            <path className="room-view__marsh" d="M0 120h320v100H0Z" />
            <path className="room-view__creek" d={`M-10 ${Math.max(150, water + 22)}C60 ${water + 10} 110 ${water + 40} 170 ${water + 22}s110-22 160-4V220H-10Z`} />
            {[24, 58, 96, 140, 188, 230, 276, 300].map((cx, i) => (
              <path key={cx} className="room-view__tuft" d={`M${cx} ${150 + (i % 3) * 14}l-6-18m6 18 2-22m-2 22 8-16`} />
            ))}
          </>
        )}
        {room.faces === 'harbour' && (
          <>
            <path className="room-view__mud" d="M0 128c80 4 200 6 320 0v92H0Z" />
            <rect className="room-view__water" y={Math.min(water, 214)} width="320" height="220" />
            {BOATS.map((b) => {
              const keel = 186
              const afloat = water < keel - 6
              const y = afloat ? water - 4 : keel - 10
              return (
                <g key={b.x} className="room-view__boat" transform={`translate(${b.x} ${y.toFixed(1)}) rotate(${afloat ? 0 : b.hull === 'a' ? -9 : 7})`}>
                  <path d="M-34 0h68l-10 14h-48Z" />
                  <path className="room-view__mast" d="M0 0v-48" />
                </g>
              )
            })}
            <path className="room-view__post" d="M150 140h6v80h-6z" />
          </>
        )}
      </g>
      <path className="room-view__frame" d="M14 220V96a146 82 0 0 1 292 0v124" />
      <path className="room-view__bar" d="M160 16v204M14 128h292" />
    </svg>
  )
}
