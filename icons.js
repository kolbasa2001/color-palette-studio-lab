const glyphs={
 palettes:'M3 5h18v14H3z M9 5v14 M15 5v14',tokens:'M12 2 2 8l10 6 10-6z M2 12l10 6 10-6 M2 16l10 6 10-6',preview:'M2 4h20v15H2z M2 9h20 M8 9v10',audit:'M9 11l4 4L22 5 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12',check:'M5 12l4 4L19 6',warn:'M12 3 2 20h20z M12 9v4 M12 16v.2',
 side:'M3 4h18v16H3z M15 4v16 M18 8v8',inline:'M3 4h18v16H3z M3 11h18 M8 15h8',
 undo:'M9 5 4 10l5 5 M4 10h10q6 0 6 6v3',redo:'M15 5l5 5-5 5 M20 10H10q-6 0-6 6v3',
 system:'M3 4h18v13H3z M8 21h8 M12 17v4',moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',sun:'M12 7a5 5 0 1 0 .01 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1 1 M18 18l1 1 M19 5l-1 1 M5 19l1-1',
 export:'M12 15V3 M7 8l5-5 5 5 M4 14v6h16v-6',import:'M12 3v12 M7 10l5 5 5-5 M4 14v6h16v-6',
 plus:'M5 12h14 M12 5v14',down:'M6 9l6 6 6-6',next:'M9 5l7 7-7 7',close:'M6 6l12 12M6 18 18 6',
 more:'M5 12h.2M12 12h.2M19 12h.2',copy:'M9 9h12v12H9z M15 6V3H3v12h3',
 edit:'M4 20h4L21 7l-4-4L4 16z M14 6l4 4',trash:'M4 6h16 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',
 link:'M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2 M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2',
 unlink:'M17 12l3-3a4 4 0 0 0-6-6l-3 3 M7 12l-3 3a4 4 0 0 0 6 6l3-3 M4 4l16 16',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',unlock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0 M12 14v3',
 reset:'M4 5v6h6 M4 11a8 8 0 1 1 2 7',save:'M4 4h13l3 3v13H4z M8 4v6h8V4 M8 20v-6h8v6',
 up:'M12 20V4m-6 6 6-6 6 6',lower:'M12 4v16m-6-6 6 6 6-6',folder:'M3 6V4h7l2 3h9v13H3z',
 sliders:'M3 7h6m4 0h8M3 17h11m4 0h3 M9 5h4v4H9z M14 15h4v4h-4z',
 arrow:'M4 12h16 M15 7l5 5-5 5',spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z'
}
const icon=k=>'<svg class="icon '+k+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='more'?3.5:1.75)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyphs[k]+'"/></svg>'
const logo='<svg viewBox="0 0 30 30" aria-hidden="true"><g transform="skewX(-13) translate(5 3)"><rect width="8" height="24" rx="3" fill="#9abaff"/><rect x="8" width="8" height="24" rx="3" fill="#526bf2"/><rect x="16" width="8" height="24" rx="3" fill="#30357c"/></g></svg>'
