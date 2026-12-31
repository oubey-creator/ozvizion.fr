"use strict";
/* Page « Créer un compte ». */
{
const retour = new URLSearchParams(location.search).get("retour") === "commander";
if (session.cle) location.replace(retour ? "../commander/" : "../espace/");
$("f-compte").onsubmit = async e => {
  e.preventDefault();
  const v = i => $(i).value.trim(), f = [], faux = (i, t) => { $(i + "-e").textContent = t; f.push(i); }, b = $("c-go");
  for (const i of ["prenom", "nom", "entreprise", "tel", "email", "mdp"]) $(i + "-e").textContent = "";
  if (!v("prenom")) faux("prenom", "Indiquez votre prénom."); if (!v("nom")) faux("nom", "Indiquez votre nom."); if (!v("entreprise")) faux("entreprise", "Indiquez votre entreprise.");
  if (!telOk(v("tel"))) faux("tel", "Entrez un numéro français à 10 chiffres."); if (!mailOk(v("email"))) faux("email", "Vérifiez votre e-mail."); if ($("mdp").value.length < 8) faux("mdp", "8 caractères au moins.");
  if (f.length) return $(f[0]).focus();
  const net = t => t.replace(/["\\<>]/g, " ").trim(), qui = { email: v("email").toLowerCase(), prenom: net(v("prenom")), nom: net(v("nom")), entreprise: net(v("entreprise")), tel: telOk(v("tel")) };
  b.disabled = true; b.textContent = "Un instant"; $("c-e").textContent = "";
  try { const r = await serveur("compte", { ...qui, p: await empreinte(qui.email, $("mdp").value) }); session.ouvrir(r.k, qui); location.href = retour ? "../commander/" : "../espace/"; }
  catch (x) { $("c-e").innerHTML = esc(x.message) + (x.code === "existe" ? ' <a href="../espace/">Connectez-vous</a>.' : ""); b.disabled = false; b.textContent = "Créer mon compte"; }
};
}
