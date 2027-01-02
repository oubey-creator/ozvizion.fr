"use strict";
/* Monsieur Lead : réglages, prix, session et serveur. Chargé sur toutes les pages. */
const API = "https://hook.eu1.make.com/fjovxp95f3scsorp7vr4hxbse3mhocve"; // scénario Make « Monsieur Lead - Commandes et espace client »
const R = document.currentScript.src.replace(/commun\.js.*$/, "");
const garde = { lire(k) { try { return localStorage.getItem(k); } catch { return null; } }, ecrire(k, v) { try { localStorage.setItem(k, v); } catch {} } };
try { if (/[?&]vrai\b/.test(location.search)) sessionStorage.setItem("vrai", "1"); } catch {}
/* Ailleurs que sur ozvizion.fr : démonstration, rien n'est envoyé. */
const DEMO = !/(^|\.)ozvizion\.fr$/.test(location.hostname) && !(() => { try { return sessionStorage.getItem("vrai"); } catch { return ""; } })();

/* LES PRIX viennent de build.py. Shopify a les mêmes (prix des variantes, réductions « Promo 2027 ») : changer les deux. */
const PROMO_FIN = "2027-01-10", TARIF = {"carre": {"france": {"normal": [27, 24], "promo": [23, 20]}, "h1h2": {"normal": [27, 24], "promo": [23, 20]}, "h1": {"normal": [29, 26], "promo": [25, 22]}, "h2": {"normal": [30, 27], "promo": [26, 23]}}, "ultra": {"france": {"normal": [40, 37], "promo": [35, 32]}, "h1h2": {"normal": [40, 37], "promo": [35, 32]}, "h1": {"normal": [42, 39], "promo": [37, 34]}, "h2": {"normal": [43, 40], "promo": [38, 35]}}}, VOLUME = 100, MINI = 10;
/* La boutique Shopify : une variante par lead, par zone et par palier de volume [10 à 99, 100 et plus]. */
const BOUTIQUE = "00fv7w-ca.myshopify.com", VARIANTES = {"carre": {"france": [60151956898127, 60151956930895], "h1h2": [60151956963663, 60151956996431], "h1": [60151957029199, 60151957061967], "h2": [60151957094735, 60151957127503]}, "ultra": {"france": [60151959421263, 60151959454031], "h1h2": [60151959486799, 60151959519567], "h1": [60151959552335, 60151959585103], "h2": [60151959617871, 60151959650639]}};
const ZONES = { france: "France entière", h1h2: "H1 + H2", h1: "H1", h2: "H2" };
const TYPES = { carre: "CARRÉ", ultra: "ULTRA" };
const jourParis = (d = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(d);
const enPromo = () => jourParis() <= PROMO_FIN;
const palier = n => n >= VOLUME ? 1 : 0, tarifDe = (zone, type) => (TARIF[type] || TARIF.carre)[zone];
const prixNormal = (zone, n, type) => tarifDe(zone, type).normal[palier(n)];
const prixLead = (zone, n, type) => ((enPromo() && tarifDe(zone, type).promo) || tarifDe(zone, type).normal)[palier(n)];

const $ = i => document.getElementById(i);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const insec = s => String(s).replace(/ ([?:;!»])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/(\d) h\b/g, "$1\u00a0h");
const euro = n => Number(n).toLocaleString("fr-FR") + "\u00a0€";
const jour = s => s ? s.slice(0, 10).split("-").reverse().join("/") : "";
const calme = matchMedia("(prefers-reduced-motion:reduce)").matches;
let infoT; function info(t) { document.querySelector(".info")?.remove(); const d = document.createElement("div"); d.className = "info"; d.setAttribute("role", "status"); d.textContent = t; document.body.append(d); clearTimeout(infoT); infoT = setTimeout(() => d.remove(), 4200); }

/* ---- session : la clé du compte reste sur cet appareil ---- */
const session = {
  get cle() { const k = garde.lire("ml-cle") || ""; return /^[a-f0-9]{32}$/.test(k) ? k : ""; },
  get compte() { try { return JSON.parse(garde.lire("ml-compte") || "{}") || {}; } catch { return {}; } },
  ouvrir(k, c) { garde.ecrire("ml-cle", k); if (c) garde.ecrire("ml-compte", JSON.stringify({ ...this.compte, ...c })); marque(); },
  fermer() { garde.ecrire("ml-cle", ""); garde.ecrire("ml-compte", ""); marque(); }
};
function marque() { document.documentElement.classList.toggle("connecte", !!session.cle); if (window.mlMoi) mlMoi(); }
const profil = (r, email) => ({ email: r.email || email, siret: r.siret || "", prenom: r.prenom || "", nom: r.nom || "", entreprise: r.entreprise || "", tel: r.tel || "", civ: r.civ === "Mme" ? "Mme" : "M." });
/* Le mot de passe ne quitte jamais le navigateur : seule cette empreinte est envoyée. */
async function empreinte(email, mdp) {
  const e = new TextEncoder(), cle = await crypto.subtle.importKey("raw", e.encode(mdp), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: e.encode("monsieur-lead|" + email.trim().toLowerCase()), iterations: 300000 }, cle, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
}
const mailOk = v => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(v);
const telOk = v => { const d = String(v).replace(/[^\d+]/g, "").replace(/^(\+33|0033)0?/, "0"); return /^0[1-9]\d{8}$/.test(d) ? d : ""; };

/* ---- serveur ---- */
const ERREURS = { existe: "Un compte existe déjà avec cet e-mail.", refus: "E-mail ou mot de passe incorrect. Première connexion ? Touchez le lien en dessous.", bloque: "Trop d'essais. Réessayez dans 15 minutes, ou recevez un lien de connexion par e-mail.",
  attente: "Un compte non confirmé existe déjà avec cet e-mail.", averifier: "Confirmez d'abord votre e-mail.", code: "Ce code n'est pas le bon.", expire: "Ce code a expiré.", trop: "Trop d'essais. Demandez un nouveau code." };
const b64 = s => { try { return new TextDecoder().decode(Uint8Array.from(atob(s || ""), c => c.charCodeAt(0))); } catch { return ""; } };
async function serveur(action, d = {}) {
  let r;
  if (DEMO || d.k === "exemple") r = await Demo[action](d);
  else try { r = await (await fetch(API, { method: "POST", body: new URLSearchParams({ action, ...d }) })).json(); }
  catch { throw Error("L'envoi n'a pas abouti. Vérifiez vos informations et réessayez."); }
  if (r.erreur) throw Object.assign(Error(ERREURS[r.erreur] || "Une erreur est survenue."), { code: r.erreur, r });
  if (DEMO || d.k === "exemple") return r;
  return action === "espace" ? ranger(r) : action === "connexion" || action === "verifier" ? { ...r, email: b64(r.email), siret: b64(r.siret), prenom: b64(r.prenom), nom: b64(r.nom), entreprise: b64(r.entreprise) } : r;
}
/* Les lignes des tableaux, rangées par commande. */
const dateDe = v => { const m = /(\d+)\/(\d+)\/(\d{4})(?: (\d+):(\d+))?/.exec(v || ""); return m ? new Date(m[3], m[2] - 1, m[1], m[4] || 0, m[5] || 0).toISOString() : ""; };
const leadDe = l => ({ id: [l.tel, l.recu].join(" "), nom: l.nom, tel: String(l.tel || "").replace(/^([1-9]\d{8})$/, "0$1"), cp: String(l.cp || "").replace(/^\d{4}$/, "0$&"), chauffage: l.chauffage || "", foyer: l.foyer || "", revenus: l.revenus || "", recu: dateDe(l.recu), remplace: /remplac/i.test(l.statut) });
function ranger(r) {
  return { wa: /^\d{9,15}$/.test(r.wa || "") ? r.wa : "", commandes: (r.commandes || []).filter(c => c.numero && !/à payer/i.test(c.etat)).reverse().map(c => ({
    numero: c.numero, le: dateDe(c.le), etat: c.etat, entreprise: c.entreprise, prenom: c.prenom, nom: c.nom || "", tel: c.tel || "", siret: c.siret || "", email: c.email || "", zone: c.zone, type: c.type || "CARRÉ", nb: +c.nb, prix: +c.prix, total: +c.total, message: c.message || "", facture: c.facture || "",
    leads: [...(r.leads || []).filter(l => l.nom && l.client === c.client), ...(r.plus || []).filter(l => l.nom && l.ref === c.numero)].map(leadDe)
  })) };
}

/* ---- Face ID, Touch ID, code de l'appareil : une clé d'accès. Un secret tiré au hasard reste dans le trousseau de l'appareil. ---- */
const cleAcces = {
  possible: !!(window.PublicKeyCredential && navigator.credentials && isSecureContext),
  rp: /(^|\.)ozvizion\.fr$/.test(location.hostname) ? "ozvizion.fr" : location.hostname,
  hex: b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""),
  async creer(email, nom) {
    const id = crypto.getRandomValues(new Uint8Array(32));
    await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: "Monsieur Lead", id: this.rp }, user: { id, name: email, displayName: nom || email }, pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { residentKey: "required", requireResidentKey: true, userVerification: "required" }, timeout: 120000 } });
    return this.hex(id);
  },
  async lire() {
    const c = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: this.rp, userVerification: "required", timeout: 120000 } });
    return this.hex(c.response.userHandle);
  }
};
const refusAppareil = x => x && /NotAllowed|Abort/.test(x.name) ? "" : x && x.code ? x.message : "Votre appareil n'a pas pu le faire. Utilisez votre mot de passe.";

