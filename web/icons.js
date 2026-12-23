const paths={
 paw:'<g fill="currentColor" stroke="none"><ellipse cx="3.7" cy="10" rx="2.46" ry="3.3" transform="rotate(-20 4 10)"/><ellipse cx="9" cy="5" rx="2.5" ry="3.46"/><ellipse cx="15.4" cy="5" rx="2.5" ry="3.46"/><ellipse cx="20.4" cy="10" rx="2.46" ry="3.3" transform="rotate(20 20 10)"/><path d="M12 10C8 10 1 18 5 21S10 20 12 20 17 24 20 20 16 10 12 10"/></g>',
 water:'<path d="M12 2C9 7 4 11 5 16a7.2 7.2 0 0 0 14-2c0-4-5-10-7-12Z"/><path d="M9 14q0 3 3 4"/>',
 food:'<path d="M6 12Q14 1 22 12Q14 23 6 12L2 17V7Z"/><circle cx="16.7" cy="11" r=".75" fill="currentColor"/>',
 sleep:'<path d="M19 14A8.8 8.8 0 0 1 10 3a9.4 9.4 0 1 0 9 11Z"/><path d="M15 4h6l-6 6h6"/>',
 friends:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2M16 4a4 4 0 0 1 0 8M18 14q5 1 4 7"/>',
 audio:'<path d="M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q7 8 0 16"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6"/>',
 left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
 shield:'<path d="m12 2 8 3v7q-1 6-8 10-7-4-8-10V5z"/><path d="m9 12 2 2 4-5"/>',
 dice:'<rect x="3" y="3" width="18" height="18" rx="5" transform="rotate(12 12 12)"/><path d="M8.9 7.5h.3m5.8 9h.3M12 12h.2" stroke-width="3"/>',
 poop:'<path d="M7 11Q4 7 10 6L9 2q8 0 7 6 4 0 3 6 6 4 0 7H5q-6-2-1-7-1-4 3-3ZM5 14h4m5 0h2"/>',
 up:'<path d="M5 11 12 4l7 7m-7-6v13M5 21h14"/>',
 help:'<path d="M7 8a5 5 0 1 1 8 4q-3 1.5-3 4M12 20v.1" stroke-width="3"/>',
 gear:'<path d="m10 2 4 0 1 3 3 1 3 0 1 4-2 2 2 3-2 3-3 0-3 2-1 2h-3l-1-3-3-1-3 0-1-4 2-2-2-3 2-3 3 0 2-1Z"/><circle cx="12" cy="12" r="3"/>',
 eye:'<path d="M2 12q10-16 20 0Q12 28 2 12Z"/><circle cx="12" cy="12" r="4"/>',
 camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>',
 plus:'<path d="M12 4v16m-8-8h16" stroke-width="5"/>',
 palette:'<path d="M12 3a9 9 0 1 0 0 18c1.7 0 2.4-1.4 1.6-2.6-.8-1.3.2-2.4 1.7-2.4H18a3 3 0 0 0 3-3.2A9.4 9.4 0 0 0 12 3Z"/><circle cx="7.8" cy="10" r=".9" fill="currentColor"/><circle cx="10.6" cy="6.8" r=".9" fill="currentColor"/><circle cx="15" cy="7.4" r=".9" fill="currentColor"/><circle cx="17.4" cy="11.3" r=".9" fill="currentColor"/>',
 close:'<path d="M5 5l14 14m0-14L5 19"/>',join:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2v20M4 6q8 6 16 0M4 18q8-6 16 0"/>',
 treasure:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>'
}
export function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">'+paths[k]+'</svg>'}
export function portrait(i){
 const c=['#e98a36','#fff8eb','#fffdf2','#373643','#a19a92'][i]
 return '<svg viewBox="0 0 60 60"><path d="M9 26 8 10Q7 5 12 8L24 16Q30 14 36 16L49 8Q53 6 52 11L51 26Q64 53 30 53T9 26" fill="'+c+'" stroke="#48382c" stroke-width="2.4"/>'+
 (i===1?'<path d="M9 27 9 9 25 17 22 29Z" fill="#343237"/><path d="M35 17 51 9 51 27 48 37Q35 33 35 17" fill="#e28234"/>':'')+
 (i===0||i===4?'<path d="M21 17l4 7 1-8 5 8 3-8 1 8 4-7" fill="'+(i===0?'#994621':'#484341')+'"/>':'')+
 '<path d="M12 21v-8l7 6m29 2v-8l-7 6" fill="#ed9983"/><ellipse cx="30" cy="42" rx="13" ry="9" fill="#fff3dc"/><g fill="'+(i===3?'#ffd657':'#292326')+'"><ellipse cx="20" cy="32" rx="3.3" ry="4.8"/><ellipse cx="40" cy="32" rx="3.3" ry="4.8"/></g><path d="M26 37h8l-4 4Z" fill="#c26e58"/><path d="M25 41q3 4 5 0 3 4 5 0" stroke="#443126" fill="none" stroke-width="1.6"/></svg>'
}
for(const el of document.querySelectorAll('[data-i]'))el.innerHTML=icon(el.dataset.i)
