"use strict";
/* Scénario Make « Monsieur Lead - Commandes et espace client ». Ailleurs que sur ozvizion.fr : démonstration. */
const API = "https://hook.eu1.make.com/fjovxp95f3scsorp7vr4hxbse3mhocve";
const DEMO = !/(^|\.)ozvizion\.fr$/.test(location.hostname) && !/[?&]vrai\b/.test(location.search);

/* LES PRIX : Make a la même formule (module « Numéro, clé et prix ») et calcule le total facturé. Changer les deux. */
const GRILLE = {
  promo: { fin: "2027-01-10", zone: [[100, 20], [1, 23]] },
  zone: [[100, 20], [70, 23], [1, 25]],
  deps: n => n > 5 ? 36 : 39
};
const jourParis = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date());
const enPromo = () => jourParis() <= GRILLE.promo.fin;
function prixLead(zone, nb, nbDeps = 1) {
  if (zone === "deps") return GRILLE.deps(nbDeps);
  return (enPromo() ? GRILLE.promo.zone : GRILLE.zone).find(p => nb >= p[0])[1];
}
const ZONES = { h1h2: "H1 + H2", h1: "H1", deps: "Mes départements" };
const HORS = ["06", "11", "13", "20", "2A", "2B", "30", "34", "66", "83"];
/* "22, 29 et 35" -> { bons, faux, h3 } */
function lireDeps(t) {
  const l = [...new Set((String(t).toUpperCase().match(/\d{1,3}[AB]?/g) || []).map(d => /^\d$/.test(d) ? "0" + d : d))];
  const ok = d => /^(0[1-9]|[1-8]\d|9[0-5]|2[AB])$/.test(d);
  return { bons: l.filter(d => ok(d) && !HORS.includes(d)), h3: l.filter(d => HORS.includes(d)), faux: l.filter(d => !ok(d)) };
}
const $ = i => document.getElementById(i);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const nb = s => String(s).replace(/ ([?:;!»])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/(\d) h\b/g, "$1\u00a0h");
const euro = n => Number(n).toLocaleString("fr-FR") + "\u00a0€";
const jour = s => s ? s.slice(0, 10).split("-").reverse().join("/") : "";
const garde = { lire(k) { try { return localStorage.getItem(k); } catch { return null; } }, ecrire(k, v) { try { localStorage.setItem(k, v); } catch {} } };
let infoT; function info(t) { document.querySelector(".info")?.remove(); const d = document.createElement("div"); d.className = "info"; d.setAttribute("role", "status"); d.textContent = t; document.body.append(d); clearTimeout(infoT); infoT = setTimeout(() => d.remove(), 4000); }

