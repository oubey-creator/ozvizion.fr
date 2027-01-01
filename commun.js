"use strict";
/* Monsieur Lead : réglages, prix, session et serveur. Chargé sur toutes les pages. */
const API = "https://hook.eu1.make.com/fjovxp95f3scsorp7vr4hxbse3mhocve"; // scénario Make « Monsieur Lead - Commandes et espace client »
const R = document.currentScript.src.replace(/commun\.js.*$/, "");
const garde = { lire(k) { try { return localStorage.getItem(k); } catch { return null; } }, ecrire(k, v) { try { localStorage.setItem(k, v); } catch {} } };
try { if (/[?&]vrai\b/.test(location.search)) sessionStorage.setItem("vrai", "1"); } catch {}
/* Ailleurs que sur ozvizion.fr : démonstration, rien n'est envoyé. */
const DEMO = !/(^|\.)ozvizion\.fr$/.test(location.hostname) && !(() => { try { return sessionStorage.getItem("vrai"); } catch { return ""; } })();

/* LES PRIX viennent de build.py. Make a la même formule (module « Numéro, clé et prix ») : changer les deux. */
const PROMO_FIN = "2027-01-10", TARIF = {"france": {"normal": [27, 24], "promo": [23, 20]}, "h1h2": {"normal": [27, 24], "promo": [23, 20]}, "h1": {"normal": [29, 26], "promo": [25, 22]}, "h2": {"normal": [30, 27], "promo": [26, 23]}, "deps": {"normal": [39, 35]}}, ULTRA = 7, VOLUME = 100, DEPS_MIN = 10;
const ZONES = { france: "France entière", h1h2: "H1 + H2", h1: "H1", h2: "H2", deps: "Mes départements" };
const TYPES = { carre: "CARRÉ", ultra: "ULTRA" };
const jourParis = (d = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(d);
const enPromo = () => jourParis() <= PROMO_FIN;
const prixNormal = (zone, n, type) => TARIF[zone].normal[n >= VOLUME ? 1 : 0] + (type === "ultra" ? ULTRA : 0);
const prixLead = (zone, n, type) => ((enPromo() && TARIF[zone].promo) || TARIF[zone].normal)[n >= VOLUME ? 1 : 0] + (type === "ultra" ? ULTRA : 0);
/* "21, 25 et 39" -> { bons, faux } */
function lireDeps(t) {
  const l = [...new Set((String(t).toUpperCase().match(/\d{1,3}[AB]?/g) || []).map(d => /^\d$/.test(d) ? "0" + d : d))];
  const ok = d => /^(0[1-9]|[1-8]\d|9[0-5]|2[AB])$/.test(d) && d !== "20";
  return { bons: l.filter(ok), faux: l.filter(d => !ok(d)) };
}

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
const profil = (r, email) => ({ email, prenom: r.prenom || "", nom: r.nom || "", entreprise: r.entreprise || "", tel: r.tel || "", civ: r.civ === "Mme" ? "Mme" : "M." });
/* Le mot de passe ne quitte jamais le navigateur : seule cette empreinte est envoyée. */
async function empreinte(email, mdp) {
  const e = new TextEncoder(), cle = await crypto.subtle.importKey("raw", e.encode(mdp), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: e.encode("monsieur-lead|" + email.trim().toLowerCase()), iterations: 300000 }, cle, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
}
const mailOk = v => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(v);
const telOk = v => { const d = String(v).replace(/[^\d+]/g, "").replace(/^(\+33|0033)0?/, "0"); return /^0[1-9]\d{8}$/.test(d) ? d : ""; };

/* ---- serveur ---- */
const ERREURS = { existe: "Un compte existe déjà avec cet e-mail.", refus: "E-mail ou mot de passe incorrect.", bloque: "Trop d'essais. Réessayez dans 15 minutes, ou recevez un lien de connexion par e-mail.",
  attente: "Un compte non confirmé existe déjà avec cet e-mail.", averifier: "Confirmez d'abord votre e-mail.", code: "Ce code n'est pas le bon.", expire: "Ce code a expiré.", trop: "Trop d'essais. Demandez un nouveau code." };
const b64 = s => { try { return new TextDecoder().decode(Uint8Array.from(atob(s || ""), c => c.charCodeAt(0))); } catch { return ""; } };
async function serveur(action, d = {}) {
  let r;
  if (DEMO || d.k === "exemple") r = await Demo[action](d);
  else try { r = await (await fetch(API, { method: "POST", body: new URLSearchParams({ action, ...d }) })).json(); }
  catch { throw Error("L'envoi n'a pas abouti. Vérifiez vos informations et réessayez."); }
  if (r.erreur) throw Object.assign(Error(ERREURS[r.erreur] || "Une erreur est survenue."), { code: r.erreur, r });
  if (DEMO || d.k === "exemple") return r;
  return action === "espace" ? ranger(r) : action === "connexion" || action === "verifier" ? { ...r, prenom: b64(r.prenom), nom: b64(r.nom), entreprise: b64(r.entreprise) } : r;
}
/* Les lignes des tableaux, rangées par commande. */
function ranger(r) {
  const date = v => { const m = /(\d+)\/(\d+)\/(\d{4})(?: (\d+):(\d+))?/.exec(v || ""); return m ? new Date(m[3], m[2] - 1, m[1], m[4] || 0, m[5] || 0).toISOString() : ""; };
  return { commandes: (r.commandes || []).filter(c => c.numero).reverse().map(c => ({
    numero: c.numero, etat: c.etat, entreprise: c.entreprise, prenom: c.prenom, email: c.email || "", zone: c.zone, deps: c.deps || "", type: c.type || "CARRÉ", nb: +c.nb, prix: +c.prix, total: +c.total, rythme: c.rythme, depart: c.depart, lien: /^https:\/\//.test(c.lien || "") ? c.lien : "",
    leads: (r.leads || []).filter(l => l.nom && l.client === c.client).map(l => ({ id: [l.tel, l.recu].join(" "), nom: l.nom, tel: String(l.tel || "").replace(/^([1-9]\d{8})$/, "0$1"), cp: String(l.cp || "").replace(/^\d{4}$/, "0$&"), chauffage: l.chauffage || "", foyer: l.foyer || "", revenus: l.revenus || "", recu: date(l.recu), remplace: /remplac/i.test(l.statut) }))
  })) };
}

/* ---- démonstration : tout se passe dans la page, avec des personnes inventées ---- */
const Demo = (() => {
  const G = [["Martine D.", "28000", "Fioul"], ["Gérard P.", "35500", "Gaz"], ["Sylvie R.", "60200", "Gaz"], ["Alain B.", "71100", "Fioul"], ["Nadia K.", "44300", "Gaz"], ["Patrick L.", "14200", "Fioul"], ["Chantal M.", "37300", "Gaz"], ["Didier F.", "49100", "Fioul"], ["Brigitte S.", "72000", "Gaz"], ["Yves C.", "53000", "Fioul"], ["Isabelle T.", "21200", "Gaz"], ["Michel V.", "58000", "Fioul"]];
  const T0 = Date.now(), il = m => new Date(Date.now() - m * 6e4).toISOString();
  const lead = (i, quand, p = "d") => ({ id: p + i, nom: G[i % 12][0], tel: "06 00 00 00 " + String(10 + i % 80), cp: G[i % 12][1], chauffage: G[i % 12][2], foyer: "", revenus: "", recu: quand, remplace: false });
  const AGES = [95, 240, 600, 1500, 1700, 2900, 3000], ST = ["", "Rendez-vous fixé", "Pas de réponse", "Devis envoyé", "Rendez-vous fixé", "Signé", ""];
  const ex = () => { // un lead de plus toutes les 9 secondes, pour montrer le direct
    const plus = Math.min(4, Math.floor((Date.now() - T0) / 9000)), L = [];
    for (let i = 0; i < plus; i++) L.unshift({ ...lead(8 + i, new Date(T0 + (i + 1) * 9000).toISOString(), "ex"), statut0: "" });
    AGES.forEach((a, i) => L.push({ ...lead(i, il(a), "ex"), statut0: ST[i], remplace: i === 6 }));
    return { commandes: [{ numero: "ML-1024", etat: "Lancée", entreprise: "Votre entreprise", prenom: "", email: "", zone: "France entière", deps: "", type: "CARRÉ", nb: 20, prix: prixLead("france", 20, "carre"), total: prixLead("france", 20, "carre") * 20, rythme: "Hebdomadaire", depart: "", lien: "", leads: L }] };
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
    async connexion(d) { const c = comptes[d.email.toLowerCase()]; return attend(!c || c.p !== d.p ? { erreur: "refus" } : !c.ok ? { erreur: "averifier" } : { k: c.k, prenom: c.prenom, nom: c.nom, entreprise: c.entreprise, tel: c.tel, civ: c.civ }); },
    async motdepasse(d) { const c = Object.values(comptes).find(c => c.k === d.k && c.email.toLowerCase() === d.email.toLowerCase()); if (!c) return attend({ erreur: "refus" }); c.p = d.p; c.ok = 1; note(); return attend({ ok: true }); },
    async commander(d) {
      const D = lireDeps(d.deps).bons, prix = prixLead(d.zone, +d.nb, d.type), k = d.k || cleDe("invite");
      (base[k] ||= []).unshift({ numero: "ML-" + ++n, etat: "À payer", entreprise: d.entreprise, prenom: d.prenom, email: d.email, zone: ZONES[d.zone], deps: D.join(", "), type: TYPES[d.type], nb: +d.nb, prix, total: prix * d.nb, rythme: d.rythme === "hebdo" ? "Hebdomadaire" : "Une fois", depart: d.date, lien: "demo", leads: [] }); note();
      return attend({ k, numero: "ML-" + n });
    },
    async espace({ k }) { return k === "exemple" ? ex() : attend({ commandes: JSON.parse(JSON.stringify(base[k] || [])) }); },
    async payer({ k, numero }) { // démonstration seulement : le paiement puis les leads arrivent tout seuls
      const c = base[k].find(c => c.numero === numero); c.etat = "Payée"; note();
      setTimeout(() => { c.etat = "Lancée"; let i = 0; const t = setInterval(() => { c.leads.unshift(lead(i, il(0), numero)); note(); if (++i >= Math.min(c.nb, 6)) clearInterval(t); }, 3500); }, 3000);
      return {};
    },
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
/* Crée le compte, puis fait confirmer l'e-mail. Rend la clé de session. */
async function inscrire(hote, qui, mdp, { panier = "", avant = () => {} } = {}) {
  const p = await empreinte(qui.email, mdp);
  try { const r = await serveur("compte", { ...qui, p, panier }); if (r.k) { session.ouvrir(r.k, qui); return r.k; } }
  catch (x) {
    if (x.code === "existe") { // un compte confirmé existe : on essaie ce mot de passe
      try { const r = await serveur("connexion", { email: qui.email, p }); session.ouvrir(r.k, profil(r, qui.email)); return r.k; }
      catch (y) { if (y.code !== "averifier") throw Object.assign(Error(ERREURS.existe), { connexion: 1 }); await serveur("renvoyer", { email: qui.email, p }); }
    } else if (x.code !== "attente") throw x;
    else if (+x.r.meme) await serveur("renvoyer", { email: qui.email, p }); // même mot de passe : on reprend là où il s'était arrêté
    else { await serveur("lien", { email: qui.email }); throw Error("Un compte non confirmé existe déjà avec cet e-mail. Un lien de connexion vient de partir : ouvrez-le pour entrer et choisir votre mot de passe."); }
  }
  avant(); return (await demanderCode(hote, qui.email, p)).k;
}
/* Connexion. Si l'e-mail n'a jamais été confirmé, on passe par le code. */
async function connecter(hote, email, mdp, avant = () => {}) {
  const p = await empreinte(email, mdp);
  try { const r = await serveur("connexion", { email, p }); session.ouvrir(r.k, profil(r, email)); return r.k; }
  catch (x) { if (x.code !== "averifier") throw x; await serveur("renvoyer", { email, p }); avant(); return (await demanderCode(hote, email, p)).k; }
}

/* ---- habillage commun ---- */
marque();
function prixDom(racine = document) {
  racine.querySelectorAll("[data-prix]").forEach(e => { const [z, n, t] = e.dataset.prix.split(","); e.textContent = euro(prixLead(z, +n, t)); });
  racine.querySelectorAll("[data-normal]").forEach(e => { const [z, n, t] = e.dataset.normal.split(","), a = prixNormal(z, +n, t); e.textContent = a > prixLead(z, +n, t) ? euro(a) : ""; e.hidden = !e.textContent; });
}
const vus = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("vu"); vus.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px", threshold: .12 }) : { observe: e => e.classList.add("vu"), unobserve() {} };
/* Le trait de feutre jaune qui entoure un mot, comme dans le logo. */
function cercles(racine = document) {
  racine.querySelectorAll(".cercle:not([data-ok])").forEach(e => {
    e.dataset.ok = 1; e.insertAdjacentHTML("beforeend", '<svg aria-hidden="true"><path pathLength="1"/></svg>');
    const s = e.lastChild, trace = () => {
      const w = s.clientWidth || s.getBoundingClientRect().width, h = s.clientHeight || s.getBoundingClientRect().height; if (!w) return; let d = "";
      for (let i = 0; i <= 48; i++) { const t = i / 48, a = (-162 + 396 * t) * Math.PI / 180, g = 1 + .08 * (t - .5); d += (i ? "L" : "M") + (w / 2 + (w / 2 - 6) * g * Math.cos(a)).toFixed(1) + " " + (h / 2 + (h / 2 - 5) * (g + .08 * (t - .5)) * Math.sin(a)).toFixed(1); }
      s.setAttribute("viewBox", `0 0 ${w} ${h}`); s.firstChild.setAttribute("d", d);
    };
    trace(); if (window.ResizeObserver) new ResizeObserver(trace).observe(e); vus.observe(e);
  });
}
function compteur(el, vers, fmt = euro) {
  const de = +el.dataset.v || 0; el.dataset.v = vers; if (de === vers || calme) return void (el.textContent = fmt(vers));
  const t0 = performance.now(); (function pas(t) { const k = Math.min(1, (t - t0) / 340), e = 1 - (1 - k) ** 3; el.textContent = fmt(Math.round(de + (vers - de) * e)); if (k < 1 && +el.dataset.v === vers) requestAnimationFrame(pas); })(t0);
}
prixDom(); cercles(); document.querySelectorAll("[data-vu],mark").forEach(e => vus.observe(e));
if (matchMedia("(hover:hover)").matches && !calme) document.querySelectorAll("[data-penche]").forEach(e => {
  e.addEventListener("pointermove", ev => { const r = e.getBoundingClientRect(); e.style.setProperty("--ry", ((ev.clientX - r.left) / r.width - .5) * 9 + "deg"); e.style.setProperty("--rx", (.5 - (ev.clientY - r.top) / r.height) * 9 + "deg"); });
  e.addEventListener("pointerleave", () => { e.style.setProperty("--rx", "0deg"); e.style.setProperty("--ry", "0deg"); });
});
document.addEventListener("click", e => { const m = document.querySelector(".menu[open]"); if (m && !m.contains(e.target)) m.open = false; if (e.target.closest("[data-voir]")) { const b = e.target.closest("[data-voir]"), i = b.previousElementSibling, v = i.type === "password"; i.type = v ? "text" : "password"; b.textContent = v ? "Cacher" : "Voir"; } });
