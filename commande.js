"use strict";
/* La boutique de l'accueil : lead, zone, volume, puis paiement par carte sur Shopify. Aucun compte à créer. */
{
const VOLS = [5, 10, 20, 50, 100, 200, 300], F = $("f"), Q = new URLSearchParams(location.search);
const C = { type: "carre", zone: "france", deps: "", nb: 20 };
try { const s = JSON.parse(garde.lire("ml-panier") || "{}"); for (const k in C) if (typeof s[k] === typeof C[k]) C[k] = s[k]; } catch {}
if (!TYPES[C.type]) C.type = "carre"; if (!ZONES[C.zone]) C.zone = "france"; if (!(C.nb >= 5 && C.nb <= 2000)) C.nb = 20;
if (TYPES[Q.get("lead")]) C.type = Q.get("lead");
let envoi = false;

$("vols").innerHTML = VOLS.map(n => `<label class="vol"><input type="radio" name="vol" value="${n}"><b>${n}</b><small>leads</small></label>`).join("") +
  `<label class="vol autre"><span class="vh">Un autre nombre de leads</span><input id="nb" type="number" inputmode="numeric" min="5" max="2000" step="1" placeholder="Autre"></label>`;
$("deps").value = C.deps;
F.querySelectorAll("[name=type]").forEach(i => i.checked = i.value === C.type);
F.querySelectorAll("[name=zone]").forEach(i => i.checked = i.value === C.zone);

const zoneDite = () => { const D = lireDeps(C.deps).bons; return C.zone === "deps" ? (D.length ? D.join(", ") : "À préciser") : ZONES[C.zone]; };
const boutons = t => document.querySelectorAll("#go,.barre .btn").forEach(b => { b.textContent = t || "Payer par carte"; b.disabled = !!t; });

/* ---------- les prix et le ticket suivent chaque choix ---------- */
function calcul() {
  const n = C.nb > 0 ? C.nb : 0, p = prixLead(C.zone, n, C.type), pn = prixNormal(C.zone, n, C.type), D = lireDeps(C.deps).bons;
  $("c-deps").hidden = C.zone !== "deps";
  F.querySelectorAll("[name=vol]").forEach(i => i.checked = +i.value === C.nb);
  if (document.activeElement !== $("nb")) $("nb").value = VOLS.includes(C.nb) || !C.nb ? "" : C.nb;
  for (const t in TYPES) F.querySelector(`[data-pl=${t}]`).dataset.prix = F.querySelector(`[data-pn=${t}]`).dataset.normal = `${C.zone},${n},${t}`;
  prixDom(F);
  F.querySelectorAll("[data-zp]").forEach(e => { const z = e.dataset.zp, a = prixLead(z, n, C.type), b = prixNormal(z, n, C.type); e.innerHTML = (b > a ? `<s>${euro(b)}</s>` : "") + euro(a); });
  F.querySelectorAll("[name=zone]").forEach(i => i.setAttribute("aria-label", `${ZONES[i.value]} : ${euro(prixLead(i.value, n, C.type))} le lead`));
  $("deps-n").textContent = C.zone !== "deps" || !C.deps.trim() ? "" : D.length >= DEPS_MIN ? `${D.length} départements.` : `${D.length} sur ${DEPS_MIN}. Encore ${DEPS_MIN - D.length}.`;
  $("vol-n").textContent = insec(n >= VOLUME ? `Dès ${VOLUME} leads : ${euro(p)} le lead au lieu de ${euro(prixLead(C.zone, 1, C.type))}.` : `Dès ${VOLUME} leads, le lead passe à ${euro(prixLead(C.zone, VOLUME, C.type))}.`);
  $("recap").innerHTML = [["Lead", C.type === "ultra" ? "<em>ULTRA</em>" : "CARRÉ"], ["Zone", esc(zoneDite())], ["Volume", n + " leads"], ["Prix du lead", euro(p) + (pn > p ? ` <s>${euro(pn)}</s>` : "")]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
  compteur($("total"), p * n); compteur($("barre-total"), p * n);
  $("eco").textContent = pn > p && n ? `Promo 2027 : ${euro((pn - p) * n)} de moins` : "";
  $("barre-d").textContent = `${n} leads ${TYPES[C.type]}, ${euro(p)} le lead`;
  garde.ecrire("ml-panier", JSON.stringify(C));
}
F.addEventListener("input", e => {
  const t = e.target;
  if (t.name === "type") C.type = t.value; else if (t.name === "zone") C.zone = t.value; else if (t.name === "vol") C.nb = +t.value;
  else if (t.id === "nb") C.nb = Math.floor(+t.value) || 0; else if (t.id === "deps") C.deps = t.value;
  for (const i of ["deps-e", "nb-e", "f-e"]) $(i).textContent = ""; $("ferme").hidden = true;
  calcul();
});
$("nb").addEventListener("blur", () => { if (!$("nb").value && !VOLS.includes(C.nb)) C.nb = 20; calcul(); });

/* ---------- le paiement ---------- */
/* Le panier Shopify de cette commande : la variante du lead, de la zone et du palier, en quantité = nombre de leads. */
function panier() {
  const u = new URL(`https://${BOUTIQUE}/cart/${VARIANTES[C.type][C.zone][palier(C.nb)]}:${C.nb}`), mail = session.compte.email || "", source = Q.get("source");
  if (mailOk(mail)) u.searchParams.set("checkout[email]", mail);
  if (C.zone === "deps") u.searchParams.set("attributes[Departements]", lireDeps(C.deps).bons.join(", "));
  if (source) u.searchParams.set("attributes[Source]", source.slice(0, 60));
  return u.href;
}
/* La boutique peut-elle encaisser ? Shopify répond ici sans clé : « locked » tant qu'elle est fermée au public,
   et la liste des cartes acceptées une fois le paiement activé. Sans réponse, on tente le paiement. */
async function ouverte() {
  try {
    const r = await fetch(`https://${BOUTIQUE}/api/2026-10/graphql.json`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: "{shop{paymentSettings{acceptedCardBrands}}}" }), signal: AbortSignal.timeout(4000) });
    const j = await r.json();
    if (j.errors) return !/locked/i.test(JSON.stringify(j.errors));
    return j.data.shop.paymentSettings.acceptedCardBrands.length > 0;
  } catch { return true; }
}
function fermee() {
  const ligne = `${C.nb} leads ${TYPES[C.type]}, ${zoneDite()}, ${euro(prixLead(C.zone, C.nb, C.type) * C.nb)}`.replace(/\u00a0/g, " ");
  const lien = "mailto:direction@ozvizion.fr?subject=" + encodeURIComponent("Ma commande Monsieur Lead") + "&body=" + encodeURIComponent(`Bonjour,\n\nJe souhaite commander : ${ligne}.\n\nMon entreprise :\nMon téléphone :\n`);
  $("ferme").innerHTML = `<b>Le paiement par carte ouvre très bientôt.</b>Envoyez-moi votre commande par <span class="nb">e-mail</span>${insec(" : je vous réponds avec votre lien de paiement.")}<a class="btn j" href="${esc(lien)}">Envoyer ma commande</a>`;
  $("ferme").hidden = false; $("ferme").scrollIntoView({ block: "center" });
}
F.onsubmit = async e => {
  e.preventDefault(); if (envoi) return;
  if (C.zone === "deps") {
    const d = lireDeps(C.deps), m = d.faux.length ? `Département non reconnu : ${d.faux.join(", ")}.` : d.bons.length < DEPS_MIN ? `Il faut ${DEPS_MIN} départements au minimum. Vous en avez ${d.bons.length}.` : "";
    if (m) { $("deps-e").textContent = insec(m); $("deps").scrollIntoView({ block: "center" }); $("deps").focus({ preventScroll: true }); return; }
  }
  if (!(C.nb >= 5 && C.nb <= 2000)) { $("nb-e").textContent = "Entre 5 et 2 000 leads."; $("vols").scrollIntoView({ block: "center" }); return; }
  const url = panier(); $("go").dataset.url = url;
  if (DEMO) return info("Démonstration : sur ozvizion.fr, la page de paiement s'ouvre ici.");
  envoi = true; boutons("Un instant");
  if (await ouverte()) return void (location.href = url);
  envoi = false; boutons(); fermee();
};
addEventListener("pageshow", () => { envoi = false; boutons(); }); // retour depuis la page de paiement

/* Sur mobile : le total et le bouton restent sous le pouce tant que le ticket n'est pas à l'écran. */
if ("IntersectionObserver" in window) {
  let dans = false, bouton = false; const maj = () => $("barre").hidden = !dans || bouton;
  new IntersectionObserver(x => { dans = x[0].isIntersecting; maj(); }).observe(F);
  new IntersectionObserver(x => { bouton = x[0].isIntersecting; maj(); }).observe($("go"));
}
calcul();
}
