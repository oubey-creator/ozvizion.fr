"use strict";
/* Accueil : tout ce qui bouge. */
{
if (/^#espace/.test(location.hash)) location.replace("espace/#" + location.hash.replace(/^#espace-?/, ""));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), tel = () => innerWidth < 761;
/* ---- le carton et ses objets qui tournent autour, la promo et les étoiles qui virevoltent ---- */
const M = [...document.querySelectorAll(".manege")].map(e => ({ e, obs: [...e.querySelectorAll(".ob")], bt: e.querySelector(".bt"), vu: false }));
const V = [...document.querySelectorAll(".vol")], une = document.querySelector(".une"); let sx = 0, sy = 0, cx = 0, cy = 0, uneVue = true;
if (window.IntersectionObserver) { const io = new IntersectionObserver(L => L.forEach(x => { const m = M.find(m => m.e === x.target); if (m) m.vu = x.isIntersecting; else uneVue = x.isIntersecting; })); M.forEach(m => io.observe(m.e)); io.observe(une); } else M.forEach(m => m.vu = true);
addEventListener("pointermove", e => { if (e.pointerType === "mouse") { sx = e.clientX / innerWidth - .5; sy = e.clientY / innerHeight - .5; } }, { passive: true });
function tourne(T) {
  const t = T / 1000; cx += (sx - cx) * .06; cy += (sy - cy) * .06;
  for (const m of M) if (m.vu) {
    const W = m.e.clientWidth, H = m.e.clientHeight, rx = Math.min(W * .47, 330), ry = H * .2;
    m.obs.forEach((o, i) => { const a = i / m.obs.length * 6.283 + t * .55, k = Math.sin(a); o.style.transform = `translate(${(Math.cos(a) * rx + cx * 50 * (1 + k)).toFixed(1)}px,${(H * .05 + k * ry - Math.cos(t * 1.3 + i) * 14 - H * .07 * (1 - k) + cy * 30).toFixed(1)}px) scale(${(.74 + k * .28).toFixed(3)}) rotate(${(Math.sin(t * .9 + i * 2) * 16).toFixed(1)}deg)`; o.style.zIndex = k > 0 ? 30 : 5; });
    m.bt.style.transform = `translate(${(cx * -26).toFixed(1)}px,${(Math.sin(t * 1.5) * 9 + cy * -16).toFixed(1)}px) rotate(${(Math.sin(t * .8) * 2.4 + cx * 5).toFixed(2)}deg)`;
  }
  if (uneVue && V.length) {
    const W = une.clientWidth, H = une.clientHeight, p = tel();
    V.forEach((v, i) => { // la promo part à gauche, à droite, et les étoiles la suivent
      const u = t * .42 - i * .34, x = p ? W * (.5 + .4 * Math.sin(u)) : W * (.52 + .42 * Math.sin(u)), y = p ? H * .7 + Math.sin(u * 2.3) * 26 : H * .2 + Math.sin(u * 2.1) * 26 + Math.cos(u * 3) * 14;
      v.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(Math.cos(u) * 14).toFixed(1)}deg) scale(${i ? (1 - i * .2).toFixed(2) : (1 + .07 * Math.sin(t * 3)).toFixed(3)})`;
    });
  }
  if (!calme) requestAnimationFrame(tourne);
}
requestAnimationFrame(T => tourne(calme ? 2600 : T));
/* ---- au défilement : la vidéo se redresse, les panneaux s'empilent ---- */
const L = $("lecteur"), E = [...document.querySelectorAll(".etape")], T0 = $("tel");
function defile() {
  if (calme) return; const h = innerHeight;
  { const r = L.parentNode.getBoundingClientRect(), k = clamp((h - r.top) / (h * .75), 0, 1); L.style.transform = `perspective(1300px) rotateX(${((1 - k) * 16).toFixed(2)}deg) scale(${(.9 + k * .1).toFixed(4)})`; }
  E.forEach((e, i) => { const n = E[i + 1]; if (!n) return; const k = clamp((h - n.getBoundingClientRect().top) / (h * .85), 0, 1); e.style.transform = k > .01 ? `scale(${(1 - k * .055).toFixed(4)})` : ""; });
  { const r = T0.parentNode.getBoundingClientRect(), k = clamp((h - r.top) / (h + r.height), 0, 1); T0.style.transform = `rotateY(${(28 - k * 50).toFixed(2)}deg) rotateX(${(9 - k * 14).toFixed(2)}deg)`; }
}
let pret = false; addEventListener("scroll", () => { if (!pret) { pret = true; requestAnimationFrame(() => { pret = false; defile(); }); } }, { passive: true }); addEventListener("resize", defile); defile();
/* ---- la vidéo : elle tourne sans le son, un clic la relance avec ---- */
{
  const v = L.querySelector("video"), f = tel() ? "vsl-v" : "vsl-h", fil = L.querySelector(".fil-v"); v.poster = f + ".jpg"; let avec = false;
  const source = () => { if (!v.src) v.src = f + ".mp4"; };
  if (window.IntersectionObserver) new IntersectionObserver(x => { if (x[0].isIntersecting) { source(); if (!avec && !calme) v.play().catch(() => {}); } else if (!avec) v.pause(); }, { rootMargin: "120px" }).observe(L); else source();
  L.querySelector(".son").onclick = () => { source(); if (!avec) { avec = true; v.loop = false; v.muted = false; v.currentTime = 0; v.play(); L.classList.add("lit"); } else if (v.paused) v.play(); else v.pause(); };
  v.onplay = () => L.classList.remove("pause"); v.onpause = () => { if (avec) { L.classList.add("pause"); L.querySelector(".son span").lastChild.textContent = v.ended ? "Revoir" : "Reprendre"; } };
  v.ontimeupdate = () => { if (v.duration) fil.firstChild.style.width = v.currentTime / v.duration * 100 + "%"; };
  fil.onclick = e => { const r = fil.getBoundingClientRect(); v.currentTime = (e.clientX - r.left) / r.width * v.duration; };
}
/* ---- le tri : les curieux tombent, les autres arrivent ---- */
const P = $("portes"), perso = '<svg viewBox="0 0 40 40"><circle cx="20" cy="14" r="7.5"/><path d="M5 37c1-9 7-13 15-13s14 4 15 13z"/></svg>';
if (P && !calme && P.animate) {
  const portes = [...P.querySelectorAll(".porte")], N = portes.length, rang = () => tel(); let n = 0, tour = 0, h = 0;
  const pose = () => portes.forEach((e, i) => { if (rang()) e.style.top = 62 + i * 78 + "px"; else e.style.top = ""; }); pose(); addEventListener("resize", pose);
  const lance = () => {
    if (document.hidden) return; const col = rang(), W = P.clientWidth, H = P.clientHeight, g = document.createElement("div"), sort = tour % 5 === 2 ? 9 : tour % 5 === 4 ? 9 : (tour * 7) % N; tour++;
    g.className = "gens"; g.innerHTML = perso; P.append(g);
    const a = col ? { x: W * (.42 + .16 * Math.random()), y: -40 } : { x: -50, y: H * (.46 + .12 * Math.random()) }, fin = sort < N ? portes[sort] : null;
    const but = fin ? (col ? { x: a.x, y: fin.offsetTop } : { x: fin.offsetLeft, y: a.y }) : col ? { x: W * .5, y: H - 92 } : { x: W * .925, y: a.y };
    const d = fin ? 700 + sort * 520 : 3600, tr = (p, r = 0, s = 1) => `translate(${p.x}px,${p.y}px) rotate(${r}deg) scale(${s})`;
    if (!fin) setTimeout(() => g.classList.add("bon"), d * .86);
    g.animate([{ transform: tr(a) }, { transform: tr(but) }], { duration: d, easing: "linear", fill: "forwards" }).onfinish = () => {
      if (!fin) { n++; $("recus").textContent = n; $("recus").animate([{ transform: "scale(1.5)" }, { transform: "none" }], { duration: 400, easing: "cubic-bezier(.2,1.6,.4,1)" }); portes.forEach(p => { p.classList.add("ok"); setTimeout(() => p.classList.remove("ok"), 260); }); return g.remove(); }
      const s = { x: but.x + (col ? (tour % 2 ? 1 : -1) * W * .7 : -70), y: but.y + (col ? 60 : H) }; g.animate([{ transform: tr(but) }, { transform: tr({ x: but.x - (col ? 0 : 34), y: but.y - 26 }, -30), offset: .25 }, { transform: tr(s, -200, .7), opacity: 0 }], { duration: 720, easing: "ease-in", fill: "forwards" }).onfinish = () => g.remove();
    };
  };
  new IntersectionObserver(x => { clearInterval(h); if (x[0].isIntersecting) { lance(); h = setInterval(lance, 620); } }).observe(P);
}
/* ---- le téléphone : les leads tombent ---- */
const mini = $("mini"), G = [["Martine D.", "28000", "fioul"], ["Gérard P.", "35500", "gaz"], ["Sylvie R.", "60200", "gaz"], ["Alain B.", "71100", "fioul"], ["Nadia K.", "44300", "gaz"], ["Patrick L.", "14200", "fioul"], ["Chantal M.", "37300", "gaz"], ["Didier F.", "49100", "fioul"]];
{
  let n = 5, h = 0;
  const rend = neuf => { mini.innerHTML = `<div class="mini-t"><span>${n} sur 20</span><span class="vif">En direct</span></div><div class="jauge"><i style="width:${n * 5}%"></i></div>` + [0, 1, 2, 3, 4].map(i => { const g = G[(n - 1 - i + 80) % 8]; return `<div class="lead${neuf && !i ? " neuf" : ""}"><div><b>${g[0]}</b><small>${g[1]}, ${g[2]}</small></div><span>Appeler</span></div>`; }).join("") + "<small>Exemple, personnes inventées</small>"; };
  rend(); if (!calme && window.IntersectionObserver) new IntersectionObserver(e => { clearInterval(h); if (e[0].isIntersecting) h = setInterval(() => { n = n >= 20 ? 5 : n + 1; rend(true); }, 1900); }).observe(mini);
}
}
