"use strict";
/* Page « Votre commande » : lead, zone, volume, départ, puis coordonnées et code de confirmation. */
{
const VOLS = [5, 10, 20, 50, 100, 200, 300];
const plus = n => { const d = new Date(jourParis() + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const MIN = plus(2), MAX = plus(120);
const C = { type: "carre", zone: "france", deps: "", nb: 20, rythme: "unique", quand: "vite", date: MIN };
try { const s = JSON.parse(garde.lire("ml-panier") || "{}"); for (const k in C) if (typeof s[k] === typeof C[k]) C[k] = s[k]; } catch {}
if (!TARIF[C.zone]) C.zone = "france"; if (!TYPES[C.type]) C.type = "carre"; if (C.rythme !== "hebdo") C.rythme = "unique";
if (C.quand !== "date" || !(C.date >= MIN && C.date <= MAX)) { C.quand = "vite"; C.date = MIN; }
const voulu = new URLSearchParams(location.search).get("lead"); if (TYPES[voulu]) C.type = voulu;
let etape = 1, envoi = false, mois = C.date.slice(0, 7);

/* ---------- les choix ---------- */
const radio = (nom, val) => `<input type="radio" name="${nom}" value="${val}" ${C[nom] === val ? "checked" : ""}>`;
const coche = L => `<ul class="coche">${L.map(t => `<li>${t}</li>`).join("")}</ul>`;
const segm = (nom, val, t) => `<label class="segm">${radio(nom, val)}<span>${t}</span></label>`;
$("types").innerHTML =
  `<label class="plan-o">${radio("type", "carre")}<b>Lead CARRÉ</b><small>Qualifié et exclusif</small><span class="inclus">5 critères :</span>${coche(["Propriétaire", "Maison individuelle", "Chauffage au gaz ou au fioul", "Projet de pompe à chaleur", "Code postal dans votre zone"])}</label>` +
  `<label class="plan-o">${radio("type", "ultra")}<b>Lead ULTRA</b><small>Vous savez à qui vous parlez avant d'appeler</small><span class="inclus">Tout le lead CARRÉ, plus :</span>${coche(["Nombre de personnes dans le foyer", "Tranche de revenus du foyer"])}<span class="sup">${ULTRA} € de plus par lead</span></label>`;
const SOUS = { france: "H1, H2 et H3", h1h2: "Sans la zone H3", h1: "La zone H1 seule", h2: "La zone H2 seule", deps: `${DEPS_MIN} départements au minimum` };
$("zones").innerHTML = `<div class="zr-t" aria-hidden="true"><span></span><span>le lead</span><span>dès ${VOLUME} leads</span></div>` +
  Object.keys(ZONES).map(k => `<label class="zr">${radio("zone", k)}<span class="zn"><b>${ZONES[k]}</b><small>${SOUS[k]}</small></span><span class="zp" data-zp="${k},1" aria-hidden="true"></span><span class="zp" data-zp="${k},${VOLUME}" aria-hidden="true"></span></label>`).join("");
$("vols").innerHTML = VOLS.map(n => `<label class="opt"><input type="radio" name="vol" value="${n}"><b>${n}</b><small>leads</small></label>`).join("") +
  `<label class="opt autre"><span class="vh">Un autre nombre de leads</span><input id="nb" type="number" inputmode="numeric" min="5" max="2000" step="1" placeholder="Autre"></label>`;
$("rythmes").innerHTML = segm("rythme", "unique", "En une fois") + segm("rythme", "hebdo", "Chaque semaine <small>client fidèle</small>");
$("quand").innerHTML = segm("quand", "vite", "Dès que possible") + segm("quand", "date", "Choisir une date");
$("deps").value = C.deps;
/* Les prix dans la liste des zones : le tarif normal barré, le prix du moment à côté. */
function grille() {
  document.querySelectorAll("[data-zp]").forEach(e => { const [z, n] = e.dataset.zp.split(","), p = prixLead(z, +n, C.type), pn = prixNormal(z, +n, C.type); e.innerHTML = (pn > p ? `<s>${euro(pn)}</s> ` : "") + `<b>${euro(p)}</b>`; });
  document.querySelectorAll("[name=zone]").forEach(i => i.setAttribute("aria-label", `${ZONES[i.value]}, ${SOUS[i.value]} : ${euro(prixLead(i.value, 1, C.type))} le lead, ${euro(prixLead(i.value, VOLUME, C.type))} dès ${VOLUME} leads`));
}

/* ---------- le calendrier, seulement si on choisit une date ---------- */
const libelle = v => new Date(v + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
function calendrier() {
  const [y, m] = mois.split("-").map(Number), nbj = new Date(y, m, 0).getDate(), decal = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  let h = "<i></i>".repeat(decal);
  for (let d = 1; d <= nbj; d++) { const v = `${mois}-${String(d).padStart(2, "0")}`; h += `<button type="button" data-j="${v}" ${v < MIN || v > MAX ? "disabled" : ""} aria-pressed="${v === C.date}" aria-label="${libelle(v)}">${d}</button>`; }
  $("cal").innerHTML = `<div class="cal-tete"><button type="button" data-m="-1" aria-label="Mois précédent" ${mois <= MIN.slice(0, 7) ? "disabled" : ""}></button><b>${new Date(y, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</b><button type="button" data-m="1" aria-label="Mois suivant" ${mois >= MAX.slice(0, 7) ? "disabled" : ""}></button></div>
  <div class="cal-jours" aria-hidden="true">${["lu", "ma", "me", "je", "ve", "sa", "di"].map(j => `<span>${j}</span>`).join("")}</div><div class="cal-grille" role="group" aria-label="Date de départ">${h}</div>`;
}
$("cal").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.m) { const [y, m] = mois.split("-").map(Number), d = new Date(y, m - 1 + +b.dataset.m, 1); mois = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; calendrier(); $("cal").querySelector(`[data-m="${b.dataset.m}"]:not(:disabled)`)?.focus(); }
  if (b.dataset.j) { C.date = b.dataset.j; $("date-e").textContent = ""; calendrier(); calcul(); $("cal").querySelector('[aria-pressed="true"]')?.focus(); }
});

/* ---------- le ticket ---------- */
const total = () => prixLead(C.zone, C.nb, C.type) * (C.nb > 0 ? C.nb : 0);
const zoneDite = () => { const D = lireDeps(C.deps).bons; return C.zone === "deps" ? (D.length ? D.join(", ") : "À préciser") : ZONES[C.zone]; };
function calcul() {
  $("c-deps").hidden = C.zone !== "deps"; $("cal").hidden = C.quand !== "date"; $("date").value = C.date;
  document.querySelectorAll("[name=vol]").forEach(i => i.checked = +i.value === C.nb);
  if (document.activeElement !== $("nb")) $("nb").value = VOLS.includes(C.nb) || !C.nb ? "" : C.nb;
  const D = lireDeps(C.deps).bons, n = C.nb > 0 ? C.nb : 0, p = prixLead(C.zone, n, C.type), pn = prixNormal(C.zone, n, C.type);
  document.querySelectorAll("[data-zp]").forEach(e => e.classList.toggle("non", (+e.dataset.zp.split(",")[1] >= VOLUME) !== (n >= VOLUME))); // le prix qui s'applique à ce volume reste net
  $("deps-n").textContent = C.zone !== "deps" || !C.deps.trim() ? "" : D.length >= DEPS_MIN ? `${D.length} départements.` : `${D.length} sur ${DEPS_MIN}. Encore ${DEPS_MIN - D.length}.`;
  $("quand-n").textContent = insec(C.quand === "vite" ? `Au plus tôt 48 h après votre paiement.` : libelle(C.date).replace(/^./, c => c.toUpperCase()) + ".");
  $("recap").innerHTML = [["Lead", TYPES[C.type]], ["Zone", zoneDite()], ["Volume", n + " leads" + (C.rythme === "hebdo" ? " par semaine" : "")], ["Départ", C.quand === "vite" ? "Dès que possible" : jour(C.date)], ["Prix du lead", euro(p) + (pn > p ? ` <s>${euro(pn)}</s>` : "")]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
  compteur($("total"), p * n); compteur($("barre-total"), p * n);
  $("eco").textContent = pn > p && n ? `Promo 2027 : ${euro((pn - p) * n)} de moins` : "";
  $("barre-d").textContent = `${n} leads ${TYPES[C.type]}, ${euro(p)} le lead`;
  for (const b of [$("go"), $("barre-go")]) { b.textContent = envoi ? "Un instant" : etape === 1 ? "Continuer" : "Commander"; b.disabled = envoi; }
  $("note").textContent = C.rythme === "hebdo" ? "Vous réglez la première semaine. Les suivantes se recommandent en un clic depuis votre espace." : "";
  garde.ecrire("ml-panier", JSON.stringify(C));
}
$("f").addEventListener("input", e => {
  const t = e.target; if (t.closest(".code")) return;
  if (t.name === "type") { C.type = t.value; grille(); } else if (t.name === "zone") C.zone = t.value; else if (t.name === "vol") { C.nb = +t.value; $("nb-e").textContent = ""; }
  else if (t.name === "rythme") C.rythme = t.value; else if (t.name === "quand") { C.quand = t.value; if (C.quand === "vite") C.date = MIN; else { mois = C.date.slice(0, 7); calendrier(); } $("date-e").textContent = ""; }
  else if (t.id === "nb") { C.nb = Math.floor(+t.value) || 0; $("nb-e").textContent = ""; } else if (t.id === "deps") C.deps = t.value;
  const e2 = $((t.id || "") + "-e"); if (e2) e2.textContent = ""; $("f-e").textContent = ""; calcul();
});
$("nb").addEventListener("blur", () => { if (!$("nb").value && !VOLS.includes(C.nb)) { C.nb = 20; } calcul(); });
function va(n) { etape = n; $("f").dataset.etape = n; $("e1").hidden = n !== 1; $("e2").hidden = n !== 2; $("e3").hidden = n !== 3; calcul(); $("f").scrollIntoView(); if (n === 2) $("t2").focus({ preventScroll: true }); }
$("arr").onclick = () => va(1);

/* ---------- les coordonnées, le compte et l'envoi ---------- */
const moi = session.compte; for (const k of ["entreprise", "siret", "prenom", "nom", "tel", "email"]) if (moi[k]) $(k).value = moi[k];
if (moi.civ === "Mme") document.querySelector('[name=civ][value="Mme"]').checked = true;
$("f").onsubmit = async e => {
  e.preventDefault(); if (envoi || etape === 3) return;
  const f = [], faux = (i, t) => { $(i + "-e").textContent = insec(t); f.push(i); };
  if (C.zone === "deps") { const d = lireDeps(C.deps); if (d.faux.length) faux("deps", `Département non reconnu : ${d.faux.join(", ")}.`); else if (d.bons.length < DEPS_MIN) faux("deps", `Il faut ${DEPS_MIN} départements au minimum. Vous en avez ${d.bons.length}.`); }
  if (!(C.nb >= 5 && C.nb <= 2000)) faux("nb", "Entre 5 et 2 000 leads."); if (!(C.date >= MIN && C.date <= MAX)) faux("date", "Au plus tôt le " + jour(MIN) + ".");
  if (f.length) { if (etape === 2) va(1); ($(f[0]).type === "hidden" ? $("quand") : $(f[0])).scrollIntoView({ block: "center" }); return; }
  if (etape === 1) return va(2);
  const v = i => $(i).value.trim(), siret = v("siret").replace(/\s/g, "");
  if (!v("prenom")) faux("prenom", "Indiquez votre prénom."); if (!v("nom")) faux("nom", "Indiquez votre nom."); if (!v("entreprise")) faux("entreprise", "Indiquez votre entreprise.");
  if (!telOk(v("tel"))) faux("tel", "Entrez un numéro français à 10 chiffres."); if (!mailOk(v("email"))) faux("email", "Vérifiez votre e-mail.");
  if (!session.cle && $("mdp").value.length < 8) faux("mdp", "8 caractères au moins.");
  if (siret && !/^\d{14}$/.test(siret)) faux("siret", "Le SIRET a 14 chiffres. Vous pouvez aussi le laisser vide.");
  if (!$("ok").checked) faux("ok", "Acceptez les conditions pour commander.");
  if (f.length) return $(f[0]).focus();
  envoi = true; calcul();
  const net = t => t.replace(/["\\<>]/g, " ").trim(), civ = document.querySelector("[name=civ]:checked")?.value === "Mme" ? "Mme" : "M.";
  const qui = { civ, email: v("email").toLowerCase(), prenom: net(v("prenom")), nom: net(v("nom")), entreprise: net(v("entreprise")), tel: telOk(v("tel")) };
  try {
    // première commande : le compte se crée au même moment, puis l'e-mail se confirme par un code
    if (!session.cle) await inscrire($("e3"), qui, $("mdp").value, { panier: `${C.nb} leads ${TYPES[C.type]}, ${zoneDite()}, ${euro(total())}`.replace(/\u00a0/g, " "), avant: () => va(3) });
    session.ouvrir(session.cle, { ...qui, siret });
    if (etape === 3) $("e3").innerHTML = '<p class="charge">E-mail confirmé. Enregistrement de votre commande</p>';
    const r = await serveur("commander", { ...C, deps: C.zone === "deps" ? lireDeps(C.deps).bons.join(", ") : "", k: session.cle, ...qui, siret, precision: net(v("precision")), site: $("site").value, source: new URLSearchParams(location.search).get("source") || "" });
    garde.ecrire("ml-derniere", r.numero); location.href = R + "espace/";
  } catch (x) {
    envoi = false; if (etape === 3) va(2); else calcul();
    if (x.retour) return $("email").focus();
    $("f-e").innerHTML = esc(x.message) + (x.connexion ? ' <a href="' + R + 'espace/?retour=commander" style="color:inherit">Connectez-vous</a> : votre commande est gardée.' : ""); info(x.message);
  }
};
grille(); calendrier(); calcul();
}
