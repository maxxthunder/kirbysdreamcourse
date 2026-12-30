// The films (moving pictures from docs/img/gif): each page puts one in a .filmbox with a hidden button.hold. The button shows once the
// film has loaded; it stops the film on its first picture and starts it again. For those who asked for less motion a film waits for it.
document.head.insertAdjacentHTML("beforeend", `<style>
.filmbox { position: relative; display: grid; }
.hold { position: absolute; right: 6px; bottom: 6px; width: 30px; height: 30px; padding: 0; border: 1px solid rgb(255 255 255 / .5); border-radius: 50%; background: rgb(0 0 0 / .7); cursor: pointer; display: grid; place-items: center; z-index: 1; }
.hold[hidden] { display: none; }
.hold::before { content: ""; width: 12px; height: 12px; background: #fff; clip-path: polygon(0 0, 35% 0, 35% 100%, 65% 100%, 65% 0, 100% 0, 100% 100%, 0 100%); }
.hold.off::before { clip-path: polygon(15% 0, 100% 50%, 15% 100%); }
.hold:focus-visible { outline: 3px solid #ffd84d; outline-offset: 2px; }
@media (max-width: 600px), (pointer: coarse) { .hold { width: 44px; height: 44px; right: 2px; bottom: 2px; } }
</style>`);
{
  const say = (b, on) => { b.classList.toggle("off", !on); b.title = on ? "Pause the film" : "Play the film"; b.setAttribute("aria-label", b.title); };
  const still = (i, b) => { const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext("2d").drawImage(i, 0, 0);
    const s = c.toDataURL(); i.dataset.film = i.src; i.src = s; say(b, false); };   // throws when the page is opened as a file: then there is no button
  document.addEventListener("load", e => { const i = e.target, b = i.tagName === "IMG" && !i.src.startsWith("data:") && i.closest(".filmbox")?.querySelector(".hold"); if (!b || !b.hidden) return;
    try { const c = document.createElement("canvas").getContext("2d"); c.drawImage(i, 0, 0); c.getImageData(0, 0, 1, 1); } catch (x) { return; }
    b.hidden = false; if (matchMedia("(prefers-reduced-motion: reduce)").matches) still(i, b); else say(b, true); }, true);
  document.addEventListener("click", e => { const b = e.target.closest(".hold"); if (!b) return; const i = b.closest(".filmbox").querySelector("img");
    if (i.dataset.film) { i.src = i.dataset.film; delete i.dataset.film; say(b, true); } else still(i, b); });
}
