"use strict";
{
const S = [
  ["decu", "« J'ai déjà acheté des leads. J'ai été déçu. »", "Ça arrive quand un même lead part chez plusieurs installateurs, ou quand il n'est pas trié.\nIci, un lead part chez un seul installateur. Il passe 5 critères avant d'arriver. Et s'il n'est pas conforme, il est remplacé.", ["decu", "deja achete", "deja pris", "pourri", "mauvaise experience", "bidon", "nul", "pas qualifie"], 1],
  ["prix", "« C'est quoi, le prix ? »", `Il dépend de la zone et du volume, et il s'affiche dès que vous choisissez.\nEn H1 + H2 ou en H1 : ${prixLead("h1h2", 5)} € le lead, ${prixLead("h1h2", 100)} € dès 100 leads. Par départements : ${GRILLE.deps(1)} €, ou ${GRILLE.deps(6)} € dès 6 départements.`, ["prix", "tarif", "cout", "coute", "cher", "euro", "€", "c est combien", "combien ca", "devis"], 1],
  ["gratuit", "« Je veux tester gratuitement. »", "Je ne fais pas de leads gratuits.\nVous pouvez commencer par un test de 5 leads.", ["gratuit", "gratis", "offert", "sans payer", "cadeau"], 1],
  ["commission", "« Je préfère payer au chantier signé. »", "Je ne travaille pas à la commission. Vous payez un prix par lead, connu avant de commander.\nLe lead, c'est moi. La signature, c'est vous.", ["commission", "pourcentage", "au resultat", "au succes", "chantier signe", "a la signature", "apporteur", "payer apres", "apres les leads"], 1],
  ["avant", "« Pourquoi payer avant de recevoir ? »", "Parce que votre campagne est lancée pour vous seul, sur votre zone.\nVous payez par carte, vous recevez une facture, et vous suivez tout en direct dans votre espace. Un lead non conforme est remplacé, sans frais.", ["payer avant", "pourquoi payer", "pourquoi je dois payer", "avant de recevoir", "avant d avoir", "payer d abord", "avance", "acompte"], 1],
  ["remplace", "« Et si un lead n'est pas bon ? »", "Vous touchez « Signaler » dans votre espace et il est remplacé, sans frais : doublon, faux numéro, hors zone ou hors critères.\nUne personne qui ne décroche pas du premier coup n'est pas un faux numéro.", ["remplac", "faux", "numero est faux", "mauvais numero", "doublon", "hors zone", "hors crit", "pas bon", "mauvais", "non conforme", "qualite", "signaler", "rembours"], 1],
  ["origine", "« D'où viennent vos leads ? »", "D'une campagne publicitaire créée pour vous, sur votre zone.\nLa personne remplit un formulaire et demande à être rappelée. Seules celles qui passent les 5 critères arrivent chez vous.", ["viennent", "vient", "origine", "source", "provien", "facebook", "meta", "insta", "tiktok", "publicit", "pub ", "comment vous faites", "d ou"], 1],
  ["garantie", "« Vous me garantissez des chantiers ? »", "Non. Je vous amène des leads qui correspondent aux critères.\nLe rendez-vous, le devis et la signature, c'est votre métier.", ["garanti", "chantier", "signature", "taux", "convers", "rendez", "rdv", "combien de vente"], 1],
  ["zone", "« Vous couvrez ma zone ? »", "Je couvre les zones H1 et H2, en entier ou par départements.\nPas la zone H3, sur le pourtour méditerranéen.", ["zone", "couvr", " h1", " h2", " h3", "departement", "region", "secteur", "france entiere", "toute la france", "dans le sud", "ile de france", "bretagne", "normandie", "alsace", "code postal"], 1],
  ["test", "Je peux commencer par un test ?", "Oui, à partir de 5 leads. Il se commande et se paie comme les autres.", ["test", "essai", "essayer", "petite commande", "commencer petit", "peu de leads"]],
  ["quand", "Quand arrivent les premiers leads ?", "À la date que vous choisissez, au plus tôt 48 h après le paiement.", ["quand", "delai", "combien de temps", "rapide", "vite", "48", "date", "demarr", "lancement", "premiers leads"]],
  ["paiement", "Comment je paie ?", "Par carte, sur la page sécurisée de SumUp. Votre lien de paiement arrive par e-mail et s'affiche dans votre espace.\nVous recevez une facture. Rien n'est lancé avant le paiement.", ["paie", "je paie", "payer", "paiement", "carte bancaire", "par carte", "sumup", "virement", "facture", "lien de paiement", "regler", "reglement"]],
  ["sheet", "Comment je reçois mes leads ?", "Dans votre espace client, en direct. Vous les appelez en un clic et vous notez où ils en sont.\nVous recevez aussi un e-mail à chaque nouveau lead.", ["recois", "recevoir", "sheet", "tableau", "crm", "mail", "notification", "excel", "livr"]],
  ["exclusif", "Les leads sont revendus ?", "Jamais. Chaque lead part chez un seul installateur : vous.", ["exclusi", "revend", "partag", "plusieurs install", "a d autres", "concurrent"]],
  ["criteres", "Quels sont les critères ?", "5 critères : propriétaire, maison individuelle, chauffage au gaz ou au fioul, projet de pompe à chaleur, code postal dans votre zone.", ["critere", "filtre", "qualifi", "proprietaire", "maison", "gaz", "fioul", "profil", "locataire"]],
  ["nrp", "Et si la personne ne décroche pas ?", "Ce n'est pas un faux numéro : on la rappelle.\nLe mieux est d'appeler dès que le lead arrive.", ["decroche", "repond pas", "injoignable", "nrp", "messagerie", "repondeur", "joignable"]],
  ["volume", "Je peux commander chaque semaine ?", "De 5 à 2 000 leads, une fois ou chaque semaine.\nPour la suite, vous recommandez en un clic depuis votre espace.", ["volume", "combien de leads", "minimum", "quantite", "par semaine", "chaque semaine", "par mois", "recurr", "abonnement", "engagement"]],
  ["revenus", "Vous triez selon les revenus ?", "Non. Je ne trie pas les leads selon les revenus du foyer.", ["bleu", "modeste", "precaire", "revenu", "jaune", "violet", "primerenov", "mpr"]],
  ["metier", "Vous faites d'autres métiers ?", "Ici, ce sont des leads pompe à chaleur.\nPour un autre métier, écrivez-moi sur TikTok : @monsieurlead.", ["photovolt", "solaire", "panneau", "clim", "borne", "irve", "isolation", "autre metier", "fenetre", "chaudiere"]],
  ["qui", "Qui est Monsieur Lead ?", "C'est moi, Oubey Ourzikene, ex-électricien.\nMonsieur Lead est la marque de ma société, OZ Vizion. Son SIRET est dans les mentions légales, en bas de page.", ["qui etes", "qui es", "monsieur lead", "oubey", "societe", "siret", "oz vizion", "vous etes qui", "t es qui"]],
  ["confiance", "Comment vous faire confiance ?", "La question est normale.\nVous pouvez commencer par 5 leads, vous recevez une facture, vous suivez tout en direct, et un lead non conforme est remplacé.\nMa société, OZ Vizion, et son SIRET sont dans les mentions légales.", ["arnaque", "serieux", "confiance", "mefi", "fiable", "escro", "risque", "securis"]],
  ["preuve", "Vous avez des avis ?", "Je ne publie ni chiffres ni avis sur ce site.\nLe plus simple : commandez un test de 5 leads, et jugez vous-même.", ["avis", "temoignage", "reference", "resultat", "preuve", "exemple", "vos clients", "retour"]],
  ["contact", "Comment vous joindre ?", "Écrivez-moi sur TikTok : @monsieurlead.\nPour une commande en cours, répondez à votre e-mail de confirmation : c'est moi qui lis.", ["vous appeler", "t appeler", "appelez", "telephone", "votre numero", "ton numero", "whatsapp", "contact", "joindre", "vous parler", "humain", "quelqu un", "conseiller"]],
  ["loi", "Les personnes ont demandé à être rappelées ?", "Chaque personne remplit elle-même le formulaire et demande à être rappelée. La trace de sa demande est gardée.", ["rgpd", "legal", "loi", "consentement", "opt in", "optin", "demarchage", "bloctel", "cnil"]],
  ["suivi", "Comment je suis ma commande ?", "Dans votre espace client. Vous voyez où en est la commande, combien de leads sont arrivés, et chaque lead en détail.\nVotre lien personnel est dans l'e-mail de confirmation.", ["suivi", "suivre", "espace", "en direct", "ou en est", "mon lien"]],
  ["marche", "Comment ça marche ?", "1. Vous commandez : zone, volume, date.\n2. Vous payez par carte.\n3. Je lance votre campagne, pour vous seul.\n4. Vos leads arrivent en direct dans votre espace.", ["comment ca marche", "fonctionne", "etapes", "ca se passe", "process", "explique"]]
];
document.getElementById("obj").innerHTML = S.filter(s => s[4]).map((s, i) => `<details${i ? "" : " open"}><summary>${esc(nb(s[1]))}</summary><p>${esc(nb(s[2])).replace(/\n/g, "<br>")}</p></details>`).join("");

/* Assistant : réponses préparées, rien n'est envoyé ni enregistré. */
const box = $("aide"), fil = $("fil"), bouton = $("aide-b"), vu = new Set();
const DEPART = ["prix", "origine", "test", "remplace", "avant", "zone"];
const plat = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’'\-]/g, " ").replace(/\s+/g, " ");
const lent = !matchMedia("(prefers-reduced-motion:reduce)").matches;
const bas = () => fil.scrollTop = fil.scrollHeight;
function dit(texte, qui) { const p = document.createElement("p"); p.className = qui; p.textContent = nb(texte); fil.append(p); bas(); }
function choix(ids) {
  fil.querySelectorAll(".c").forEach(c => c.remove());
  const d = document.createElement("div"); d.className = "c";
  ids.forEach(id => { const s = S.find(x => x[0] === id), b = document.createElement("button"); b.type = "button"; b.textContent = nb(s[1].replace(/[«»]/g, "").trim()); b.onclick = () => demande(b.textContent, id); d.append(b); });
  const go = document.createElement("button"); go.type = "button"; go.className = "go"; go.textContent = "Commander"; go.onclick = () => { ferme(); location.hash = "accueil"; location.hash = "commander"; }; d.append(go);
  fil.append(d); bas();
}
const suite = () => [...DEPART, ...S.map(s => s[0])].filter((id, i, a) => !vu.has(id) && a.indexOf(id) === i).slice(0, 3);
const H3 = ["06", "11", "13", "20", "2a", "2b", "30", "34", "66", "83"];
function departement(q) {
  const t = plat(q), m = t.match(/\b(\d{2})\d{3}\b/) || t.match(/\b(?:le|du|dans le|departement|dept|secteur|zone|sur le)\s+(\d{2}|2[ab])\b(?!\s*(?:h\b|heure|lead|euro|€|%|jour|commerc|equipe|ans?\b))/);
  if (!m || m[1] === "00" || +m[1] > 95) return "";
  return H3.includes(m[1]) ? `Le ${m[1].toUpperCase()} est en zone H3 : je ne le couvre pas.\nJe couvre les zones H1 et H2.` : `Oui, le ${m[1]} est couvert.\nVous pouvez le commander seul ou avec d'autres départements : plus la zone est large, moins le lead est cher.`;
}
function trouve(q) {
  const t = " " + plat(q) + " "; let top = null, max = 0;
  for (const s of S) { let n = 0; for (const k of s[3]) if (t.includes(k)) n += 1 + k.length / 10; if (n > max) { max = n; top = s; } }
  return top || (/\d+\s*(leads?|demandes?)\b/.test(t) ? S.find(x => x[0] === "volume") : null);
}
function demande(q, id) {
  fil.querySelectorAll(".c").forEach(c => c.remove());
  dit(q, "v");
  const s = id ? S.find(x => x[0] === id) : trouve(q), salut = !s && /\b(bonjour|bonsoir|salut|salam|hello|coucou)\b/.test(plat(q)), merci = !s && /\bmerci\b/.test(plat(q));
  if (s) vu.add(s[0]);
  const dep = !id && (!s || s[0] === "zone") ? departement(q) : "";
  const r = dep || (s ? s[2] : salut ? "Bonjour. Posez votre question, ou choisissez un sujet." : merci ? "Avec plaisir. Quand vous êtes prêt, touchez « Commander »." : "Je n'ai pas de réponse préparée à cette question.\nÉcrivez-moi sur TikTok : @monsieurlead.");
  setTimeout(() => { dit(r, "r"); choix(suite()); }, lent ? 380 : 0);
}
function ouvre() {
  box.hidden = false; bouton.hidden = true; bouton.setAttribute("aria-expanded", "true");
  if (!fil.childElementCount) { dit("Bonjour. Ici, les réponses sont automatiques et immédiates.\nPosez votre question, ou choisissez un sujet.", "r"); choix(DEPART); }
  bas(); (matchMedia("(hover:hover)").matches ? $("aide-q") : $("aide-x")).focus({ preventScroll: true });
}
function ferme(retour) { box.hidden = true; bouton.hidden = false; bouton.setAttribute("aria-expanded", "false"); if (retour) bouton.focus({ preventScroll: true }); }
document.querySelectorAll("[data-aide]").forEach(b => b.onclick = ouvre);
$("aide-x").onclick = () => ferme(1);
box.addEventListener("keydown", e => { if (e.key === "Escape") ferme(1); });
$("aide-f").onsubmit = e => { e.preventDefault(); const i = $("aide-q"), q = i.value.trim(); if (!q) return; i.value = ""; demande(q); };
}
