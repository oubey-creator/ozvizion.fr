"use strict";
/* Mon espace : connexion (mot de passe, Face ID), puis le suivi complet du client. */
{
const E = $("espace"), I = n => `../o-${n}.webp`, img = (n, t = 72) => `<img src="${I(n)}" width="${t}" height="${t}" alt="">`, PLIS = '<div class="plis" aria-hidden="true"><i></i><i></i><i></i></div>';
const WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2m0 1.8a8.2 8.2 0 1 1-4.2 15.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 0 1 12 3.8M8.5 7.5c-.2 0-.5.1-.7.3-.3.3-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.8 2.8 4.4 3.8 2.2.9 2.6.7 3.1.7s1.5-.6 1.7-1.2c.2-.6.2-1.1.2-1.2l-.5-.3-1.7-.8c-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.3 0-.4.1-.6l.4-.5.3-.4v-.4l-.8-1.9c-.2-.5-.4-.5-.6-.5z"/></svg>';
const FACE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 8V5.5A2.5 2.5 0 0 1 5.5 3H8M16 3h2.5A2.5 2.5 0 0 1 21 5.5V8M21 16v2.5a2.5 2.5 0 0 1-2.5 2.5H16M8 21H5.5A2.5 2.5 0 0 1 3 18.5V16M8.5 9v1.5M15.5 9v1.5M12 9v4h-1M8.8 15.8c1.8 1.600 4.600 1.600 6.400 0"/></svg>';
const ST = ["", "Pas de réponse", "Rendez-vous fixé", "Devis envoyé", "Signé", "Pas intéressé"], MOTIFS = ["Faux numéro", "Doublon", "Hors zone", "Hors critères"];
let cle = "", vue = null, page = "apercu", motifs = "", filtre = "Tous", minuteur = 0, lueA = 0, lecture = 0, nouveau = false;
const exemple = () => cle === "exemple";
/* Ce que le client note sur un lead reste sur son appareil. */
const suivi = { lire() { try { return JSON.parse(garde.lire("ml-suivi") || "{}") || {}; } catch { return {}; } }, noter(id, v) { const s = this.lire(); s[id] = { ...s[id], ...v }; garde.ecrire("ml-suivi", JSON.stringify(s)); } };
function calque(v) {
  const S = suivi.lire();
  for (const c of v.commandes) {
    c.leads = c.leads.map(l => { const s = S[l.id] || {}, motif = s.motif || (l.remplace ? "Non conforme" : ""); return { ...l, numero: c.numero, statut: s.statut ?? l.statut0 ?? "", motif, remplacement: l.remplace ? "Remplacé" : motif ? "Signalé" : "" }; }).sort((a, b) => a.recu < b.recu ? 1 : -1);
    c.recus = c.leads.filter(l => l.remplacement !== "Remplacé").length;
    if (c.recus >= c.nb) c.etat = "Terminée"; else if (c.recus && c.etat === "Payée") c.etat = "Lancée";
  }
  return v;
}
const leads = () => vue.commandes.flatMap(c => c.leads).sort((a, b) => a.recu < b.recu ? 1 : -1);
const depuis = s => { if (!s) return ""; const m = (Date.now() - new Date(s)) / 6e4; return m < 2 ? "à l'instant" : m < 60 ? `il y a ${Math.floor(m)} min` : m < 1440 ? `il y a ${Math.floor(m / 60)} h` : `il y a ${Math.floor(m / 1440)} j`; };
const jourDe = s => s ? new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : "";

/* ---------- la connexion ---------- */
function entree(msg = "") {
  const mdp = '<span class="mdp"><input id="co-mdp" type="password" autocomplete="current-password"><button type="button" data-voir aria-label="Afficher le mot de passe">Voir</button></span>';
  E.innerHTML = `<div class="porte-e noir">${PLIS}<img class="vole" style="left:7%;top:20%" src="${I("cadenas")}" alt=""><img class="vole" style="right:8%;top:26%;animation-delay:-2s" src="${I("message")}" alt=""><img class="vole" style="left:13%;bottom:9%;animation-delay:-3s" src="${I("maison")}" alt=""><img class="vole" style="right:13%;bottom:12%;animation-delay:-1s" src="${I("piece")}" alt="">
  <div class="w etroit2"><h1>Mon espace</h1><div class="bloc"><form id="f-co" novalidate>
    <label class="ch">E-mail<input id="co-mail" type="email" autocomplete="username webauthn" value="${esc(session.compte.email || "")}"></label><label class="ch">Mot de passe${mdp}</label>
    <small class="err" role="alert" id="co-e">${esc(msg)}</small><button class="btn j">Me connecter</button></form>
    ${cleAcces.possible ? `<p class="ou">ou</p><button type="button" class="btn ident" id="face">${FACE}Face ID, Touch ID ou code</button>` : ""}
    <p class="mini-l"><button type="button" class="lien" id="perdu">Première connexion ou mot de passe oublié</button></p>
    <form id="f-lien" hidden novalidate><p class="ou">un e-mail, une seule fois</p><label class="ch" style="margin-top:14px">L'e-mail de votre commande<input id="l-mail" type="email" autocomplete="email"></label><small class="err" role="alert" id="l-e"></small><button class="btn">Recevoir mon accès</button></form><div id="co-code" hidden></div></div>
    <p class="autre">${insec("Pas encore client ?")} <a href="../#commande">Commander</a><br><a href="#exemple">Voir un exemple d'espace</a></p></div></div>`;
  const occupe = (b, t) => { b.disabled = !!t; if (t) { b.dataset.t = b.innerHTML; b.textContent = t; } else if (b.dataset.t) b.innerHTML = b.dataset.t; };
  $("perdu").onclick = () => { $("f-lien").hidden = false; $("l-mail").value = $("co-mail").value; $("l-mail").focus(); };
  $("f-co").onsubmit = async e => {
    e.preventDefault(); const m = $("co-mail").value.trim().toLowerCase(), b = e.target.querySelector(".btn");
    if (!mailOk(m) || !$("co-mdp").value) return $("co-e").textContent = "Entrez votre e-mail et votre mot de passe.";
    occupe(b, "Un instant"); try { await connecter($("co-code"), m, $("co-mdp").value, () => { $("f-co").hidden = true; }); ouvre(); } catch (x) { $("f-co").hidden = false; occupe(b); $("co-e").textContent = x.retour ? "" : x.message; }
  };
  if ($("face")) $("face").onclick = async e => {
    const b = e.currentTarget; $("co-e").textContent = ""; try { const p = await cleAcces.lire(); occupe(b, "Un instant"); const r = await serveur("connexion", { email: "cle@ozvizion.fr", p }); session.ouvrir(r.k, profil(r, r.email)); garde.ecrire("ml-acces", "1"); ouvre(); }
    catch (x) { occupe(b); $("co-e").textContent = x.code === "refus" ? "Cette clé n'est reliée à aucun espace." : refusAppareil(x); }
  };
  $("f-lien").onsubmit = async e => {
    e.preventDefault(); const m = $("l-mail").value.trim().toLowerCase(), b = e.target.querySelector(".btn"); if (!mailOk(m)) return $("l-e").textContent = "Vérifiez votre e-mail.";
    occupe(b, "Un instant"); try { await serveur("lien", { email: m }); e.target.innerHTML = '<p class="ou">c\'est parti</p><p style="margin-top:14px"><b>Si une commande existe avec cette adresse, l\'e-mail vient de partir.</b></p><p class="aidec">Ouvrez-le, puis créez votre mot de passe. Regardez aussi dans vos courriers indésirables.</p>'; } catch (x) { occupe(b); $("l-e").textContent = x.message; }
  };
}

/* ---------- les morceaux de l'espace ---------- */
const ligne = l => `<div class="lead-l ${!l.statut && !l.motif && Date.now() - new Date(l.recu) < 36e5 ? "neuf" : ""}"><span class="ini" aria-hidden="true">${esc((l.nom.match(/\p{L}/u) || ["?"])[0].toUpperCase())}</span><div><b>${esc(l.nom)}</b><small>${esc([l.cp, l.chauffage && "chauffage " + l.chauffage.toLowerCase(), insec(depuis(l.recu))].filter(Boolean).join(", "))}</small>${l.foyer || l.revenus ? `<small>${esc([l.foyer && (/\D/.test(l.foyer) ? l.foyer : l.foyer + " personnes"), l.revenus].filter(Boolean).join(", "))}</small>` : ""}</div>
  <div class="sel">${l.motif ? "" : `<select data-st="${esc(l.id)}" aria-label="Où en est ${esc(l.nom)}">${ST.map(s => `<option value="${s}" ${s === l.statut ? "selected" : ""}>${s || "À appeler"}</option>`).join("")}</select>`}</div>
  <div class="a"><a class="btn s j" href="tel:${esc(l.tel.replace(/\s/g, ""))}">Appeler</a>${l.motif ? "" : `<button type="button" class="btn s" data-sig="${esc(l.id)}" aria-expanded="${motifs === l.id}">Signaler</button>`}</div>
  ${l.motif ? `<p class="sig">${insec(`${esc(l.motif)} : ${l.remplacement === "Remplacé" ? "remplacé, il ne compte pas dans votre commande." : "signalement envoyé, je vérifie."}`)}</p>` : motifs === l.id ? `<div class="motifs">${insec("Quel est le problème ?")} ${MOTIFS.map(m => `<button type="button" data-motif="${m}" data-l="${esc(l.id)}">${m}</button>`).join("")}</div>` : ""}</div>`;
const vide = (o, t, p, a = "") => `<div class="vide">${img(o, 150)}<b>${t}</b><p>${p}</p>${a}</div>`;
const lot = c => `${c.nb} leads ${esc(c.type)}, ${esc(c.zone)}`;
const PUCE = { "Payée": "y", "Lancée": "n", "Terminée": "", "Annulée": "r" };
const chemin = c => { const i = { "Payée": 2, "Lancée": 3, "Terminée": 4 }[c.etat] ?? 1; return `<ol class="chemin">${[["carte", "Payée", jourDe(c.le)], ["megaphone", "Campagne", i < 2 ? "" : i === 2 ? "en préparation" : "lancée"], ["message", "Leads", `${c.recus} sur ${c.nb}`], ["coche", "Complète", ""]].map(([o, t, s], k) => `<li class="${k < i - (i === 2 ? 1 : 0) || i === 4 ? "fait" : k === i - 1 ? "ici" : ""}">${img(o)}${t}<small>${insec(s)}</small></li>`).join("")}</ol>`; };
const bonjour = () => { const m = session.compte, c = vue.commandes[0] || {}, n = mlNom(m); return n ? "Bonjour " + esc(n) : c.prenom ? "Bonjour " + esc(c.prenom) : "Bonjour"; };
const acces = (titre, plus = "") => { const mail = session.compte.email || vue.commandes[0]?.email || ""; return `<div class="bloc acces" id="acces"><div><h2>${titre}</h2><p style="margin-top:10px">${insec("La prochaine fois, vous entrez directement. Plus besoin de l'e-mail.")}</p>${cleAcces.possible ? `<button type="button" class="btn n ident" data-face>${FACE}Activer Face ID ou Touch ID</button>` : ""}<small class="err" role="alert" id="fa-e"></small>${plus}</div>
  <form id="f-mdp" novalidate><label class="ch">Votre e-mail<input id="m-mail" type="email" autocomplete="username" value="${esc(mail)}"></label><label class="ch" style="margin-top:14px">Un mot de passe<span class="mdp"><input id="m-mdp" type="password" autocomplete="new-password" placeholder="8 caractères au moins"><button type="button" data-voir aria-label="Afficher le mot de passe">Voir</button></span></label><small class="err" role="alert" id="m-e"></small><button class="btn">Enregistrer</button></form></div>`; };

const PAGES = {
  apercu() {
    const c = vue.commandes.find(x => x.etat !== "Terminée" && x.etat !== "Annulée") || vue.commandes[0], L = leads();
    if (!c) return `<div><h1>${bonjour()}</h1></div><div class="bloc">${vide("boite", "Votre pack vous attend", "Dès votre premier paiement, tout se suit ici : la campagne, les leads, les factures.", '<a class="btn j" href="../#commande" style="margin-top:14px">Commander</a>')}</div>`;
    const k = Math.min(1, c.recus / c.nb), T = { "Payée": ["Je prépare votre campagne", "Votre paiement est reçu. Les premiers leads arrivent au plus tôt 48 h après."], "Lancée": ["Votre campagne tourne", "Chaque nouveau lead s'affiche ici. Appelez-le dès qu'il arrive."], "Terminée": ["Votre pack est complet", "Tous vos leads sont arrivés. Vous pouvez en reprendre quand vous voulez."] }[c.etat] || [esc(c.etat), ""];
    return `<div><h1>${bonjour()}</h1><p class="sous">${lot(c)}</p></div>
    <div class="etat noir">${PLIS}<div class="rond"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="f" cx="60" cy="60" r="52"/><circle class="p" cx="60" cy="60" r="52" stroke-dasharray="326.7" stroke-dashoffset="${326.7 * (1 - Math.max(k, .012))}"/></svg><div><b>${c.recus}</b><small>sur ${c.nb} leads</small></div></div><div><h2>${T[0]}</h2><p>${insec(T[1])}</p>${c.etat === "Terminée" ? `<button type="button" class="btn j" data-encore="${esc(c.numero)}" style="margin-top:20px">Commander à nouveau</button>` : ""}</div></div>
    ${c.message ? `<div class="bloc mot-o">${img("message", 84)}<div><b>Message d'Oubey</b><p>${esc(c.message).replace(/\n/g, "<br>")}</p></div></div>` : ""}
    <div class="bloc">${chemin(c)}</div>
    <div class="bloc"><div class="tl"><h2>Derniers leads</h2>${c.etat === "Lancée" ? '<span class="vif">En direct</span>' : ""}</div>${L.length ? L.slice(0, 3).map(ligne).join("") + (L.length > 3 ? `<button type="button" class="btn s" data-page="leads" style="margin-top:12px">Voir les ${L.length} leads</button>` : "") : vide("megaphone", "Ils arrivent bientôt", "Vous recevrez aussi un e-mail à chaque nouveau lead.")}</div>`;
  },
  leads() {
    const L = leads(), F = { Tous: () => true, "À appeler": l => !l.statut && !l.motif, "Rendez-vous": l => l.statut === "Rendez-vous fixé", Devis: l => l.statut === "Devis envoyé", "Signés": l => l.statut === "Signé", "Signalés": l => l.motif };
    const V = L.filter(F[filtre] || F.Tous);
    return `<div class="tl"><h1 style="margin-right:auto">Mes leads</h1>${L.length ? '<button type="button" class="btn s" data-csv>Télécharger (Excel)</button>' : ""}${exemple() || DEMO ? "" : '<button type="button" class="btn s" data-frais>Actualiser</button>'}</div>
    <div class="bloc"><div class="filtres">${Object.keys(F).map(k => `<button type="button" data-filtre="${k}" aria-pressed="${k === filtre}">${k} ${L.filter(F[k]).length}</button>`).join("")}</div>${V.length ? V.map(ligne).join("") : vide("message", L.length ? "Rien dans cette liste" : "Aucun lead pour l'instant", L.length ? "Changez de filtre pour voir les autres." : "Ils s'affichent ici dès qu'ils arrivent.")}</div><p class="aidec">Vos notes sur un lead restent sur cet appareil.</p>`;
  },
  commandes() {
    return `<div class="tl"><h1 style="margin-right:auto">Mes commandes</h1><a class="btn j s" href="../#commande">Commander</a></div><div class="bloc">${vue.commandes.length ? vue.commandes.map(c => `<div class="cmd-l">${img(c.type === "ULTRA" ? "ultra" : "carre", 92)}<div><b>${lot(c)}</b><small>${esc([c.numero, jourDe(c.le), euro(c.total)].filter(Boolean).join(", "))}</small><div style="margin-top:7px"><span class="puce ${PUCE[c.etat] ?? ""}">${esc(c.etat)}</span> <span class="puce">${c.recus} sur ${c.nb} reçus</span>${c.facture ? ' <span class="puce">Facture envoyée</span>' : ""}</div></div><button type="button" class="btn s" data-encore="${esc(c.numero)}">Recommander</button></div>`).join("") : vide("boite", "Aucune commande", "Votre premier pack s'affichera ici.")}</div>`;
  },
  compte() {
    const m = session.compte, c = vue.commandes[0] || {}, D = [["Entreprise", m.entreprise || c.entreprise], ["Nom", [m.civ, m.prenom || c.prenom, m.nom || c.nom].filter(Boolean).join(" ")], ["SIRET", m.siret || c.siret], ["E-mail", m.email || c.email], ["Téléphone", String(m.tel || c.tel || "").replace(/^([1-9]\d{8})$/, "0$1").replace(/(\d\d)(?=\d)/g, "$1 ")]].filter(x => x[1]);
    return `<h1>Mon compte</h1>${exemple() ? "" : acces("Mes accès")}<div class="bloc"><h2>Mes informations</h2><div class="box" style="border:0;padding:0">${D.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("") || "<p>Elles s'afficheront après votre première commande.</p>"}</div><p class="aidec">Une erreur ? Écrivez-moi${vue.wa ? " sur WhatsApp" : ""}, je corrige.</p></div>${exemple() ? "" : '<div><button type="button" class="btn s" data-sortir>Me déconnecter</button></div>'}`;
  }
};
function dessine() {
  const L = leads(), aFaire = L.filter(l => !l.statut && !l.motif).length, c = vue.commandes[0], m = session.compte;
  const wa = vue.wa ? `https://wa.me/${vue.wa}?text=${encodeURIComponent(`Bonjour Oubey, c'est ${m.entreprise || c?.entreprise || ""}${c ? `, commande ${c.numero}` : ""}. `)}` : "";
  const nav = [["apercu", "Aperçu", "maison"], ["leads", "Leads", "message"], ["commandes", "Commandes", "boite"], ["compte", "Compte", "cle"]];
  E.innerHTML = `<div class="app"><nav class="cote" aria-label="Mon espace"><div class="qui">${esc(mlNom(m) || c?.prenom || "Mon espace")}<small>${esc(m.entreprise || c?.entreprise || "")}</small></div>${nav.map(([k, t, o]) => `<button type="button" data-page="${k}"${k === page ? ' aria-current="page"' : ""}>${img(o, 38)}${t}${k === "leads" && aFaire ? `<em>${aFaire}</em>` : ""}</button>`).join("")}${wa ? `<a class="btn wa" href="${esc(wa)}" target="_blank" rel="noopener">${WA}WhatsApp</a>` : ""}</nav>
  <div class="vue">${exemple() || DEMO ? `<div class="exemple"><span>${exemple() ? "Exemple avec des personnes inventées." : "Aperçu : les personnes sont inventées."}</span><a href="../#commande">Commander</a></div>` : ""}${nouveau && page === "apercu" ? acces("Créez votre accès", '<button type="button" class="lien" data-tard style="margin-top:16px">Plus tard</button>') : ""}${PAGES[page]()}</div></div>`;
}
const attente = '<div class="charge"><div><img src="../o-boite.webp" alt="">J\'ouvre votre espace</div></div>';
async function lire(premier) {
  const k = cle, no = ++lecture; lueA = Date.now();
  try {
    const v = calque(await serveur("espace", { k })); if (k !== cle || no !== lecture) return;
    if (premier || JSON.stringify(v) !== JSON.stringify(vue)) { const avant = vue ? leads().length : 0, saisie = (E.contains(document.activeElement) && /SELECT|INPUT/.test(document.activeElement.tagName)) || motifs; vue = v; if (premier || !saisie) { dessine(); if (!premier) E.querySelectorAll(".vue>*").forEach(e => e.style.animation = "none"); } if (!premier && leads().length > avant) info("Un nouveau lead vient d'arriver."); }
  } catch (x) { if (premier && k === cle) E.innerHTML = `<div class="charge"><div><img src="../o-message.webp" alt="">Votre espace ne s'ouvre pas<p class="aidec">${esc(x.message)}</p><p style="margin-top:16px"><button type="button" class="btn j s" data-frais>Réessayer</button></p></div></div>`; }
}
function ouvre() {
  clearInterval(minuteur); const h = location.hash.slice(1).replace(/^espace-/, "");
  if (h === "exemple") cle = "exemple"; else if (/^[a-f0-9]{32}$/.test(h)) { session.ouvrir(h); history.replaceState(null, "", location.pathname + location.search); cle = h; nouveau = !garde.lire("ml-acces"); } else cle = session.cle;
  scrollTo(0, 0); page = "apercu"; filtre = "Tous"; motifs = ""; if (!cle) return entree();
  vue = null; E.innerHTML = attente; lire(true); if (DEMO || exemple()) minuteur = setInterval(() => { if (!document.hidden) lire(false); }, 2500);
}
const garderInfos = () => { const c = vue.commandes[0]; if (c && !session.compte.entreprise) session.ouvrir(cle, { email: c.email, prenom: c.prenom, nom: c.nom, entreprise: c.entreprise, siret: c.siret, tel: c.tel }); };
function csv() {
  const q = v => `"${String(v ?? "").replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`, L = [["Reçu le", "Nom", "Téléphone", "Code postal", "Chauffage", "Personnes au foyer", "Revenus", "Où il en est", "Commande"], ...leads().map(l => [l.recu ? new Date(l.recu).toLocaleString("fr-FR") : "", l.nom, l.tel, l.cp, l.chauffage, l.foyer, l.revenus, l.motif || l.statut || "À appeler", l.numero])];
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + L.map(r => r.map(q).join(";")).join("\r\n")], { type: "text/csv" })); a.download = "mes-leads-monsieur-lead.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
E.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.page) { page = d.page; motifs = ""; dessine(); scrollTo(0, 0); }
  if (d.filtre) { filtre = d.filtre; dessine(); E.querySelectorAll(".vue>*").forEach(x => x.style.animation = "none"); }
  if (d.sig) { motifs = motifs === d.sig ? "" : d.sig; dessine(); E.querySelectorAll(".vue>*").forEach(x => x.style.animation = "none"); }
  if ("csv" in d) csv();
  if ("tard" in d) { nouveau = false; dessine(); }
  if ("sortir" in d) { session.fermer(); nouveau = false; location.hash = ""; ouvre(); }
  if (d.encore) { const c = vue.commandes.find(x => x.numero === d.encore); garde.ecrire("ml-panier", JSON.stringify({ type: c.type === "ULTRA" ? "ultra" : "carre", zone: Object.keys(ZONES).find(k => ZONES[k] === c.zone) || "france", nb: c.nb })); location.href = "../#commande"; }
  try {
    if ("frais" in d) { b.disabled = true; await lire(true); info("C'est à jour."); }
    if (d.motif) { const l = leads().find(x => x.id === d.l); await serveur("signaler", { k: cle, numero: l.numero, lead: l.nom + ", " + l.tel, cp: l.cp, motif: d.motif }); suivi.noter(d.l, { motif: d.motif }); motifs = ""; info("Signalement envoyé."); vue = calque(vue); dessine(); }
    if ("face" in d) { const m = $("m-mail").value.trim().toLowerCase(); $("fa-e").textContent = ""; if (!mailOk(m)) return $("fa-e").textContent = "Vérifiez votre e-mail, à côté."; const p = await cleAcces.creer(m, session.compte.entreprise); b.disabled = true; await serveur("motdepasse", { k: cle, email: m, p, quoi: "cle" }); garde.ecrire("ml-acces", "1"); session.ouvrir(cle, { email: m }); garderInfos(); nouveau = false; info("C'est activé. La prochaine fois, un regard suffit."); dessine(); }
  } catch (x) { b.disabled = false; if ("face" in d) $("fa-e").textContent = x.code === "refus" ? "Cet e-mail ne correspond pas à votre compte." : refusAppareil(x); else info(x.message); }
});
E.addEventListener("change", e => { const l = e.target.dataset.st; if (!l) return; suivi.noter(l, { statut: e.target.value }); vue = calque(vue); info("Noté."); e.target.blur(); dessine(); E.querySelectorAll(".vue>*").forEach(x => x.style.animation = "none"); });
E.addEventListener("submit", async e => {
  if (e.target.id !== "f-mdp") return; e.preventDefault(); const m = $("m-mail").value.trim().toLowerCase(), v = $("m-mdp").value, b = e.target.querySelector(".btn");
  if (!mailOk(m)) return $("m-e").textContent = "Vérifiez votre e-mail."; if (v.length < 8) return $("m-e").textContent = "8 caractères au moins."; b.disabled = true;
  try { await serveur("motdepasse", { k: cle, email: m, p: await empreinte(m, v) }); garde.ecrire("ml-acces", "1"); session.ouvrir(cle, { email: m }); garderInfos(); nouveau = false; info("Votre mot de passe est enregistré."); dessine(); }
  catch (x) { $("m-e").textContent = x.code === "refus" ? "Cet e-mail ne correspond pas à votre compte." : x.message; b.disabled = false; }
});
addEventListener("hashchange", ouvre); ouvre();
/* retour sur la page : on relit les leads, au plus une fois toutes les 3 minutes */
document.addEventListener("visibilitychange", () => { if (!document.hidden && cle && vue && !exemple() && !DEMO && Date.now() - lueA > 18e4) lire(false); });
}