/* ---- démonstration : tout se passe dans la page, avec des personnes inventées ---- */
const Demo = (() => {
  const G = [["Martine D.", "28000", "Fioul"], ["Gérard P.", "35500", "Gaz"], ["Sylvie R.", "60200", "Gaz"], ["Alain B.", "71100", "Fioul"], ["Nadia K.", "44300", "Gaz"], ["Patrick L.", "14200", "Fioul"], ["Chantal M.", "37300", "Gaz"], ["Didier F.", "49100", "Fioul"], ["Brigitte S.", "72000", "Gaz"], ["Yves C.", "53000", "Fioul"], ["Isabelle T.", "21200", "Gaz"], ["Michel V.", "58000", "Fioul"]];
  const T0 = Date.now(), il = m => new Date(Date.now() - m * 6e4).toISOString();
  const lead = (i, quand, p = "d") => ({ id: p + i, nom: G[i % 12][0], tel: "06 00 00 00 " + String(10 + i % 80), cp: G[i % 12][1], chauffage: G[i % 12][2], foyer: (2 + i % 4) + " personnes", revenus: ["Profil bleu", "Profil jaune", "Profil violet", "Profil rose"][i % 4], recu: quand, remplace: false });
  const AGES = [95, 240, 600, 1500, 1700, 2900, 3000], ST = ["", "Rendez-vous fixé", "Pas de réponse", "Devis envoyé", "Rendez-vous fixé", "Signé", ""];
  const ex = () => { // un lead de plus toutes les 9 secondes, pour montrer le direct
    const plus = Math.min(4, Math.floor((Date.now() - T0) / 9000)), L = [];
    for (let i = 0; i < plus; i++) L.unshift({ ...lead(8 + i, new Date(T0 + (i + 1) * 9000).toISOString(), "ex"), statut0: "" });
    AGES.forEach((a, i) => L.push({ ...lead(i, il(a), "ex"), statut0: ST[i], remplace: i === 6 }));
    return { commandes: [{ numero: "ML-1024", etat: "Lancée", entreprise: "Votre entreprise", prenom: "", email: "", zone: "France entière", type: "ULTRA", nb: 20, prix: prixLead("france", 20, "ultra"), total: prixLead("france", 20, "ultra") * 20, le: il(4300), nom: "", tel: "", siret: "", message: "Votre campagne tourne bien. Appelez les nouveaux leads dès leur arrivée.", facture: "", leads: L }], wa: "" };
  };
  const comptes = {}, base = {}; let n = 1024;
  const cleDe = e => [...e.toLowerCase()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(16).padStart(8, "0").repeat(4);
  try { Object.assign(comptes, JSON.parse(sessionStorage.getItem("demo-comptes") || "{}")); Object.assign(base, JSON.parse(sessionStorage.getItem("demo-base") || "{}")); n += Object.values(base).flat().length; } catch {}
  const note = () => { try { sessionStorage.setItem("demo-comptes", JSON.stringify(comptes)); sessionStorage.setItem("demo-base", JSON.stringify(base)); } catch {} };
  const attend = v => new Promise(f => setTimeout(() => f(v), 350));
  return {
    async compte(d) { const e = d.email.toLowerCase(), c = comptes[e]; if (c) return attend(c.ok ? { erreur: "existe" } : { erreur: "attente", meme: c.p === d.p ? 1 : 0 }); comptes[e] = { ...d, k: cleDe(e), ok: 0, essais: 0 }; note(); return attend({ k: "", averifier: "1" }); },
    async verifier(d) { const c = comptes[d.email.toLowerCase()]; if (!c || c.p !== d.p) return attend({ erreur: "code" }); if (c.essais >= 5) return attend({ erreur: "trop" }); if (d.code !== "123456") { c.essais++; note(); return attend({ erreur: "code" }); } c.ok = 1; c.essais = 0; note(); return attend({ k: c.k, prenom: c.prenom, nom: c.nom, entreprise: c.entreprise, tel: c.tel, civ: c.civ }); },
    async renvoyer(d) { const c = comptes[d.email.toLowerCase()]; if (c && !c.ok && c.p === d.p) { c.essais = 0; note(); } return attend({ ok: true }); },
    async connexion(d) { const c = Object.values(comptes).find(c => c.cle === d.p) || comptes[d.email.toLowerCase()]; return attend(!c || c.p !== d.p && c.cle !== d.p ? { erreur: "refus" } : !c.ok ? { erreur: "averifier" } : { k: c.k, prenom: c.prenom, nom: c.nom, entreprise: c.entreprise, tel: c.tel, civ: c.civ }); },
    async motdepasse(d) { const c = Object.values(comptes).find(c => c.k === d.k && c.email.toLowerCase() === d.email.toLowerCase()); if (!c) return attend({ erreur: "refus" }); if (d.quoi === "cle") c.cle = d.p; else c.p = d.p; c.ok = 1; note(); return attend({ ok: true }); },
    async espace({ k }) { return k === "exemple" ? ex() : attend({ commandes: JSON.parse(JSON.stringify(base[k] || [])) }); },
    async admin() { return attend(JSON.parse(sessionStorage.getItem("demo-admin") || "{}")); },
    async "admin-ecrire"() { return attend({ ok: true }); },
    async signaler() { return {}; },
    async lien() { return attend({ ok: true }); }
  };
})();

/* ---- confirmer l'e-mail : un code à 6 chiffres, envoyé par Make ---- */
function demanderCode(hote, email, p) {
  return new Promise((ok, non) => {
    hote.hidden = false;
    hote.innerHTML = `<div class="code"><h2 tabindex="-1">Confirmez votre e-mail</h2>
      <p>Un code à 6 chiffres vient de partir à <b>${esc(email)}</b>. Il est valable 30 minutes.</p>
      <label class="ch">Votre code<input class="chiffres" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"></label>
      <small class="err" role="alert"></small>
      <button type="button" class="btn j" data-valider>Valider</button>
      <p class="aidec">${insec("Rien reçu ? Regardez dans vos courriers indésirables.")}</p>
      <p class="code-l"><button type="button" class="lien" data-renvoi>Renvoyer le code</button><button type="button" class="lien" data-autre>Changer d'adresse</button></p>
      ${DEMO ? '<p class="aidec">Démonstration : aucun e-mail ne part. Le code est 123456.</p>' : ""}</div>`;
    const q = s => hote.querySelector(s), champ = q(".chiffres"), err = q(".err"), b = q("[data-valider]"), renvoi = q("[data-renvoi]");
    let occupe = false, pause = 0;
    const attendre = () => { let s = 60; renvoi.disabled = true; clearInterval(pause); pause = setInterval(() => { renvoi.textContent = --s > 0 ? `Renvoyer le code (${s} s)` : "Renvoyer le code"; if (s <= 0) { clearInterval(pause); renvoi.disabled = false; } }, 1000); renvoi.textContent = "Renvoyer le code (60 s)"; };
    const renvoyer = async msg => { try { await serveur("renvoyer", { email, p }); champ.value = ""; err.textContent = msg; if (!msg) info("Un nouveau code vient de partir."); attendre(); champ.focus(); } catch (x) { err.textContent = x.message; } };
    const valider = async () => {
      const code = champ.value.replace(/\D/g, ""); if (occupe) return; if (code.length !== 6) return void (err.textContent = "Le code a 6 chiffres.");
      occupe = true; b.disabled = true; b.textContent = "Un instant"; err.textContent = "";
      try { const r = await serveur("verifier", { email, code, p }); clearInterval(pause); session.ouvrir(r.k, profil(r, email)); ok(r); }
      catch (x) { occupe = false; b.disabled = false; b.textContent = "Valider"; if (x.code === "expire") return renvoyer("Ce code a expiré. Un nouveau code vient de partir."); err.textContent = x.message; champ.select(); }
    };
    champ.addEventListener("input", () => { champ.value = champ.value.replace(/\D/g, "").slice(0, 6); err.textContent = ""; if (champ.value.length === 6) valider(); });
    champ.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); valider(); } });
    b.onclick = valider; renvoi.onclick = () => renvoyer(""); q("[data-autre]").onclick = () => { clearInterval(pause); hote.hidden = true; hote.innerHTML = ""; non({ retour: 1 }); };
    attendre(); hote.scrollIntoView({ block: "center" }); champ.focus({ preventScroll: true });
  });
}
/* Connexion. Si l'e-mail n'a jamais été confirmé, on passe par le code. */
async function connecter(hote, email, mdp, avant = () => {}) {
  const p = await empreinte(email, mdp);
  try { const r = await serveur("connexion", { email, p }); session.ouvrir(r.k, profil(r, email)); garde.ecrire("ml-acces", "1"); return r.k; }
  catch (x) { if (x.code !== "averifier") throw x; await serveur("renvoyer", { email, p }); avant(); return (await demanderCode(hote, email, p)).k; }
}

