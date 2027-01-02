"use strict";
/* La boutique de l'accueil : lead, zone, nombre. Ensuite, la page /commander/ prend les informations et envoie au paiement. */
{
const VOLS = [10, 20, 30, 50], F = $("f"), Q = new URLSearchParams(location.search);
const C = { type: "carre", zone: "france", nb: 20 };
try { const s = JSON.parse(garde.lire("ml-panier") || "{}"); for (const k in C) if (typeof s[k] === typeof C[k]) C[k] = s[k]; } catch {}
if (!TYPES[C.type]) C.type = "carre"; if (!ZONES[C.zone]) C.zone = "france"; if (!(C.nb >= MINI && C.nb <= 2000)) C.nb = 20;
if (TYPES[Q.get("lead")]) C.type = Q.get("lead");
let envoi = false;

$("vols").innerHTML = VOLS.map(n => `<label class="volu"><input type="radio" name="vol" value="${n}"><b>${n}</b><small>leads</small></label>`).join("") +
  `<label class="volu autre"><span class="vh">Un autre nombre de leads</span><input id="nb" type="number" inputmode="numeric" min="${MINI}" max="2000" step="1" placeholder="Autre"></label>`;
F.querySelectorAll("[name=type]").forEach(i => i.checked = i.value === C.type);
F.querySelectorAll("[name=zone]").forEach(i => i.checked = i.value === C.zone);

const boutons = t => document.querySelectorAll("#go,.barre .btn").forEach(b => { b.textContent = t || "Commander"; b.disabled = !!t; });

/* ---------- les prix et le ticket suivent chaque choix ---------- */
function calcul() {
  const n = C.nb > 0 ? C.nb : 0, p = prixLead(C.zone, n, C.type), pn = prixNormal(C.zone, n, C.type);
  F.querySelectorAll("[name=vol]").forEach(i => i.checked = +i.value === C.nb);
  if (document.activeElement !== $("nb")) $("nb").value = VOLS.includes(C.nb) || !C.nb ? "" : C.nb;
  for (const t in TYPES) F.querySelector(`[data-pl=${t}]`).dataset.prix = F.querySelector(`[data-pn=${t}]`).dataset.normal = `${C.zone},${n},${t}`;
  prixDom(F);
  F.querySelectorAll("[data-zp]").forEach(e => { const z = e.dataset.zp, a = prixLead(z, n, C.type), b = prixNormal(z, n, C.type); e.innerHTML = euro(a) + (b > a ? `<s>${euro(b)}</s>` : ""); });
  F.querySelectorAll("[name=zone]").forEach(i => i.setAttribute("aria-label", `${ZONES[i.value]} : ${euro(prixLead(i.value, n, C.type))} le lead`));
  $("vol-n").textContent = insec(n >= VOLUME ? `Dès ${VOLUME} leads : ${euro(p)} le lead au lieu de ${euro(prixLead(C.zone, 1, C.type))}.` : `Dès ${VOLUME} leads, le lead passe à ${euro(prixLead(C.zone, VOLUME, C.type))}.`);
  $("recap").innerHTML = [["Lead", C.type === "ultra" ? "<em>ULTRA</em>" : "CARRÉ"], ["Zone", ZONES[C.zone]], ["Volume", n + " leads"], ["Prix du lead", euro(p) + (pn > p ? ` <s>${euro(pn)}</s>` : "")]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
  compteur($("total"), p * n); compteur($("barre-total"), p * n);
  $("eco").textContent = pn > p && n ? `Promo 2027 : ${euro((pn - p) * n)} de moins` : "";
  $("barre-d").textContent = `${n} leads ${TYPES[C.type]}, ${euro(p)} le lead`;
  garde.ecrire("ml-panier", JSON.stringify(C));
}
F.addEventListener("input", e => {
  const t = e.target;
  if (t.name === "type") C.type = t.value; else if (t.name === "zone") C.zone = t.value; else if (t.name === "vol") C.nb = +t.value;
  else if (t.id === "nb") C.nb = Math.floor(+t.value) || 0;
  $("nb-e").textContent = "";
  calcul();
});
$("nb").addEventListener("blur", () => { if (!$("nb").value && !VOLS.includes(C.nb)) C.nb = 20; calcul(); });

F.onsubmit = e => {
  e.preventDefault(); if (envoi) return;
  if (!(C.nb >= MINI && C.nb <= 2000)) { $("nb-e").textContent = `Entre ${MINI} et 2 000 leads.`; $("vols").scrollIntoView({ block: "center" }); return; }
  garde.ecrire("ml-panier", JSON.stringify(C)); envoi = true; boutons("Un instant"); location.href = "commander/" + location.search;
};
addEventListener("pageshow", () => { envoi = false; boutons(); });

/* Sur mobile : le total et le bouton restent sous le pouce tant que le ticket n'est pas à l'écran. */
if ("IntersectionObserver" in window) {
  let dans = false, bouton = false; const maj = () => $("barre").hidden = !dans || bouton;
  new IntersectionObserver(x => { dans = x[0].isIntersecting; maj(); }).observe(F);
  new IntersectionObserver(x => { bouton = x[0].isIntersecting; maj(); }).observe($("go"));
}
calcul();
}
