// Small inline line icons keep the workbench independent of fonts and CDNs.
const paths = {
  new:'M5 3h9l5 5v13H5ZM14 3v6h5M8 14h8m-4-4v8',
  open:'M3 18V5h7l2 3h8v3M3 19l3-8h16l-3 8Z',
  save:'M4 3h13l4 4v14H3V3ZM8 3v6h8V3M7 21v-8h10v8',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  help:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M8.8 9a3.2 3.2 0 1 1 5 2.65C12 12.8 12 13 12 14M12 17h.01',
  play:'M6 4v16l14-8Z',
  search:'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 6 6',
  pointer:'M4 3l16 9-7 1 4 7-3 1.5-4-7L6 20Z',
  paint:'M9 13 19 3q3-1 2 2L11 16M6 14q2-1 4 1c2 4-2 6-8 5 3-2 1-5 4-6Z',
  hand:'M6 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v6-4a1.5 1.5 0 0 1 3 0v7c0 4-2 7-6 7-3 0-5-1-7-4l-3-5q0-3 4 0Z',
  pin:'M12 22s-7-8-7-13a7 7 0 1 1 14 0c0 5-7 13-7 13ZM12 11a2 2 0 1 1 0-4 2 2 0 1 1 0 4',
  undo:'M9 5 3 11l6 6M4 11h10q6 0 6 7',
  redo:'m15 5 6 6-6 6m5-6H10q-6 0-6 7',
  grid:'M3 3h18v18H3ZM9 3v18m6 0V3M3 9h18M3 15h18',
  hex:'M12 2 21 7v10l-9 5-9-5V7ZM12 9v4m0 3h.01',
  roof:'m2 12 10-8 10 8M5 10v10h14V10M2 15h20',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  fit:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  sliders:'M4 7h5m4 0h7M4 17h9m4 0h3M9 4v6h4V4ZM13 14v6h4v-6Z',
  back:'M20 12H4m7-7-7 7 7 7',close:'M5 5l14 14M5 19 19 5',
  delete:'M3 6h18M9 6V3h6v3M5 6l1.5 15h11L19 6M10 10v7m4-7v7',
  copy:'M8 8h13v13H8ZM4 15H3V3h12v1',
  terrain:'m2 12 10-6 10 6-10 6Z',walls:'M3 6h18v13H3ZM3 12h18M9 6v6m6 0v7',
  props:'m3 7 9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10',
  check:'m4 12 5 5L20 6',warning:'M12 3 2 20h20ZM12 9v4m0 3h.01',
  enter:'M20 6v9H4m5-5-5 5 5 5'
}
export const icon = name =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>'
