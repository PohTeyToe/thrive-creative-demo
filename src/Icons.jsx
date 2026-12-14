import React from 'react'

const paths = {
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  back: 'M21 12H4m7-7-7 7 7 7',
  external: 'M5 19 19 5M6 5h13v13',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4l13 8-13 8Z',
  tick: 'm4 12 5 5L20 6',
  download: 'M12 2v13m-5-5 5 5 5-5M3 16v4a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-4',
  copy: 'M9 9h12v12H9zM4 15H3V3h12v1',
  next: 'm9 5 7 7-7 7',
  caret: 'm5 9 7 7 7-7',
}

export default function Icon({ name, size = 20 }) {
  return (
    <svg
      className={'icon ' + name}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'pause' ? 4 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
