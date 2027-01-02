"use strict";
/* La page /commander/ : les informations du client, puis le paiement sur Shopify (Apple Pay ou carte). */
{
const Q = new URLSearchParams(location.search), F = $("p"), CH = ["prenom", "nom", "entreprise", "siret", "email", "tel"], C = { type: "carre", zone: "france", nb: 20 };
try { const s = JSON.parse(garde.lire("ml-panier") || "{}"); for (const k in C) if (typeof s[k] === typeof C[k]) C[k] = s[k]; } catch {}
if (!TYPES[C.type]) C.type = "carre"; if (!ZONES[C.zone]) C.zone = "france"; if (!(C.nb >= MINI && C.nb <= 2000)) C.nb = 20;
const p = prixLead(C.zone, C.nb, C.type), pn = prixNormal(C.zone, C.nb, C.type), total = p * C.nb;
$("r").innerHTML = `<div class="lot"><img src="../o-${C.type}.webp" width="110" height="110" alt=""><div><b>${C.nb} leads PAC ${TYPES[C.type]}</b><small>${ZONES[C.zone]}</small></div></div>
  <dl><div><dt>${C.nb} × ${euro(pn)}</dt><dd>${euro(pn * C.nb)}</dd></div>${pn > p ? `<div class="moins"><dt>Promo 2027</dt><dd>−${euro((pn - p) * C.nb)}</dd></div>` : ""}<div><dt>TVA</dt><dd>Non applicable</dd></div></dl><p class="total"><span>Total</span><b>${euro(total)}</b></p><p class="aidec"><a href="../#commande">Modifier mon pack</a></p>`;
/* ce qu'on sait déjà est rempli ; le client vérifie */
let su = {}; try { su = JSON.parse(garde.lire("ml-infos") || "{}") || {}; } catch {} const moi = { ...su, ...Object.fromEntries(Object.entries(session.compte).filter(x => x[1])) };
CH.forEach(k => { $(k).value = moi[k] || su[k] || ""; }); F.querySelectorAll("[name=civ]").forEach(i => i.checked = i.value === (moi.civ === "Mme" ? "Mme" : "M."));
const siretOk = v => { const d = v.replace(/\D/g, ""); if (d.length !== 14) return ""; let s = 0; for (let i = 0; i < 14; i++) { let x = +d[i] * (i % 2 ? 1 : 2); s += x > 9 ? x - 9 : x; } return s % 10 === 0 || d.startsWith("356000000") ? d : ""; };
const REGLES = { prenom: v => v ? "" : "Votre prénom.", nom: v => v ? "" : "Votre nom.", entreprise: v => v ? "" : "Le nom de votre entreprise.", siret: v => siretOk(v) ? "" : "Un SIRET a 14 chiffres. Vérifiez le vôtre.", email: v => mailOk(v) ? "" : "Vérifiez votre e-mail.", tel: v => telOk(v) ? "" : "Un numéro français à 10 chiffres." };
const val = k => $(k).value.trim(), juge = k => { const m = REGLES[k](val(k)); $(k + "-e").textContent = m; $(k).closest(".ch").classList.toggle("mal", !!m); $(k).setAttribute("aria-invalid", !!m); return !m; };
const b = $("payer"), texte = `Payer ${euro(total)}`; b.textContent = texte;
CH.forEach(k => { $(k).addEventListener("blur", () => { if (val(k)) juge(k); }); $(k).addEventListener("input", () => { if ($(k + "-e").textContent) juge(k); }); });
$("siret").addEventListener("blur", () => { const d = siretOk(val("siret")); if (d) $("siret").value = d.replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, "$1 $2 $3 $4"); });
function infos() { return { civ: F.querySelector("[name=civ]:checked").value, prenom: val("prenom"), nom: val("nom"), entreprise: val("entreprise"), siret: siretOk(val("siret")), email: val("email").toLowerCase(), tel: telOk(val("tel")) }; }
/* le panier Shopify de ce pack, avec les informations déjà remplies */
function adresse(i) {
  const u = new URL(`https://${BOUTIQUE}/cart/${VARIANTES[C.type][C.zone][palier(C.nb)]}:${C.nb}`), s = (k, v) => v && u.searchParams.set(k, v);
  s("checkout[email]", i.email); for (const [k, v] of [["first_name", i.prenom], ["last_name", i.nom], ["company", i.entreprise], ["phone", i.tel], ["country", "FR"]]) { s(`checkout[billing_address][${k}]`, v); s(`checkout[shipping_address][${k}]`, v); }
  for (const [k, v] of [["Civilite", i.civ], ["Prenom", i.prenom], ["Nom", i.nom], ["Entreprise", i.entreprise], ["SIRET", i.siret], ["Telephone", i.tel], ["Source", (Q.get("source") || "").slice(0, 60)]]) s(`attributes[${k}]`, v);
  return u.href;
}
/* La boutique encaisse-t-elle ? Shopify répond « locked » tant qu'elle est fermée au public. Sans réponse, on tente le paiement. */
async function ouverte() {
  try {
    const r = await fetch(`https://${BOUTIQUE}/api/2026-10/graphql.json`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: "{shop{paymentSettings{acceptedCardBrands}}}" }), signal: AbortSignal.timeout(4000) }), j = await r.json();
    return j.errors ? !/locked/i.test(JSON.stringify(j.errors)) : j.data.shop.paymentSettings.acceptedCardBrands.length > 0;
  } catch { return true; }
}
F.onsubmit = async e => {
  e.preventDefault(); const mal = CH.filter(k => !juge(k)); if (mal.length) { $(mal[0]).focus(); $(mal[0]).scrollIntoView({ block: "center" }); return; }
  const i = infos(), url = adresse(i); garde.ecrire("ml-infos", JSON.stringify(i)); b.dataset.url = url; $("ferme").hidden = true;
  if (DEMO) return info("Démonstration : sur ozvizion.fr, la page de paiement s'ouvre ici.");
  b.disabled = true; b.textContent = "Ouverture du paiement";
  if (await ouverte()) return void (location.href = url);
  b.disabled = false; b.textContent = texte; $("ferme").hidden = false; $("ferme").scrollIntoView({ block: "center" });
};
addEventListener("pageshow", () => { b.disabled = false; b.textContent = texte; });
}
