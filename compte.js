"use strict";
/* Page « Créer un compte » : le formulaire, puis le code reçu par e-mail. */
{
const retour = new URLSearchParams(location.search).get("retour") === "commander";
const suite = () => location.href = retour ? "../commander/" : "../espace/";
if (session.cle) location.replace(retour ? "../commander/" : "../espace/");
$("f-compte").onsubmit = async e => {
  e.preventDefault();
  const v = i => $(i).value.trim(), f = [], faux = (i, t) => { $(i + "-e").textContent = t; f.push(i); }, b = $("c-go");
  for (const i of ["prenom", "nom", "entreprise", "tel", "email", "mdp"]) $(i + "-e").textContent = "";
  if (!v("prenom")) faux("prenom", "Indiquez votre prénom."); if (!v("nom")) faux("nom", "Indiquez votre nom."); if (!v("entreprise")) faux("entreprise", "Indiquez votre entreprise.");
  if (!telOk(v("tel"))) faux("tel", "Entrez un numéro français à 10 chiffres."); if (!mailOk(v("email"))) faux("email", "Vérifiez votre e-mail."); if ($("mdp").value.length < 8) faux("mdp", "8 caractères au moins.");
  if (f.length) return $(f[0]).focus();
  const net = t => t.replace(/["\\<>]/g, " ").trim(), civ = document.querySelector("[name=civ]:checked")?.value === "Mme" ? "Mme" : "M.";
  const qui = { civ, email: v("email").toLowerCase(), prenom: net(v("prenom")), nom: net(v("nom")), entreprise: net(v("entreprise")), tel: telOk(v("tel")) };
  b.disabled = true; b.textContent = "Un instant"; $("c-e").textContent = "";
  try { await inscrire($("c-code"), qui, $("mdp").value, { avant: () => $("f-compte").hidden = true }); session.ouvrir(session.cle, qui); suite(); }
  catch (x) {
    $("f-compte").hidden = false; b.disabled = false; b.textContent = "Créer mon compte";
    if (x.retour) return $("email").focus();
    $("c-e").innerHTML = esc(x.message) + (x.connexion ? ' <a href="../espace/">Connectez-vous</a>.' : "");
  }
};
}
