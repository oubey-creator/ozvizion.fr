"use strict";
/* Accueil : anciens liens, démonstration du suivi en direct, vidéo. */
{
if (/^#espace/.test(location.hash)) location.replace("espace/#" + location.hash.replace(/^#espace-?/, ""));
/* ---- le suivi en direct, en petit ---- */
const mini = $("mini"), G = [["Martine D.", "28000", "fioul"], ["Gérard P.", "35500", "gaz"], ["Sylvie R.", "60200", "gaz"], ["Alain B.", "71100", "fioul"], ["Nadia K.", "44300", "gaz"], ["Patrick L.", "14200", "fioul"], ["Chantal M.", "37300", "gaz"], ["Didier F.", "49100", "fioul"]];
if (mini) {
  let n = 3, t = 0;
  const rang = (g, neuf) => `<div class="lead${neuf ? " neuf" : ""}"><div><b>${g[0]}</b><small>${g[1]}, chauffage ${g[2]}</small></div><span class="btn s">Appeler</span></div>`;
  const rend = neuf => { mini.innerHTML = `<div class="mini-t"><b>${n} sur 20 leads</b><span class="vif">En direct</span></div><div class="jauge"><i style="width:${n * 5}%"></i></div>` + [0, 1, 2].map(i => rang(G[(n - 1 - i + 80) % 8], neuf && !i)).join("") + "<small>Exemple avec des personnes inventées.</small>"; };
  rend();
  if (!calme && window.IntersectionObserver) new IntersectionObserver(e => { clearInterval(t); if (e[0].isIntersecting) t = setInterval(() => { n = n >= 12 ? 3 : n + 1; rend(n > 3); }, 2800); }).observe(mini);
}
/* ---- la vidéo : une voix, des scènes qui suivent ---- */
const L = $("lecteur");
if (L) {
  const son = L.querySelector("audio"), scenes = [...L.querySelectorAll(".scene")], dit = L.querySelector(".dit-b span"), fil = L.querySelector(".fil-v i"), T = JSON.parse(L.dataset.t);
  const place = () => {
    const t = son.currentTime, i = Math.max(0, T.findLastIndex(x => t >= x[0]));
    scenes.forEach(s => s.classList.toggle("ici", +s.dataset.s === T[i][1]));
    L.querySelectorAll("[data-a]").forEach(e => e.classList.toggle("dit", t >= +e.dataset.a));
    dit.textContent = T[i][2]; dit.parentNode.hidden = !T[i][2]; fil.style.width = (son.duration ? t / son.duration * 100 : 0) + "%";
  };
  let boucle = 0; const tourne = () => { place(); boucle = requestAnimationFrame(tourne); };
  L.querySelector(".joue").onclick = () => son.paused ? son.play() : son.pause();
  son.onplay = () => { L.classList.add("lit"); L.querySelector(".joue").setAttribute("aria-label", "Mettre la vidéo en pause"); tourne(); };
  son.onpause = () => { L.classList.remove("lit"); L.querySelector(".joue").setAttribute("aria-label", "Lire la vidéo"); cancelAnimationFrame(boucle); };
  son.onended = () => { son.currentTime = 0; place(); };
  L.querySelector(".fil-v").onclick = e => { const r = e.currentTarget.getBoundingClientRect(); if (son.duration) { son.currentTime = (e.clientX - r.left) / r.width * son.duration; place(); } };
  place();
}
}