/* ---- habillage commun ---- */
marque();
function prixDom(racine = document) {
  racine.querySelectorAll("[data-prix]").forEach(e => { const [z, n, t] = e.dataset.prix.split(","); e.textContent = euro(prixLead(z, +n, t)); });
  racine.querySelectorAll("[data-normal]").forEach(e => { const [z, n, t] = e.dataset.normal.split(","), a = prixNormal(z, +n, t); e.textContent = a > prixLead(z, +n, t) ? euro(a) : ""; e.hidden = !e.textContent; });
}
function compteur(el, vers, fmt = euro) {
  const de = +el.dataset.v || 0; el.dataset.v = vers; if (de === vers || calme) return void (el.textContent = fmt(vers));
  const t0 = performance.now(); (function pas(t) { const k = Math.min(1, (t - t0) / 340), e = 1 - (1 - k) ** 3; el.textContent = fmt(Math.round(de + (vers - de) * e)); if (k < 1 && +el.dataset.v === vers) requestAnimationFrame(pas); })(t0);
}
prixDom();
document.addEventListener("click", e => { const m = document.querySelector(".menu[open]"); if (m && (!m.contains(e.target) || e.target.closest("a"))) m.open = false; const b = e.target.closest("[data-voir]"); if (b) { const i = b.previousElementSibling, v = i.type === "password"; i.type = v ? "text" : "password"; b.textContent = v ? "Cacher" : "Voir"; } });

/* ---- le mouvement : chaque titre arrive mot par mot, chaque objet tombe en place ---- */
const voit = (els, f, o = {}) => { if (!("IntersectionObserver" in window)) return els.forEach(f); const io = new IntersectionObserver(L => L.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); f(x.target); } }), { threshold: .25, ...o }); els.forEach(e => io.observe(e)); };
voit([...document.querySelectorAll(".kin,.arr,.fils")], e => e.classList.add("vu"));
