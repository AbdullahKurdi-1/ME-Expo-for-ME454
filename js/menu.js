/* Shared site menu: a three-line button (top right) that opens a panel linking the story site and the game.
   Usage: <script src="js/menu.js" data-home="./" data-game="game/" data-dive="core-dive/" data-current="story" defer></script>
   Without data attributes (e.g. inside the offline game file) it links to the live site. */
(() => {
  const me = document.currentScript || {};
  const ds = me.dataset || {};
  const LIVE = "https://abdullahkurdi-1.github.io/ME-Expo-for-ME454/";
  const home = ds.home || LIVE, game = ds.game || LIVE + "game/", dive = ds.dive || LIVE + "core-dive/", current = ds.current || "game";

  const css = `
  .sm-btn{position:fixed;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));z-index:1000;width:46px;height:46px;
    display:grid;place-items:center;padding:0;border-radius:8px;border:1px solid #3c4367;background:rgba(15,19,48,.86);
    -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);cursor:pointer;touch-action:manipulation}
  .sm-btn i{display:block;width:20px;height:3px;background:#eef1ff;box-shadow:0 -7px 0 #ffc93c,0 7px 0 #3cc8ff;transition:transform .2s}
  .sm-btn:focus-visible,.sm-panel a:focus-visible,.sm-close:focus-visible{outline:3px solid #ffc93c;outline-offset:2px}
  .sm-shade{position:fixed;inset:0;z-index:1001;background:rgba(7,10,36,.6);opacity:0;pointer-events:none;transition:opacity .2s}
  .sm-panel{position:fixed;top:0;right:0;bottom:0;z-index:1002;width:min(380px,92vw);overflow-y:auto;
    padding:calc(18px + env(safe-area-inset-top)) 18px calc(18px + env(safe-area-inset-bottom));
    background:#151a3f;border-left:1px solid #3c4367;transform:translateX(105%);transition:transform .25s cubic-bezier(.2,.8,.2,1);
    font:16px/1.4 Archivo,system-ui,sans-serif;color:#eef1ff}
  .sm-open .sm-shade{opacity:1;pointer-events:auto}.sm-open .sm-panel{transform:none}
  .sm-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;font:700 12px "JetBrains Mono",JetBrains,monospace;color:#a3abd0;letter-spacing:.06em}
  .sm-close{width:44px;height:44px;border-radius:8px;border:1px solid #3c4367;background:#10142e;color:#eef1ff;font:700 22px/1 Archivo,sans-serif;cursor:pointer}
  .sm-panel a{display:block;text-decoration:none;color:inherit;margin-bottom:12px;border-radius:10px;overflow:hidden;border:1px solid #3c4367;background:#10142e}
  .sm-art{height:96px;position:relative;overflow:hidden}
  .sm-story .sm-art{background:linear-gradient(#2b2a63,#7a3f6e 55%,#f08a4b 80%,#3a2a55 81%)}
  .sm-story .sm-art::after{content:"";position:absolute;left:58%;top:44%;width:44px;height:44px;border-radius:50%;background:#ffc93c;box-shadow:0 0 30px #ffc93c88}
  .sm-game .sm-art{background:#0f1330 repeating-linear-gradient(90deg,transparent 0 23px,#a3abd014 23px 24px),#0f1330}
  .sm-game .sm-art::before{content:"";position:absolute;left:14px;right:14px;bottom:14px;height:44px;
    background:linear-gradient(90deg,#8f86ff 0 46%,#ff8f3c 46% 70%,#3cc8ff 70% 82%,#b9c3ef 82%);clip-path:polygon(0 60%,15% 30%,35% 10%,55% 5%,75% 25%,90% 45%,100% 55%,100% 100%,0 100%)}
  .sm-dive .sm-art{background:radial-gradient(circle at 50% 120%,#7fe6ff 0,#2f7dff 30%,#0b1030 62%),#0b1030}
  .sm-dive .sm-art::before{content:"";position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border-radius:50%;
    background:radial-gradient(circle at 35% 35%,#ffd0c8,#ff5b6e 55%,#8a1730);box-shadow:-12px 6px 0 -4px #9fb2e0,12px -4px 0 -3px #9fb2e0,0 0 24px #ffc93c88}
  .sm-dive .sm-art::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(180deg,transparent 0 22px,#ffffff10 22px 24px)}
  .sm-dive b{color:#ff8f3c}
  .sm-body{padding:12px 14px 14px}
  .sm-body b{display:block;font-size:20px;font-weight:900;letter-spacing:-.02em}
  .sm-body span{display:block;color:#a3abd0;font-size:14px;margin-top:2px}
  .sm-body em{display:inline-block;margin-top:8px;font:700 11px "JetBrains Mono",JetBrains,monospace;font-style:normal;color:#10132c;background:#ffc93c;border-radius:3px;padding:2px 6px}
  .sm-story b{color:#ffc93c}.sm-game b{color:#3cc8ff}
  .sm-panel a[aria-current] {border-color:#eef1ff66}
  .sm-foot{margin-top:6px;font:11px "JetBrains Mono",JetBrains,monospace;color:#a3abd0}
  @media (prefers-reduced-motion:reduce){.sm-panel,.sm-shade{transition:none}}`;

  const tile = (key, href, title, text, art) =>
    `<a class="sm-${key}" href="${href}"${current === key ? ' aria-current="page"' : ""}><div class="sm-art" aria-hidden="true"></div>` +
    `<div class="sm-body"><b>${title}</b><span>${text}</span>${current === key ? "<em>YOU ARE HERE</em>" : ""}</div></a>`;

  function mount() {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
    const root = document.createElement("div");
    root.className = "sm-root";
    root.innerHTML =
      '<button class="sm-btn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="sm-panel"><i></i></button>' +
      '<div class="sm-shade"></div>' +
      '<nav class="sm-panel" id="sm-panel" aria-label="Site menu" aria-hidden="true">' +
      '<div class="sm-head"><span>ME 454 · GROUP 2</span><button class="sm-close" type="button" aria-label="Close menu">×</button></div>' +
      tile("story", home, "The Sun Sets. The Grid Can't.", "Our interactive story: the problem, the plan and the night test.") +
      tile("game", game, "Night Shift: the game", "Build Saudi Arabia's clean grid and keep the lights on after sunset.") +
      tile("dive", dive, "Core Dive: nuclear trivia", "Rare answers take you deeper, from the containment wall to the uranium nucleus.") +
      '<p class="sm-foot">ME EXPO 2026</p></nav>';
    document.body.append(root);
    const btn = root.querySelector(".sm-btn"), panel = root.querySelector(".sm-panel");
    const set = (open) => {
      root.classList.toggle("sm-open", open);
      btn.setAttribute("aria-expanded", open);
      panel.setAttribute("aria-hidden", !open);
      panel.inert = !open;
      if (open) panel.querySelector("a").focus({ preventScroll: true }); else btn.focus({ preventScroll: true });
    };
    panel.inert = true;
    btn.addEventListener("click", () => set(true));
    root.querySelector(".sm-close").addEventListener("click", () => set(false));
    root.querySelector(".sm-shade").addEventListener("click", () => set(false));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("sm-open")) set(false); });
    for (const a of panel.querySelectorAll("a[aria-current]")) a.addEventListener("click", (e) => { e.preventDefault(); set(false); });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", mount) : mount();
})();
