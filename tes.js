
const tgl = "2026-10-31";
const [yyyy, mm, dd] = tgl.split("-").map(Number);

const t = new Date(yyyy, mm - 1, dd);
let m = t.getMonth() + 1;
let nm = m + 1;
let y = t.getFullYear();
if (nm > 12) {
	nm -= 12;
	y += 1;
}
const last = new Date(y, nm, 0).getDate();
const tglL = Math.min(last, t.getDate());
const jatuhTempo = `${y}-${nm}-${tglL}`;
console.log(jatuhTempo);
