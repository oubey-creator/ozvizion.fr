"use strict";
{
const V = [5, 10, 20, 50, 100, 200], RYTHMES = [["Une fois", "Une seule commande"], ["Chaque semaine", "Vous réglez la première"]];
const plus2 = () => { const d = new Date(Date.now() + 2 * 864e5); return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(d); };
const C = { zone: "h1h2", deps: "", nb: 20, rythme: "Une fois", date: plus2() };
try { const s = JSON.parse(garde.lire("ml-commande") || "{}"); for (const k in C) if (typeof s[k] === typeof C[k]) C[k] = s[k]; if (!ZONES[C.zone]) C.zone = "h1h2"; if (C.date < plus2()) C.date = plus2(); } catch {}
let etape = 1, envoi = false, cle = garde.lire("ml-cle") || "", vue = null, choisie = "", motifs = "", minuteur = 0;

/* ---------- commander ---------- */
const nbDeps = () => Math.max(1, lireDeps(C.deps).bons.length);
const prix = () => prixLead(C.zone, C.nb || 5, nbDeps());
const mini = z => z === "deps" ? `${GRILLE.deps(1)} € le lead, ${GRILLE.deps(6)} € dès 6 départements` : `${prixLead(z, 5)} € le lead, ${prixLead(z, 100)} € dès 100`;
$("zones").innerHTML = Object.keys(ZONES).map(k => `<label class="opt"><input type="radio" name="zone" value="${k}" ${C.zone === k ? "checked" : ""}><b>${ZONES[k]}</b><small>${nb(mini(k))}</small></label>`).join("");
$("vols").innerHTML = V.map(n => `<label class="opt"><input type="radio" name="vol" value="${n}"><b>${n}</b><small>${n === 5 ? "test" : "leads"}</small></label>`).join("");
$("rythmes").innerHTML = RYTHMES.map(([t, s]) => `<label class="opt"><input type="radio" name="rythme" value="${t}" ${C.rythme === t ? "checked" : ""}><b>${t}</b><small>${s}</small></label>`).join("");
$("nb").value = C.nb; $("deps").value = C.deps; $("date").value = C.date; $("date").min = plus2();
function calcul() {
  $("c-deps").hidden = C.zone !== "deps";
  document.querySelectorAll("[name=vol]").forEach(i => i.checked = +i.value === C.nb);
  const D = lireDeps(C.deps).bons, p = prix(), n = C.nb > 0 ? C.nb : 0;
  $("recap").innerHTML = [["Zone", C.zone === "deps" ? (D.length ? D.join(", ") : "À préciser") : ZONES[C.zone]], ["Volume", n + " leads" + (C.rythme === "Chaque semaine" ? " par semaine" : "")], ["Départ", jour(C.date)], ["Prix du lead", euro(p)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("");
  $("total").textContent = euro(p * n);
  $("go").textContent = envoi ? "Un instant" : etape === 1 ? "Continuer" : "Commander"; $("go").disabled = envoi;
  $("note").textContent = C.rythme === "Chaque semaine" ? "Vous réglez la première semaine. Les suivantes se recommandent en un clic depuis votre espace." : C.zone !== "deps" && enPromo() ? "Prix valable jusqu'au 10 janvier." : "";
  garde.ecrire("ml-commande", JSON.stringify(C));
}
$("f").addEventListener("input", e => {
  const t = e.target;
  if (t.name === "zone") C.zone = t.value; else if (t.name === "vol") { C.nb = +t.value; $("nb").value = C.nb; $("nb-e").textContent = ""; }
  else if (t.name === "rythme") C.rythme = t.value; else if (t.id === "nb") C.nb = Math.floor(+t.value) || 0; else if (t.id === "deps") C.deps = t.value; else if (t.id === "date") C.date = t.value;
  const e2 = $((t.id || "") + "-e"); if (e2) e2.textContent = ""; $("f-e").textContent = ""; calcul();
});
function va(n) { etape = n; $("e1").hidden = n !== 1; $("e2").hidden = n !== 2; calcul(); $("commander").scrollIntoView(); if (n === 2) $("t2").focus({ preventScroll: true }); }
$("arr").onclick = () => va(1);
const telOk = v => { const d = String(v).replace(/[^\d+]/g, "").replace(/^(\+33|0033)0?/, "0"); return /^0[1-9]\d{8}$/.test(d) ? d : ""; };
$("f").onsubmit = async e => {
  e.preventDefault(); if (envoi) return;
  const f = [], faux = (i, t) => { $(i + "-e").textContent = nb(t); f.push(i); };
  if (C.zone === "deps") { const d = lireDeps(C.deps); if (d.h3.length) faux("deps", `Zone H3, non couverte : ${d.h3.join(", ")}.`); else if (d.faux.length) faux("deps", `Département non reconnu : ${d.faux.join(", ")}.`); else if (!d.bons.length) faux("deps", "Indiquez au moins un département."); }
  if (!(C.nb >= 5 && C.nb <= 2000)) faux("nb", "Entre 5 et 2 000 leads."); if (!C.date || C.date < plus2()) faux("date", "Au plus tôt le " + jour(plus2()) + ".");
  if (f.length) { if (etape === 2) va(1); $(f[0]).focus(); return; }
  if (etape === 1) return va(2);
  const v = i => $(i).value.trim();
  if (!v("entreprise")) faux("entreprise", "Indiquez votre entreprise."); if (v("siret").replace(/\s/g, "").length !== 14 || /\D/.test(v("siret").replace(/\s/g, ""))) faux("siret", "Le SIRET a 14 chiffres.");
  if (!v("prenom")) faux("prenom", "Indiquez votre prénom."); if (!v("nom")) faux("nom", "Indiquez votre nom."); if (!telOk(v("tel"))) faux("tel", "Entrez un numéro français à 10 chiffres."); if (!/^\S+@\S+\.\S{2,}$/.test(v("email"))) faux("email", "Vérifiez votre e-mail.");
  if (!$("ok").checked) faux("ok", "Acceptez les conditions pour commander.");
  if (f.length) return $(f[0]).focus();
  envoi = true; calcul();
  try {
    const r = await serveur("commander", { ...C, deps: C.zone === "deps" ? lireDeps(C.deps).bons.join(", ") : "", k: /^[a-f0-9]{32}$/.test(cle) ? cle : "", entreprise: v("entreprise"), siret: v("siret").replace(/\s/g, ""), prenom: v("prenom"), nom: v("nom"), tel: telOk(v("tel")), email: v("email"), precision: v("precision"), site: $("site").value, total: prix() * C.nb, source: new URLSearchParams(location.search).get("source") || "" });
    cle = r.k; garde.ecrire("ml-cle", cle); choisie = r.numero; etape = 1; $("e1").hidden = false; $("e2").hidden = true; location.hash = "espace-" + cle;
    if (r.payer) location.href = r.payer;
  } catch (x) { $("f-e").textContent = x.message; }
  envoi = false; calcul();
};
calcul();

/* ---------- espace client ---------- */
const E = $("espace"), ETATS = ["À payer", "Payée", "Lancée", "Terminée"], ST = ["", "Pas de réponse", "Rendez-vous fixé", "Devis envoyé", "Signé", "Pas intéressé"], MOTIFS = ["Faux numéro", "Doublon", "Hors zone", "Hors critères"];
const depuis = s => { const m = (Date.now() - new Date(s)) / 6e4; return m < 2 ? "à l'instant" : m < 60 ? `il y a ${Math.floor(m)} min` : m < 1440 ? `il y a ${Math.floor(m / 60)} h` : `il y a ${Math.floor(m / 1440)} j`; };
const route = c => { const i = ETATS.indexOf(c.etat); return `<ol class="route">${["Commande", "Paiement", "Campagne", "Leads"].map((t, k) => `<li class="${i === 3 || k <= i - (i === 2 ? 0 : 1) + (i === 1 ? 1 : 0) || k === 0 && i >= 0 ? "fait" : k === i + 1 ? "ici" : ""}">${t}</li>`).join("")}</ol>`; };
const bons = c => c.leads.filter(l => l.remplacement !== "Remplacé").length;
const ligne = l => `<div class="lead ${!l.statut && !l.motif && Date.now() - new Date(l.recu) < 36e5 ? "neuf" : ""}"><div><b>${esc(l.nom)}</b><small>${esc([l.cp, l.chauffage && "chauffage " + l.chauffage.toLowerCase(), nb(depuis(l.recu))].filter(Boolean).join(", "))}</small></div>
  <div class="sel">${l.motif ? "" : `<select data-st="${esc(l.id)}" aria-label="Où en est ${esc(l.nom)}">${ST.map(s => `<option value="${s}" ${s === l.statut ? "selected" : ""}>${s || "À appeler"}</option>`).join("")}</select>`}</div>
  <div class="a"><a class="btn s" href="tel:${esc(l.tel.replace(/\s/g, ""))}">Appeler</a>${l.motif ? "" : `<button type="button" class="btn l s" data-sig="${esc(l.id)}" aria-expanded="${motifs === l.id}">Signaler</button>`}</div>
  ${l.motif ? `<p class="sig">${nb(`${esc(l.motif)} : ${l.remplacement === "Remplacé" ? "remplacé, il ne compte pas dans votre commande." : l.remplacement === "Refusé" ? "après vérification, ce lead est conforme." : "signalement reçu, je vérifie."}`)}</p>` : motifs === l.id ? `<div class="motifs">${nb("Quel est le problème ?")} ${MOTIFS.map(m => `<button type="button" data-motif="${m}" data-l="${esc(l.id)}">${m}</button>`).join("")}</div>` : ""}</div>`;
function entree(msg = "") {
  E.innerHTML = `<div class="w"><div class="entree"><h1>Mon espace</h1><p>Votre lien personnel est dans l'e-mail de confirmation de votre commande. Vous ne le trouvez plus ? Recevez-le ici.</p>
  <form class="bloc" id="f-lien"><label class="ch" style="margin:0">Votre e-mail<input id="l-mail" type="email" autocomplete="email" required></label><small class="err" role="alert" id="l-e">${esc(msg)}</small><button class="btn" style="width:100%;margin-top:16px">Recevoir mon lien</button></form>
  <p>Pas encore client ? <a href="#espace-exemple">Voir un exemple</a> ou <a href="#commander">commander</a>.</p></div></div>`;
  $("f-lien").onsubmit = async e => { e.preventDefault(); const m = $("l-mail").value.trim(); if (!/^\S+@\S+\.\S{2,}$/.test(m)) return $("l-e").textContent = "Vérifiez votre e-mail."; try { await serveur("lien", { email: m }); e.target.innerHTML = "<b>Si une commande existe avec cette adresse, votre lien vient de partir.</b>"; } catch (x) { $("l-e").textContent = x.message; } };
}
function dessine() {
  const c = vue.commandes.find(x => x.numero === choisie) || vue.commandes[0]; choisie = c.numero; const n = bons(c), ex = cleVue === "exemple";
  const phrase = { "À payer": "Votre commande est enregistrée. La campagne part dès le paiement.", "Payée": `Paiement reçu. Je prépare votre campagne${c.depart ? ", départ le " + jour(c.depart) : ""}.`, "Lancée": "Votre campagne tourne. Vos leads s'affichent ici dès leur arrivée.", "Terminée": "Votre commande est complète.", "Annulée": "Cette commande est annulée." }[c.etat] || "";
  E.innerHTML = `<div class="w">${ex || DEMO ? `<div class="exemple"><span>${ex ? "Exemple avec des personnes inventées." : "Aperçu : aucun vrai paiement, les personnes sont inventées."}</span><a href="#commander">Commander mes leads</a></div>` : ""}
  <div class="tete"><div><h1>${vue.prenom ? "Bonjour " + esc(vue.prenom) : "Votre espace"}</h1><p>Commande ${esc(c.numero)}, ${esc(c.entreprise)}</p></div><button type="button" class="btn l" data-encore>Commander à nouveau</button></div>
  ${vue.commandes.length > 1 ? `<div class="onglets">${vue.commandes.map(x => `<button type="button" data-cmd="${esc(x.numero)}" aria-pressed="${x === c}">${esc(x.numero)}, ${x.nb} leads</button>`).join("")}</div>` : ""}
  ${c.etat === "À payer" ? `<div class="bloc payer"><div><h2>${euro(c.total)} à régler</h2><p>${c.enligne || c.lien ? "Paiement par carte sur la page sécurisée de SumUp." : "Je prépare votre lien de paiement par carte. Vous le recevez par e-mail, et il s'affichera ici."}</p></div>${c.enligne || c.lien ? `<button type="button" class="btn j" data-payer>Payer par carte</button>` : ""}</div>` : ""}
  <div class="bloc">${route(c)}<div class="compte"><div class="n">${n}<small> sur ${c.nb} leads</small></div><p>${nb(phrase)}</p></div><div class="jauge" role="img" aria-label="${n} leads reçus sur ${c.nb}"><i style="width:${Math.min(100, n / c.nb * 100)}%"></i></div></div>
  <div class="bloc"><div class="tl"><h2>Vos leads</h2>${c.etat === "Lancée" ? '<span class="vif">En direct</span>' : ""}${ex || DEMO ? "" : '<button type="button" class="btn l s" data-frais>Actualiser</button>'}</div>${c.leads.length ? c.leads.map(ligne).join("") : `<p class="vide">Vos leads s'afficheront ici dès qu'ils arrivent. Vous recevrez aussi un e-mail.</p>`}</div>
  <div class="bloc"><dl class="det">${[["Zone", [c.zone, c.deps].filter(Boolean).join(" : ")], ["Volume", c.nb + " leads"], ["Prix du lead", euro(c.prix)], ["Total", euro(c.total)], ["Rythme", c.rythme], ["Départ", jour(c.depart) || "Lancé"]].map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl></div></div>`;
}
let cleVue = "", lecture = 0, lueA = 0;
const exemple = () => DEMO || cleVue === "exemple";
async function lire(premier) {
  const k = cleVue, no = ++lecture; lueA = Date.now();
  try { const v = await serveur("espace", { k }); if (k !== cleVue || no !== lecture) return; if (premier || JSON.stringify(v) !== JSON.stringify(vue)) { const avant = vue?.commandes[0]?.leads.length || 0; vue = v; if (!E.contains(document.activeElement) || document.activeElement.tagName !== "SELECT") dessine(); if (!premier && v.commandes[0].leads.length > avant) info("Un nouveau lead vient d'arriver."); } }
  catch (x) { if (premier && k === cleVue) { if (k === garde.lire("ml-cle")) garde.ecrire("ml-cle", ""); entree(x.message); } }
}
E.addEventListener("click", async e => {
  const b = e.target.closest("button,a"); if (!b) return; const d = b.dataset;
  if (d.cmd) { choisie = d.cmd; dessine(); }
  if (d.sig) { motifs = motifs === d.sig ? "" : d.sig; dessine(); }
  if ("encore" in d) { const c = vue.commandes.find(x => x.numero === choisie); C.zone = Object.keys(ZONES).find(k => ZONES[k] === c.zone) || "h1h2"; C.deps = c.deps || ""; C.nb = c.nb; C.rythme = RYTHMES.some(r => r[0] === c.rythme) ? c.rythme : "Une fois"; C.date = plus2(); $("nb").value = C.nb; $("deps").value = C.deps; $("date").value = C.date; document.querySelectorAll("[name=zone]").forEach(i => i.checked = i.value === C.zone); document.querySelectorAll("[name=rythme]").forEach(i => i.checked = i.value === C.rythme); calcul(); location.hash = "commander"; }
  try {
    if ("frais" in d) { b.disabled = true; await lire(true); info("C'est à jour."); }
    if (d.motif) { const c = vue.commandes.find(x => x.numero === choisie), l = c.leads.find(x => x.id === d.l); await serveur("signaler", { k: cleVue, numero: choisie, lead: exemple() ? d.l : l.nom + ", " + l.tel, cp: l.cp, motif: d.motif }); if (!exemple()) suivi.noter(d.l, { motif: d.motif }); motifs = ""; info("Signalement envoyé."); await lire(true); }
    if ("payer" in d) { b.disabled = true; const c = vue.commandes.find(x => x.numero === choisie); if (c.lien) return location.href = c.lien; const r = await serveur("payer", { k: cleVue, numero: choisie }); if (r.url) location.href = r.url; else await lire(true); }
  } catch (x) { b.disabled = false; info(x.message); }
});
E.addEventListener("change", async e => { const l = e.target.dataset.st; if (!l) return; try { if (exemple()) await serveur("statut", { k: cleVue, lead: l, statut: e.target.value }); else suivi.noter(l, { statut: e.target.value }); info("Enregistré sur cet appareil."); await lire(true); } catch (x) { info(x.message); } });

/* ---------- vues ---------- */
function vueDe() {
  const h = location.hash.slice(1), esp = /^espace(-|$)/.test(h); $("accueil").hidden = esp; E.hidden = !esp; clearInterval(minuteur);
  if (!esp) { cleVue = ""; vue = null; const t = h && h !== "accueil" && document.getElementById(h); t ? t.scrollIntoView() : h === "accueil" && scrollTo(0, 0); return; }
  const k = h.slice(7) || cle; scrollTo(0, 0); if (!k) { cleVue = ""; return entree(); }
  if (k !== cleVue) { vue = null; if (k === "exemple") choisie = ""; } cleVue = k; if (k !== "exemple") { cle = k; garde.ecrire("ml-cle", k); }
  if (!vue) E.innerHTML = '<div class="w"><div class="tete"><h1>Ouverture de votre espace</h1></div></div>'; lire(true); if (DEMO) minuteur = setInterval(() => { if (!document.hidden) lire(false); }, 2000);
}
addEventListener("hashchange", vueDe); vueDe();
/* retour sur la page : on relit les leads, au plus une fois toutes les 3 minutes */
document.addEventListener("visibilitychange", () => { if (!document.hidden && cleVue && !exemple() && Date.now() - lueA > 18e4) lire(false); });
document.querySelectorAll("[data-cond]").forEach(b => b.onclick = () => $("cond").showModal()); $("cond").onclick = e => { if (e.target === $("cond")) $("cond").close(); };
/* sur téléphone, la bulle ne couvre jamais le total */
if (window.IntersectionObserver) new IntersectionObserver(e => $("aide-b").classList.toggle("loin", e[0].isIntersecting && innerWidth < 961)).observe(document.querySelector(".ticket"));
Demo.espace({ k: "exemple" }).then(v => { const c = v.commandes[0]; $("mini").innerHTML = route(c) + `<div class="jauge"><i style="width:35%"></i></div>` + c.leads.slice(0, 3).map(l => `<div class="lead"><div><b>${l.nom}</b><small>${l.cp}, chauffage ${l.chauffage.toLowerCase()}</small></div><span class="btn s">Appeler</span></div>`).join("") + `<small>Exemple avec des personnes inventées.</small>`; });
}
