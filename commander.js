"use strict";
/* Page « Votre commande » : lead, zone, volume, formule, départ, puis coordonnées. */
{
const VOLS = [5, 10, 20, 50, 100, 200, 300];
const plus = n => { const d = new Date(jourParis() + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const MIN = plus(2), MAX = plus(120);
const C = { type: "carre", zone: "france", deps: "", nb: 20, rythme: "unique", date: MIN };
try { const s = JSON.parse(garde.lire("ml-panier") || "{}"); for (const k in C) if (typeof s[k] === typeof C[k]) C[k] = s[k]; } catch {}
if (!TARIF[C.zone]) C.zone = "france"; if (!TYPES[C.type]) C.type = "carre"; if (!(C.date >= MIN && C.date <= MAX)) C.date = MIN; if (C.rythme !== "hebdo") C.rythme = "unique";
const voulu = new URLSearchParams(location.search).get("lead"); if (TYPES[voulu]) C.type = voulu;
let etape = 1, envoi = false, mois = C.date.slice(0, 7);

const carte = (nom, val, titre, sous) => `<label class="opt"><input type="radio" name="${nom}" value="${val}" ${C[nom] === val ? "checked" : ""}><b>${titre}</b><small>${sous}</small></label>`;
$("types").innerHTML = carte("type", "carre", "Lead CARRÉ", "Qualifié et exclusif, 5 critères") + carte("type", "ultra", "Lead ULTRA", `7 critères, ${ULTRA} € de plus par lead`);
$("zones").innerHTML = Object.entries({ france: "H1, H2 et H3", h1h2: "Sans la zone H3", h1: "La zone H1 seule", h2: "La zone H2 seule", deps: `${DEPS_MIN} départements au minimum` }).map(([k, s]) => carte("zone", k, ZONES[k], s)).join("");
$("vols").innerHTML = VOLS.map(n => `<label class="opt"><input type="radio" name="vol" value="${n}"><b>${n}</b><small>leads</small></label>`).join("");
$("rythmes").innerHTML = carte("rythme", "unique", "En une fois", "Une seule commande") + carte("rythme", "hebdo", "Commande hebdomadaire", "Client fidèle");
$("nb").value = C.nb; $("deps").value = C.deps;

/* ---------- les tarifs, à gauche ---------- */
function tarifs() {
  const t = C.type, tete = `<thead><tr><th scope="col">Lead ${TYPES[t]}</th><td>le lead</td><td>dès ${VOLUME}</td></tr></thead>`;
  const rang = (nom, z, f, barre) => `<tr><th scope="row">${nom}</th>${[1, VOLUME].map(n => `<td>${barre ? "<s>" : ""}${euro(f(z, n, t))}${barre ? "</s>" : ""}</td>`).join("")}</tr>`;
  const Z = [["France entière", "france"], ["H1 + H2", "h1h2"], ["H1", "h1"], ["H2", "h2"]];
  $("t-promo").innerHTML = tete + "<tbody>" + Z.map(([n, z]) => rang(n, z, prixLead)).join("") + "</tbody>";
  $("t-base").innerHTML = tete + "<tbody>" + Z.map(([n, z]) => rang(n, z, prixNormal, enPromo())).join("") + rang(`Dès ${DEPS_MIN} départements`, "deps", prixNormal) + "</tbody>";
  $("t-note").textContent = enPromo() ? "Tarifs normaux barrés : ils reviennent le 11 janvier 2027. Les départements ne sont pas en promo." : "";
}

/* ---------- le calendrier ---------- */
const libelle = v => new Date(v + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
function calendrier() {
  const [y, m] = mois.split("-").map(Number), nbj = new Date(y, m, 0).getDate(), decal = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  let h = "<i></i>".repeat(decal);
  for (let d = 1; d <= nbj; d++) { const v = `${mois}-${String(d).padStart(2, "0")}`; h += `<button type="button" data-j="${v}" ${v < MIN || v > MAX ? "disabled" : ""} aria-pressed="${v === C.date}" aria-label="${libelle(v)}">${d}</button>`; }
  $("cal").innerHTML = `<div class="cal-tete"><button type="button" data-m="-1" aria-label="Mois précédent" ${mois <= MIN.slice(0, 7) ? "disabled" : ""}></button><b>${new Date(y, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</b><button type="button" data-m="1" aria-label="Mois suivant" ${mois >= MAX.slice(0, 7) ? "disabled" : ""}></button></div>
  <div class="cal-jours" aria-hidden="true">${["lu", "ma", "me", "je", "ve", "sa", "di"].map(j => `<span>${j}</span>`).join("")}</div><div class="cal-grille" role="group" aria-label="Date de départ">${h}</div>`;
  $("cal-choix").textContent = libelle(C.date); $("date").value = C.date;
}
$("cal").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.m) { const [y, m] = mois.split("-").map(Number), d = new Date(y, m - 1 + +b.dataset.m, 1); mois = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; calendrier(); $("cal").querySelector(`[data-m="${b.dataset.m}"]:not(:disabled)`)?.focus(); }
  if (b.dataset.j) { C.date = b.dataset.j; $("date-e").textContent = ""; calendrier(); calcul(); $("cal").querySelector('[aria-pressed="true"]')?.focus(); }
});

/* ---------- le ticket ---------- */
function calcul() {
  $("c-deps").hidden = C.zone !== "deps";
  document.querySelectorAll("[name=vol]").forEach(i => i.checked = +i.value === C.nb);
  const D = lireDeps(C.deps).bons, n = C.nb > 0 ? C.nb : 0, p = prixLead(C.zone, n, C.type), pn = prixNormal(C.zone, n, C.type);
  $("deps-n").textContent = C.zone !== "deps" || !C.deps.trim() ? "" : D.length >= DEPS_MIN ? `${D.length} départements.` : `${D.length} sur ${DEPS_MIN}. Encore ${DEPS_MIN - D.length}.`;
  $("recap").innerHTML = [["Lead", TYPES[C.type]], ["Zone", C.zone === "deps" ? (D.length ? D.join(", ") : "À préciser") : ZONES[C.zone]], ["Volume", n + " leads" + (C.rythme === "hebdo" ? " par semaine" : "")], ["Départ", jour(C.date)], ["Prix du lead", euro(p) + (pn > p ? ` <s>${euro(pn)}</s>` : "")]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
  compteur($("total"), p * n); compteur($("barre-total"), p * n);
  $("eco").textContent = pn > p && n ? `Promo 2027 : ${euro((pn - p) * n)} de moins` : "";
  $("barre-d").textContent = `${n} leads ${TYPES[C.type]}, ${euro(p)} le lead`;
  for (const b of [$("go"), $("barre-go")]) { b.textContent = envoi ? "Un instant" : etape === 1 ? "Continuer" : "Commander"; b.disabled = envoi; }
  $("note").textContent = C.rythme === "hebdo" ? "Vous réglez la première semaine. Les suivantes se recommandent en un clic depuis votre espace." : "";
  garde.ecrire("ml-panier", JSON.stringify(C));
}
$("f").addEventListener("input", e => {
  const t = e.target;
  if (t.name === "type") { C.type = t.value; tarifs(); } else if (t.name === "zone") C.zone = t.value; else if (t.name === "vol") { C.nb = +t.value; $("nb").value = C.nb; $("nb-e").textContent = ""; }
  else if (t.name === "rythme") C.rythme = t.value; else if (t.id === "nb") C.nb = Math.floor(+t.value) || 0; else if (t.id === "deps") C.deps = t.value;
  const e2 = $((t.id || "") + "-e"); if (e2) e2.textContent = ""; $("f-e").textContent = ""; calcul();
});
function va(n) { etape = n; $("e1").hidden = n !== 1; $("e2").hidden = n !== 2; calcul(); $("f").scrollIntoView(); if (n === 2) $("t2").focus({ preventScroll: true }); }
$("arr").onclick = () => va(1);

/* ---------- les coordonnées et l'envoi ---------- */
const moi = session.compte; for (const k of ["entreprise", "siret", "prenom", "nom", "tel", "email"]) if (moi[k]) $(k).value = moi[k];
$("f").onsubmit = async e => {
  e.preventDefault(); if (envoi) return;
  const f = [], faux = (i, t) => { $(i + "-e").textContent = insec(t); f.push(i); };
  if (C.zone === "deps") { const d = lireDeps(C.deps); if (d.faux.length) faux("deps", `Département non reconnu : ${d.faux.join(", ")}.`); else if (d.bons.length < DEPS_MIN) faux("deps", `Il faut ${DEPS_MIN} départements au minimum. Vous en avez ${d.bons.length}.`); }
  if (!(C.nb >= 5 && C.nb <= 2000)) faux("nb", "Entre 5 et 2 000 leads."); if (!(C.date >= MIN && C.date <= MAX)) faux("date", "Au plus tôt le " + jour(MIN) + ".");
  if (f.length) { if (etape === 2) va(1); ($(f[0]).type === "hidden" ? $("cal") : $(f[0])).scrollIntoView({ block: "center" }); return; }
  if (etape === 1) return va(2);
  const v = i => $(i).value.trim(), connecte = !!session.cle;
  if (!v("entreprise")) faux("entreprise", "Indiquez votre entreprise."); if (!/^\d{14}$/.test(v("siret").replace(/\s/g, ""))) faux("siret", "Le SIRET a 14 chiffres.");
  if (!v("prenom")) faux("prenom", "Indiquez votre prénom."); if (!v("nom")) faux("nom", "Indiquez votre nom."); if (!telOk(v("tel"))) faux("tel", "Entrez un numéro français à 10 chiffres."); if (!mailOk(v("email"))) faux("email", "Vérifiez votre e-mail.");
  if (!connecte && $("mdp").value.length < 8) faux("mdp", "8 caractères au moins.");
  if (!$("ok").checked) faux("ok", "Acceptez les conditions pour commander.");
  if (f.length) return $(f[0]).focus();
  envoi = true; calcul();
  const net = t => t.replace(/["\\<>]/g, " ").trim(), qui = { email: v("email").toLowerCase(), prenom: net(v("prenom")), nom: net(v("nom")), entreprise: net(v("entreprise")), tel: telOk(v("tel")) };
  try {
    let k = session.cle;
    if (!k) { // première commande : le compte se crée au même moment
      const p = await empreinte(qui.email, $("mdp").value);
      try { k = (await serveur("compte", { ...qui, p })).k; }
      catch (x) { if (x.code !== "existe") throw x; try { k = (await serveur("connexion", { email: qui.email, p })).k; } catch { throw Object.assign(Error("Un compte existe déjà avec cet e-mail."), { connexion: 1 }); } }
    }
    session.ouvrir(k, { ...qui, siret: v("siret").replace(/\s/g, "") });
    const r = await serveur("commander", { ...C, deps: C.zone === "deps" ? lireDeps(C.deps).bons.join(", ") : "", k, ...qui, siret: v("siret").replace(/\s/g, ""), precision: net(v("precision")), site: $("site").value, source: new URLSearchParams(location.search).get("source") || "" });
    garde.ecrire("ml-derniere", r.numero); location.href = R + "espace/";
  } catch (x) {
    $("f-e").innerHTML = esc(x.message) + (x.connexion ? ' <a href="' + R + 'espace/?retour=commander" style="color:inherit">Connectez-vous</a> : votre commande est gardée.' : ""); info(x.message);
    envoi = false; calcul();
  }
};
tarifs(); calendrier(); calcul();
}