/* ---- serveur ---- */
async function serveur(action, donnees = {}) {
  if (donnees.k === "exemple" || DEMO) return Demo[action](donnees);
  if (!API) throw Error("Les commandes en ligne ouvrent bientôt. Écrivez-moi sur TikTok : @monsieurlead.");
  let r;
  try { r = await (await fetch(API, { method: "POST", body: new URLSearchParams({ action, ...donnees }) })).json(); }
  catch { throw Error("L'envoi n'a pas abouti. Vérifiez vos informations et réessayez."); }
  return action === "espace" ? ranger(r) : r;
}
/* Les lignes des tableaux, rangées par commande. Les statuts notés restent sur cet appareil. */
const suivi = { lire() { try { return JSON.parse(garde.lire("ml-suivi") || "{}"); } catch { return {}; } }, noter(id, v) { const s = this.lire(); s[id] = { ...s[id], ...v }; garde.ecrire("ml-suivi", JSON.stringify(s)); } };
function ranger(r) {
  const S = suivi.lire(), date = v => { const m = /(\d+)\/(\d+)\/(\d{4})(?: (\d+):(\d+))?/.exec(v || ""); return m ? new Date(m[3], m[2] - 1, m[1], m[4] || 0, m[5] || 0).toISOString() : ""; };
  const commandes = (r.commandes || []).filter(c => c.numero).reverse().map(c => {
    const leads = (r.leads || []).filter(l => l.nom && l.client === c.client).map(l => {
      const id = [l.tel, l.recu].join(" "), s = S[id] || {}, remplace = /remplac/i.test(l.statut);
      return { id, nom: l.nom, tel: String(l.tel || "").replace(/^([1-9]\d{8})$/, "0$1"), cp: String(l.cp || "").replace(/^\d{4}$/, "0$&"), chauffage: l.chauffage || "", recu: date(l.recu), statut: s.statut || "", motif: s.motif || (remplace ? "Non conforme" : ""), remplacement: remplace ? "Remplacé" : s.motif ? "Signalé" : "" };
    }).sort((a, b) => a.recu < b.recu ? 1 : -1);
    const nb = +c.nb, complet = leads.filter(l => l.remplacement !== "Remplacé").length >= nb;
    return { ...c, nb, prix: +c.prix, total: +c.total, etat: complet ? "Terminée" : leads.length && c.etat === "Payée" ? "Lancée" : c.etat, lien: /^https:\/\//.test(c.lien || "") ? c.lien : "", leads };
  });
  if (!commandes.length) throw Error("Ce lien n'est pas reconnu.");
  return { prenom: commandes[0].prenom, commandes };
}

/* ---- démonstration : tout se passe dans la page, avec des personnes inventées ---- */
const Demo = (() => {
  const G = [["Martine D.", "28000", "Fioul"], ["Gérard P.", "35500", "Gaz"], ["Sylvie R.", "60200", "Gaz"], ["Alain B.", "71100", "Fioul"], ["Nadia K.", "44300", "Gaz"], ["Patrick L.", "14200", "Fioul"], ["Chantal M.", "37300", "Gaz"], ["Didier F.", "49100", "Fioul"], ["Brigitte S.", "72000", "Gaz"], ["Yves C.", "53000", "Fioul"], ["Isabelle T.", "21200", "Gaz"], ["Michel V.", "58000", "Fioul"]];
  const il = m => new Date(Date.now() - m * 6e4).toISOString();
  const lead = (i, m) => ({ id: "d" + i, nom: G[i % 12][0], tel: "06 00 00 00 " + String(10 + i % 80), cp: G[i % 12][1], chauffage: G[i % 12][2], recu: il(m), statut: "", motif: "" });
  const c0 = { numero: "ML-1024", etat: "Lancée", zone: "H1 + H2", deps: "", nb: 20, prix: 23, total: 460, rythme: "Chaque semaine", depart: "", payee: il(4300), creee: il(4400), entreprise: "Votre entreprise", leads: [0, 1, 2, 3, 4, 5, 6, 7].map(i => lead(i, [6, 95, 240, 600, 1500, 1700, 2900, 3000][i])) };
  ["", "", "Rendez-vous fixé", "Pas de réponse", "Devis envoyé", "Rendez-vous fixé", "Signé", ""].forEach((s, i) => c0.leads[i].statut = s); c0.leads[7].motif = "Hors zone"; c0.leads[7].remplacement = "Remplacé";
  const base = { exemple: { prenom: "", commandes: [c0] } };
  const vue = k => JSON.parse(JSON.stringify(base[k] || (() => { throw Error("Ce lien n'est pas reconnu."); })()));
  const trouve = (k, id) => base[k].commandes.flatMap(c => c.leads).find(l => l.id === id);
  let n = 1024;
  return {
    async commander(d) {
      const k = d.k && base[d.k] ? d.k : "essai", D = lireDeps(d.deps).bons, prix = prixLead(d.zone, d.nb, D.length);
      base[k] ||= { prenom: d.prenom, commandes: [] };
      base[k].commandes.unshift({ numero: "ML-" + ++n, etat: "À payer", zone: ZONES[d.zone], deps: D.join(", "), nb: d.nb, prix, total: prix * d.nb, rythme: d.rythme, depart: d.date, creee: il(0), entreprise: d.entreprise, enligne: true, leads: [] });
      return { k, numero: "ML-" + n };
    },
    async espace({ k }) { return vue(k); },
    async payer({ k, numero }) {
      const c = base[k].commandes.find(c => c.numero === numero); c.etat = "Payée"; c.payee = il(0);
      setTimeout(() => { c.etat = "Lancée"; let i = 0; const t = setInterval(() => { c.leads.unshift(lead(i++, 0)); if (i >= Math.min(c.nb, 12)) { clearInterval(t); if (c.leads.length >= c.nb) c.etat = "Terminée"; } }, 4000); }, 5000);
      return { demo: true };
    },
    async statut({ k, lead, statut }) { trouve(k, lead).statut = statut; return {}; },
    async signaler({ k, lead, motif }) { Object.assign(trouve(k, lead), { motif, remplacement: "Signalé" }); return {}; },
    async lien() { return {}; }
  };
})();
