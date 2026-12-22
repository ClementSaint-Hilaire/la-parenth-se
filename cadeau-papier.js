/* ==========================================================================
   La Parenthèse — Carte cadeau : texture papier du verso
   Shader Figma « Paper texture » (shaders/paper-texture.js), exécuté par le
   moteur WebGPU de @figma/expressive-components (export « runtime », sans React),
   comme le ferait son composant <ShaderFill>.
   Sans WebGPU (ou en ouvrant le fichier hors serveur), le canvas est retiré :
   le verso garde la couleur unie du papier (#EFE5D7), définie en CSS.
   Le moteur et le shader ne sont téléchargés et lancés qu’une fois le verso
   préparé par cadeau.js, après le chargement : ils ne retardent pas la page.
   ========================================================================== */

// Réglages du shader dans la maquette Figma (nœud « image 6 » du verso)
const PARAMS = {
  perforationInset: 30,
  marginLineInset: 60,
  paperAgeSeed: 0,
  showGrid: false,
  perforationCount: 0,
  lineCount: 0,
  tearSeed: 0,
  perforationSize: 12,
  lineColor: { r: 0.14100000262260437, g: 0.7139999866485596, b: 0.8980000019073486, a: 1 },
  edgeRoughness: 0,
  marginLine: false,
  grainScale: 1.5,
  paperAge: 0,
  paperColor: { r: 0.9372549057006836, g: 0.8980392217636108, b: 0.843137264251709, a: 1 },
  grainIntensity: 0.3700000047683716,
  verticalLineCount: 0,
};

async function mountPaper() {
  const canvases = document.querySelectorAll("[data-paper-fill]");
  if (!canvases.length) return;
  try {
    const [runtime, shader] = await Promise.all([
      import("./vendor/figma-expressive-components-0.2.2.runtime.min.js"),
      import("./shaders/paper-texture.js"),
    ]);
    const paper = { setup: shader.setup, render: shader.render, manifest: shader.manifest, params: PARAMS };
    canvases.forEach((canvas) => mount(canvas, runtime, paper));
  } catch {
    canvases.forEach((canvas) => canvas.remove());
  }
}

// Monté quand cadeau.js prépare le verso (page posée, ou carte approchée)
if (document.querySelector(".is-back-ready")) mountPaper();
else document.addEventListener("gift:back-ready", mountPaper, { once: true });

async function mount(canvas, { acquireDevice, mountShaderRuntime }, paper) {
  let handle = null;
  const fallback = () => {
    handle?.cancel();
    canvas.remove();
  };

  try {
    const device = await acquireDevice();
    handle = mountShaderRuntime({ canvas, device, hasChildren: false, setError: fallback });
    if (!handle.ready) return fallback();
    handle.setShaders([paper]);
    handle.observe();
    canvas.classList.add("is-ready");
  } catch {
    fallback();
  }
}
