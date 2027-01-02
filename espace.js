"use strict";
/* Page « Mon espace » : connexion, puis commandes et leads en direct. */
{
const E = $("espace");
const ETATS = ["À payer", "Payée", "Lancée", "Terminée"], ST = ["", "Pas de réponse", "Rendez-vous fixé", "Devis envoyé", "Signé", "Pas intéressé"], MOTIFS = ["Faux numéro", "Doublon", "Hors zone", "Hors critères"];
let cle = "", vue = null, choisie = garde.lire("ml-derniere") || "", motifs = "", minuteur = 0, lueA = 0, lecture = 0;
const exemple = () => cle === "exemple";
/* Ce que le client note sur un lead reste sur son appareil. */
const suivi = { lire() { try { return JSON.parse(garde.lire("ml-suivi") || "{}") || {}; } catch { return {}; } }, noter(id, v) { const s = this.lire(); s[id] = { ...s[id], ...v }; garde.ecrire("ml-suivi", JSON.stringify(s)); } };
function calque(v) {
  const S = suivi.lire();
  for (const c of v.commandes) {
    c.leads = c.leads.map(l => { const s = S[l.id] || {}, motif = s.motif || (l.remplace ? "Non conforme" : ""); return { ...l, statut: s.statut ?? l.statut0 ?? "", motif, remplacement: l.remplace ? "Remplacé" : motif ? "Signalé" : "" }; }).sort((a, b) => a.recu < b.recu ? 1 : -1);
    const n = c.leads.filter(l => l.remplacement !== "Remplacé").length; c.recus = n;
    if (n >= c.nb) c.etat = "Terminée"; else if (n && c.etat === "Payée") c.etat = "Lancée";
  }
  return v;
}
const depuis = s => { const m = (Date.now() - new Date(s)) / 6e4; return m < 2 ? "à l'instant" : m < 60 ? `il y a ${Math.floor(m)} min` : m < 1440 ? `il y a ${Math.floor(m / 60)} h` : `il y a ${Math.floor(m / 1440)} j`; };
const route = c => { const i = ETATS.indexOf(c.etat); return `<ol class="route">${["Commande", "Paiement", "Campagne", "Leads"].map((t, k) => `<li class="${i === 3 || k <= i - (i === 2 ? 0 : 1) + (i === 1 ? 1 : 0) || k === 0 && i >= 0 ? "fait" : k === i + 1 ? "ici" : ""}">${t}</li>`).join("")}</ol>`; };
const ligne = l => `<div class="lead ${!l.statut && !l.motif && Date.now() - new Date(l.recu) < 36e5 ? "neuf" : ""}"><div><b>${esc(l.nom)}</b><small>${esc([l.cp, l.chauffage && "chauffage " + l.chauffage.toLowerCase(), insec(depuis(l.recu))].filter(Boolean).join(", "))}</small>${l.foyer || l.revenus ? `<small>${esc([l.foyer && "Foyer : " + l.foyer, l.revenus && "Revenus : " + l.revenus].filter(Boolean).join(", "))}</small>` : ""}</div>
  <div class="sel">${l.motif ? "" : `<select data-st="${esc(l.id)}" aria-label="Où en est ${esc(l.nom)}">${ST.map(s => `<option value="${s}" ${s === l.statut ? "selected" : ""}>${s || "À appeler"}</option>`).join("")}</select>`}</div>
  <div class="a"><a class="btn s" href="tel:${esc(l.tel.replace(/\s/g, ""))}">Appeler</a>${l.motif ? "" : `<button type="button" class="btn l s" data-sig="${esc(l.id)}" aria-expanded="${motifs === l.id}">Signaler</button>`}</div>
  ${l.motif ? `<p class="sig">${insec(`${esc(l.motif)} : ${l.remplacement === "Remplacé" ? "remplacé, il ne compte pas dans votre commande." : "signalement envoyé, je vérifie."}`)}</p>` : motifs === l.id ? `<div class="motifs">${insec("Quel est le problème ?")} ${MOTIFS.map(m => `<button type="button" data-motif="${m}" data-l="${esc(l.id)}">${m}</button>`).join("")}</div>` : ""}</div>`;

/* ---------- connexion : un lien reçu par e-mail, ou un mot de passe si le client en a choisi un ---------- */
function entree(msg = "") {
  E.innerHTML = `<div class="w etroit2"><h1>Mon espace</h1><p class="chapo">Vos commandes et vos leads, en direct.</p>
  <form class="bloc" id="f-lien" novalidate><label class="ch" style="margin-top:0">Votre e-mail<input id="l-mail" type="email" autocomplete="email" value="${esc(session.compte.email || "")}"></label>
    <small class="err" role="alert" id="l-e">${esc(msg)}</small><button class="btn">Recevoir mon lien de connexion</button>
    <p class="aidec">${insec("L'e-mail de votre commande. Le lien ouvre votre espace, sans mot de passe.")}</p>
    <p class="mini-l"><button type="button" class="lien" id="avec-mdp">J'ai un mot de passe</button></p></form>
  <form class="bloc" id="f-co" hidden novalidate><label class="ch" style="margin-top:0">E-mail<input id="co-mail" type="email" autocomplete="username"></label>
    <label class="ch">Mot de passe<span class="mdp"><input id="co-mdp" type="password" autocomplete="current-password"><button type="button" data-voir aria-label="Afficher le mot de passe">Voir</button></span></label>
    <small class="err" role="alert" id="co-e"></small><button class="btn">Me connecter</button></form>
  <div class="bloc" id="co-code" hidden></div>
  <p class="autre">${insec("Pas encore client ?")} <a href="../#commande">Commander mes leads</a>. ${insec("Envie de voir ?")} <a href="#exemple">Ouvrir l'exemple</a>.</p></div>`;
  $("avec-mdp").onclick = () => { $("f-co").hidden = false; $("co-mail").value = $("l-mail").value; $("avec-mdp").hidden = true; ($("co-mail").value ? $("co-mdp") : $("co-mail")).focus(); };
  $("f-co").onsubmit = async e => {
    e.preventDefault(); const m = $("co-mail").value.trim().toLowerCase(), b = e.target.querySelector(".btn");
    if (!mailOk(m) || !$("co-mdp").value) return $("co-e").textContent = "Entrez votre e-mail et votre mot de passe.";
    b.disabled = true; b.textContent = "Un instant";
    try { await connecter($("co-code"), m, $("co-mdp").value, () => { $("f-co").hidden = true; $("f-lien").hidden = true; }); ouvre(); }
    catch (x) { $("f-co").hidden = false; $("f-lien").hidden = false; b.disabled = false; b.textContent = "Me connecter"; $("co-e").textContent = x.retour ? "" : x.message; }
  };
  $("f-lien").onsubmit = async e => {
    e.preventDefault(); const m = $("l-mail").value.trim().toLowerCase(), b = e.target.querySelector(".btn");
    if (!mailOk(m)) return $("l-e").textContent = "Vérifiez votre e-mail.";
    b.disabled = true; b.textContent = "Un instant";
    try { await serveur("lien", { email: m }); e.target.innerHTML = `<b>Si une commande existe avec cette adresse, votre lien vient de partir.</b><p class="aidec">Regardez aussi dans vos courriers indésirables.</p>`; }
    catch (x) { b.disabled = false; b.textContent = "Recevoir mon lien de connexion"; $("l-e").textContent = x.message; }
  };
}

/* ---------- l'espace ---------- */
function dessine() {
  const ex = exemple(), moi = session.compte, c = vue.commandes.find(x => x.numero === choisie) || vue.commandes[0];
  const bandeau = ex || DEMO ? `<div class="exemple"><span>${ex ? "Exemple avec des personnes inventées." : "Aperçu : aucun vrai paiement, les personnes sont inventées."}</span><a href="../#commande">Commander mes leads</a></div>` : "";
  const sortie = ex ? "" : '<button type="button" class="btn l" data-sortir>Me déconnecter</button>';
  if (!c) { E.innerHTML = `<div class="w">${bandeau}<div class="tete"><div><h1>Bonjour ${esc(moi.prenom || "")}</h1><p>Votre espace est prêt.</p></div><div class="a">${sortie}</div></div><div class="bloc payer"><div><h2>Aucune commande pour l'instant</h2><p>Choisissez votre lead, votre zone et votre volume. Vos leads s'afficheront ici.</p></div><a class="btn j" href="../#commande">Commander mes leads</a></div><div class="bloc">${reglages()}</div></div>`; return; }
  choisie = c.numero; const n = c.recus, prenom = c.prenom || moi.prenom;
  const phrase = { "À payer": "Votre commande est enregistrée. La campagne part dès le paiement.", "Payée": `Paiement reçu. Je prépare votre campagne${c.depart ? ", départ le " + jour(c.depart) : ""}. Vos premiers leads arrivent au plus tôt 48 h après le paiement.`, "Lancée": "Votre campagne tourne. Vos leads s'affichent ici dès leur arrivée.", "Terminée": "Votre commande est complète.", "Annulée": "Cette commande est annulée." }[c.etat] || "";
  E.innerHTML = `<div class="w">${bandeau}
  <div class="tete"><div><h1>${prenom ? "Bonjour " + esc(prenom) : "Votre espace"}</h1><p>Commande ${esc(c.numero)}, ${esc(c.entreprise)}</p></div><div class="a"><button type="button" class="btn" data-encore>Commander à nouveau</button>${sortie}</div></div>
  ${vue.commandes.length > 1 ? `<div class="onglets">${vue.commandes.map(x => `<button type="button" data-cmd="${esc(x.numero)}" aria-pressed="${x === c}">${esc(x.numero)}, ${x.nb} leads</button>`).join("")}</div>` : ""}
  ${c.etat === "À payer" ? `<div class="bloc payer"><div><h2>${euro(c.total)} à régler</h2><p>${c.lien ? "Paiement par carte, sur une page sécurisée." : "Votre lien de paiement par carte arrive par e-mail, et il s'affichera ici."}</p></div>${c.lien ? '<button type="button" class="btn j" data-payer>Payer par carte</button>' : ""}</div>` : ""}
  <div class="bloc">${route(c)}<div class="cpt"><div class="n">${n}<small> sur ${c.nb} leads</small></div><p>${insec(phrase)}</p></div><div class="jauge" role="img" aria-label="${n} leads reçus sur ${c.nb}"><i style="width:${Math.min(100, n / c.nb * 100)}%"></i></div></div>
  <div class="bloc"><div class="tl"><h2>Vos leads</h2>${c.etat === "Lancée" ? '<span class="vif">En direct</span>' : ""}${ex || DEMO ? "" : '<button type="button" class="btn l s" data-frais>Actualiser</button>'}</div>${c.leads.length ? c.leads.map(ligne).join("") : `<p class="vide">Vos leads s'afficheront ici dès qu'ils arrivent. Vous recevrez aussi un e-mail.</p>`}</div>
  <div class="bloc"><dl class="det">${[["Lead", c.type], ["Zone", [c.zone, c.deps].filter(Boolean).join(" : ")], ["Volume", c.nb + " leads"], ["Prix du lead", euro(c.prix)], ["Total", euro(c.total)], ...(c.depart ? [["Départ", jour(c.depart)]] : [])].map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl></div>${ex ? "" : `<div class="bloc">${reglages(c.email)}</div>`}</div>`;
}
const reglages = (mail = "") => { const m = session.compte, qui = [mlNom(m) && [m.civ === "Mme" ? "Mme" : "M.", m.prenom, mlNom(m).replace(/^\S+ /, "")].filter(Boolean).join(" "), m.entreprise].filter(Boolean).join(", ");
  return `<div class="compte" id="compte"><h2>Mon compte</h2>${qui ? `<p><b>${esc(qui)}</b></p>` : ""}<p>${esc(m.email || mail)}${m.tel ? ", " + esc(m.tel.replace(/(\d\d)(?=\d)/g, "$1 ")) : ""}</p>
  <details class="reglages"><summary>Choisir ou changer mon mot de passe</summary><form id="f-mdp" novalidate><label class="ch">Votre e-mail<input id="m-mail" type="email" autocomplete="username" value="${esc(m.email || mail)}"></label>
  <label class="ch">Nouveau mot de passe<span class="mdp"><input id="m-mdp" type="password" autocomplete="new-password"><button type="button" data-voir aria-label="Afficher le mot de passe">Voir</button></span><small class="aidec">8 caractères au moins.</small></label><small class="err" role="alert" id="m-e"></small><button class="btn s">Enregistrer</button></form></details>
  <p class="aidec">${insec("Le mot de passe est facultatif : votre lien reçu par e-mail ouvre toujours votre espace. Pour changer d'adresse e-mail, répondez à l'un de mes e-mails.")}</p></div>`; };
async function lire(premier) {
  const k = cle, no = ++lecture; lueA = Date.now();
  try {
    const v = calque(await serveur("espace", { k })); if (k !== cle || no !== lecture) return;
    if (premier || JSON.stringify(v) !== JSON.stringify(vue)) { const avant = vue?.commandes[0]?.leads.length || 0, saisie = E.contains(document.activeElement) && /SELECT|INPUT/.test(document.activeElement.tagName) || E.querySelector(".reglages[open]") || motifs; vue = v; if (premier || !saisie) dessine(); if (!premier && v.commandes[0]?.leads.length > avant) info("Un nouveau lead vient d'arriver."); }
  } catch (x) { if (premier && k === cle) E.innerHTML = `<div class="w"><div class="bloc"><h2 style="font-size:26px">Votre espace ne s'ouvre pas</h2><p class="aidec">${esc(x.message)}</p><p style="margin-top:16px"><button type="button" class="btn" data-frais>Réessayer</button></p></div></div>`; }
}
function ouvre() {
  clearInterval(minuteur);
  const h = location.hash.slice(1).replace(/^espace-/, "");
  if (h === "exemple") cle = "exemple"; else if (/^[a-f0-9]{32}$/.test(h)) { session.ouvrir(h); history.replaceState(null, "", location.pathname + location.search); cle = h; } else cle = session.cle;
  scrollTo(0, 0); if (!cle) return entree();
  vue = null; E.innerHTML = '<div class="w"><p class="charge">Ouverture de votre espace</p></div>'; lire(true);
  if (DEMO || exemple()) minuteur = setInterval(() => { if (!document.hidden) lire(false); }, 2500);
}
E.addEventListener("click", async e => {
  const b = e.target.closest("button,a"); if (!b) return; const d = b.dataset, c = vue?.commandes.find(x => x.numero === choisie);
  if (d.cmd) { choisie = d.cmd; dessine(); }
  if (d.sig) { motifs = motifs === d.sig ? "" : d.sig; dessine(); }
  if ("sortir" in d) { session.fermer(); location.hash = ""; ouvre(); }
  if ("encore" in d) { garde.ecrire("ml-panier", JSON.stringify({ type: c.type === "ULTRA" ? "ultra" : "carre", zone: Object.keys(ZONES).find(k => ZONES[k] === c.zone) || "france", deps: c.deps || "", nb: c.nb })); location.href = "../#commande"; }
  try {
    if ("frais" in d) { b.disabled = true; await lire(true); info("C'est à jour."); }
    if (d.motif) { const l = c.leads.find(x => x.id === d.l); await serveur("signaler", { k: cle, numero: choisie, lead: l.nom + ", " + l.tel, cp: l.cp, motif: d.motif }); suivi.noter(d.l, { motif: d.motif }); motifs = ""; info("Signalement envoyé."); vue = calque(vue); dessine(); }
    if ("payer" in d) { if (DEMO) { await serveur("payer", { k: cle, numero: choisie }); await lire(true); } else location.href = c.lien; }
  } catch (x) { b.disabled = false; info(x.message); }
});
E.addEventListener("change", e => { const l = e.target.dataset.st; if (!l) return; suivi.noter(l, { statut: e.target.value }); vue = calque(vue); info("Enregistré sur cet appareil."); dessine(); });
E.addEventListener("submit", async e => {
  if (e.target.id !== "f-mdp") return; e.preventDefault();
  const m = $("m-mail").value.trim().toLowerCase(), p = $("m-mdp").value, b = e.target.querySelector(".btn");
  if (!mailOk(m)) return $("m-e").textContent = "Vérifiez votre e-mail."; if (p.length < 8) return $("m-e").textContent = "8 caractères au moins.";
  b.disabled = true;
  try { await serveur("motdepasse", { k: cle, email: m, p: await empreinte(m, p) }); session.ouvrir(cle, { email: m }); e.target.innerHTML = "<b>Votre nouveau mot de passe est enregistré.</b>"; }
  catch { $("m-e").textContent = "Cet e-mail ne correspond pas à votre compte."; b.disabled = false; }
});
addEventListener("hashchange", ouvre); ouvre();
/* retour sur la page : on relit les leads, au plus une fois toutes les 3 minutes */
document.addEventListener("visibilitychange", () => { if (!document.hidden && cle && vue && !exemple() && !DEMO && Date.now() - lueA > 18e4) lire(false); });
}
