// మెనూ రంగు: layout <head> script (server లోనూ import చేయవచ్చు — ఏ library లేదు)
export const NAV_COLOR_KEY = "rb-nav-color";

/** app/layout.tsx <head> లో: మొదటి paint కి ముందే (React కంటే ముందు) దాచిన vars పెట్టడం */
export const NAV_COLOR_BOOT = `try{var v=JSON.parse(localStorage.getItem('${NAV_COLOR_KEY}-vars')||'null');if(v){var r=document.documentElement;for(var k in v)r.style.setProperty(k,v[k]);r.setAttribute('data-nav-color',localStorage.getItem('${NAV_COLOR_KEY}')||'1');}}catch(e){}`;
