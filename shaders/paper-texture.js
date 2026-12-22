// Shader « Paper texture » exporté de Figma (fond du verso de la carte cadeau).
// Module conservé tel quel : seules les annotations TypeScript ont été retirées
// (lib/custom-effects/CodeComponentId_a858db8fe7744da907515d2a5bf7a7d15ce598a0_3812.ts).
// Exécuté par vendor/figma-expressive-components-0.2.2.runtime.min.js, voir cadeau-papier.js.

// Property metadata is only used in Figma Design, so this is a no-op.
function defineProperties(
  _component,
  _properties,
) {}

export default function Effect() { }
export function setup(device, frame) {
    var wgsl = `
diagnostic(off,derivative_uniformity);
struct Uniforms {
  frameData: vec4f,
  inputDimsData: vec4f,
  edgeRoughness: vec4f,
  tearSeed: vec4f,
  paperAge: vec4f,
  grainIntensity: vec4f,
  grainScale: vec4f,
  lineCount: vec4f,
  lineColor: vec4f,
  perforationCount: vec4f,
  perforationSize: vec4f,
  perforationInset: vec4f,
  paperColor: vec4f,
  marginLineData: vec4f,
  gridData: vec4f,
  paperAgeSeed: vec4f,
};
@group(0) @binding(0) var<uniform> u: Uniforms;

struct VsIn {
  @location(0) pos: vec2f,
  @location(1) uv: vec2f,
};
struct VsOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

fn hash21(p: vec2f) -> f32 {
  var p3 = fract(vec3f(p.x, p.y, p.x) * 0.1031);
  p3 += dot(p3, vec3f(p3.y + 33.33, p3.z + 33.33, p3.x + 33.33));
  return fract((p3.x + p3.y) * p3.z);
}

fn hash11(p: f32) -> f32 {
  var p2 = fract(p * 0.1031);
  p2 *= p2 + 33.33;
  p2 *= p2 + p2;
  return fract(p2);
}

fn noise2d(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let sm = f * f * (3.0 - 2.0 * f);
  let a = hash21(i);
  let b = hash21(i + vec2f(1.0, 0.0));
  let c = hash21(i + vec2f(0.0, 1.0));
  let d = hash21(i + vec2f(1.0, 1.0));
  return mix(mix(a, b, sm.x), mix(c, d, sm.x), sm.y);
}

fn filteredNoise2d(p: vec2f) -> f32 {
  let dx = dpdx(p);
  let dy = dpdy(p);
  let footprint = max(length(dx), length(dy));
  let center = noise2d(p);
  let averaged = (
    noise2d(p + dx * 0.25 + dy * 0.25) +
    noise2d(p + dx * 0.25 - dy * 0.25) +
    noise2d(p - dx * 0.25 + dy * 0.25) +
    noise2d(p - dx * 0.25 - dy * 0.25)
  ) * 0.25;
  let integrated = mix(center, averaged, smoothstep(0.35, 1.0, footprint));
  let detail = 1.0 - smoothstep(0.7, 2.0, footprint);
  return mix(0.5, integrated, detail);
}

fn fbm(p: vec2f) -> f32 {
  var val = 0.0;
  var amp = 0.5;
  var pos = p;
  for (var i = 0; i < 5; i++) {
    val += amp * noise2d(pos);
    pos *= 2.0;
    amp *= 0.5;
  }
  return val;
}

fn tearEdge(t: f32, sd: f32) -> f32 {
  let s = sd + 1.0;
  return fbm(vec2f(t * 8.0, s * 137.0)) * 2.0 - 1.0;
}

@vertex fn vs_main(in: VsIn) -> VsOut {
  var out: VsOut;
  out.position = vec4f(in.pos, 0.0, 1.0);
  out.uv = in.uv;
  return out;
}

@fragment fn fs_main(@location(0) outputUv_in: vec2f) -> @location(0) vec4f {
  let time = u.frameData.x;
  let outputUv = outputUv_in;
  let dims = max(u.frameData.yz, vec2f(1.0));
  let inputDims = max(u.inputDimsData.xy, vec2f(1.0));
  let inputTexel = vec2f(1.0) / inputDims;
  let uv = outputUv;
  let texel = inputTexel;
  let aspect = inputDims.x / max(inputDims.y, 1.0);
  let edgeRoughness = u.edgeRoughness.x;
  let tearSeed = u.tearSeed.x;
  let paperAge = u.paperAge.x;
  let grainIntensity = u.grainIntensity.x;
  let grainScale = u.grainScale.x;
  let lineCount = u.lineCount.x;
  let lineColor = u.lineColor;
  let perforationCount = u.perforationCount.x;
  let perforationSize = u.perforationSize.x;
  let perforationInset = u.perforationInset.x;
  let paperColor = u.paperColor;
  let marginLineEnabled = u.marginLineData.x;
  let marginLineInset = u.marginLineData.y;
  let showGrid = u.gridData.x;
  let verticalLineCount = u.gridData.y;
  let paperAgeSeed = u.paperAgeSeed.x;
  let p = uv * dims;

  // --- Base paper color ---
  var col = vec3f(paperColor.r, paperColor.g, paperColor.b);
  var alpha = 1.0;

  // --- Grain ---
  let gs = max(grainScale, 0.5);
  let grainP = p / gs;
  let grain = (filteredNoise2d(grainP * 0.5) - 0.5) * 2.0;
  let grain2 = (filteredNoise2d(grainP * 1.3 + vec2f(100.0, 200.0)) - 0.5) * 2.0;
  let grainVal = (grain * 0.7 + grain2 * 0.3) * grainIntensity * 0.15;
  col = vec3f(col.r + grainVal, col.g + grainVal, col.b + grainVal);

  // --- Aging ---
  if (paperAge > 0.0) {
    let age = paperAge;
    // Yellowing
    let yellow = vec3f(0.85, 0.75, 0.55);
    col = mix(col, yellow * col, age * 0.6);

    // Brown dirt splotches - multiple layers at different scales
    let seedOff = vec2f(paperAgeSeed * 7.31, paperAgeSeed * 13.17);
    let dirt1 = fbm(uv * 6.0 + vec2f(50.0, 80.0) + seedOff);
    let dirt2 = fbm(uv * 3.0 + vec2f(120.0, 45.0) + seedOff);
    let dirt3 = fbm(uv * 10.0 + vec2f(33.0, 77.0) + seedOff);
    let dirt4 = fbm(uv * 4.5 + vec2f(200.0, 150.0) + seedOff);
    let dirt5 = fbm(uv * 8.0 + vec2f(88.0, 22.0) + seedOff);

    // Large coffee-stain-like patches
    let stainMask1 = smoothstep(0.50, 0.65, dirt1) * age;
    let brownStain1 = vec3f(0.65, 0.50, 0.30);
    col = mix(col, brownStain1, stainMask1 * 0.35);

    // Medium smudges
    let stainMask2 = smoothstep(0.52, 0.68, dirt2) * age;
    let brownStain2 = vec3f(0.72, 0.55, 0.35);
    col = mix(col, brownStain2, stainMask2 * 0.30);

    // Fine grime specks
    let stainMask3 = smoothstep(0.55, 0.72, dirt3) * age;
    let brownStain3 = vec3f(0.60, 0.45, 0.28);
    col = mix(col, brownStain3, stainMask3 * 0.25);

    // Fingerprint-like smudges (elongated)
    let stainMask4 = smoothstep(0.48, 0.62, dirt4) * age;
    let brownStain4 = vec3f(0.70, 0.58, 0.38);
    col = mix(col, brownStain4, stainMask4 * 0.20);

    // Scattered small dark spots
    let stainMask5 = smoothstep(0.60, 0.75, dirt5) * age;
    let brownStain5 = vec3f(0.55, 0.42, 0.25);
    col = mix(col, brownStain5, stainMask5 * 0.22);

    // Foxing spots (more prominent)
    let foxNoise = fbm(uv * 4.0 + vec2f(20.0, 60.0) + seedOff);
    let fox = smoothstep(0.60, 0.68, foxNoise) * age;
    col = mix(col, vec3f(0.60, 0.48, 0.30), fox * 0.35);
  }

  // --- Ruled lines (horizontal) ---
  if (lineCount > 0.0) {
    let lc = floor(lineCount);
    let topMargin = 0.08;
    let botMargin = 0.05;
    let usable = 1.0 - topMargin - botMargin;
    let spacing = usable / (lc + 1.0);
    for (var li = 0; li < 100; li++) {
      if (f32(li) >= lc) { break; }
      let lineY = topMargin + spacing * (f32(li) + 1.0);
      let linePx = abs(uv.y - lineY) * dims.y;
      let lineAlpha = 1.0 - smoothstep(0.0, 1.2, linePx);
      col = mix(col, vec3f(lineColor.r, lineColor.g, lineColor.b), lineAlpha * lineColor.a * 0.7);
    }
  }

  // --- Grid (vertical lines) ---
  if (showGrid > 0.5 && verticalLineCount > 0.0) {
    let vlc = floor(verticalLineCount);
    let leftMargin = 0.08;
    let rightMargin = 0.05;
    let usableW = 1.0 - leftMargin - rightMargin;
    let spacingW = usableW / (vlc + 1.0);
    for (var vi = 0; vi < 100; vi++) {
      if (f32(vi) >= vlc) { break; }
      let lineX = leftMargin + spacingW * (f32(vi) + 1.0);
      let linePxV = abs(uv.x - lineX) * dims.x;
      let lineAlphaV = 1.0 - smoothstep(0.0, 1.2, linePxV);
      col = mix(col, vec3f(lineColor.r, lineColor.g, lineColor.b), lineAlphaV * lineColor.a * 0.7);
    }
  }

  // --- Margin line ---
  if (marginLineEnabled > 0.5) {
    let marginX = marginLineInset / dims.x;
    let marginPx = abs(uv.x - marginX) * dims.x;
    let marginAlpha = 1.0 - smoothstep(0.0, 1.5, marginPx);
    let marginCol = vec3f(1.0, 0.2, 0.2);
    col = mix(col, marginCol, marginAlpha * 0.5);
  }

  // --- Perforations ---
  if (perforationCount > 0.0) {
    let pc = floor(perforationCount);
    let perfR = perforationSize * 0.5;
    let marginX = perforationInset;
    let topM = 0.1 * dims.y;
    let botM = 0.1 * dims.y;
    let usableH = dims.y - topM - botM;
    let spacingH = select(usableH, usableH / (pc - 1.0), pc > 1.0);
    for (var pi = 0; pi < 15; pi++) {
      if (f32(pi) >= pc) { break; }
      var holeY: f32;
      if (pc <= 1.0) {
        holeY = dims.y * 0.5;
      } else {
        holeY = topM + spacingH * f32(pi);
      }
      let dp = p - vec2f(marginX, holeY);
      let dist = length(dp);
      if (dist < perfR + 1.0) {
        let holeMask = smoothstep(perfR - 1.0, perfR + 1.0, dist);
        alpha *= holeMask;
      }
    }
  }

  // --- Torn edges ---
  if (edgeRoughness > 0.0) {
    let sd = tearSeed;
    let t = edgeRoughness / 10.0;
    let freq = mix(8.0, 1.5, t);
    let tAmp = min(t, 0.2);
    let amp = tAmp * 0.15 + tAmp * tAmp * 0.25;
    let tearL = tearEdge(uv.y * freq, sd) * amp;
    let tearR = tearEdge(uv.y * freq, sd + 10.0) * amp;
    let tearT = tearEdge(uv.x * freq, sd + 20.0) * amp;
    let tearB = tearEdge(uv.x * freq, sd + 30.0) * amp;
    let marginL = 0.0 + tearL;
    let marginR = 1.0 + tearR;
    let marginT = 0.0 + tearT;
    let marginB = 1.0 + tearB;
    let edgeSmooth = 2.0 / min(dims.x, dims.y);
    let aL = smoothstep(marginL, marginL + edgeSmooth, uv.x);
    let aR = smoothstep(marginR, marginR - edgeSmooth, uv.x);
    let aT = smoothstep(marginT, marginT + edgeSmooth, uv.y);
    let aB = smoothstep(marginB, marginB - edgeSmooth, uv.y);
    alpha *= aL * aR * aT * aB;
  }

  // Straight alpha for fill
  col = clamp(col, vec3f(0.0), vec3f(1.0));
  return vec4f(col, alpha);
}
`;
    frame.state.module = device.createShaderModule({ code: wgsl });
    frame.state.pipeline = null;
    frame.state.pipelineFormat = null;
    frame.state.quad = device.createBuffer({
        size: 6 * 4 * 4,
        usage: GPUBufferUsage.VERTEX,
        mappedAtCreation: true,
    });
    new Float32Array(frame.state.quad.getMappedRange()).set([
        -1, -1, 0, 1,
        1, -1, 1, 1,
        -1, 1, 0, 0,
        -1, 1, 0, 0,
        1, -1, 1, 1,
        1, 1, 1, 0,
    ]);
    frame.state.quad.unmap();
    frame.state.uniformBuf = device.createBuffer({
        size: 256,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
}
export function render(device, frame) {
    var params = frame.params || {};
    function finiteNumber(value, fallback) {
        var num = Number(value);
        return Number.isFinite(num) ? num : fallback;
    }
    function numberParam(name, fallback) {
        return finiteNumber(params[name], fallback);
    }
    function boolParam(name, fallback) {
        if (typeof params[name] === 'boolean')
            return params[name] ? 1 : 0;
        return fallback ? 1 : 0;
    }
    function colorParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.r, fallback[0]),
            finiteNumber(value.g, fallback[1]),
            finiteNumber(value.b, fallback[2]),
            finiteNumber(value.a, fallback[3]),
        ];
    }
    var output = frame.output || {};
    var width = Math.max(1, finiteNumber(output.width, 1));
    var height = Math.max(1, finiteNumber(output.height, 1));
    var time = 0;
    var inputWidth = width;
    var inputHeight = height;
    device.queue.writeBuffer(frame.state.uniformBuf, 0, new Float32Array([
        time, width, height, 0,
        inputWidth, inputHeight, 0, 0,
        numberParam("edgeRoughness", 0), 0, 0, 0,
        numberParam("tearSeed", 0), 0, 0, 0,
        numberParam("paperAge", 0), 0, 0, 0,
        numberParam("grainIntensity", 0.15), 0, 0, 0,
        numberParam("grainScale", 1), 0, 0, 0,
        numberParam("lineCount", 0), 0, 0, 0,
        ...colorParam("lineColor", [0.141, 0.714, 0.898, 1]),
        numberParam("perforationCount", 0), 0, 0, 0,
        numberParam("perforationSize", 12), 0, 0, 0,
        numberParam("perforationInset", 30), 0, 0, 0,
        ...colorParam("paperColor", [1, 1, 1, 1]),
        boolParam("marginLine", false), numberParam("marginLineInset", 60), 0, 0,
        boolParam("showGrid", false), numberParam("verticalLineCount", 0), 0, 0,
        numberParam("paperAgeSeed", 0), 0, 0, 0,
    ]));
    var outputFormat = frame.output.format;
    if (frame.state.pipeline == null || frame.state.pipelineFormat !== outputFormat) {
        frame.state.pipeline = device.createRenderPipeline({
            layout: 'auto',
            vertex: {
                module: frame.state.module,
                entryPoint: 'vs_main',
                buffers: [{
                        arrayStride: 16,
                        attributes: [
                            { shaderLocation: 0, format: 'float32x2', offset: 0 },
                            { shaderLocation: 1, format: 'float32x2', offset: 8 },
                        ],
                    }],
            },
            fragment: {
                module: frame.state.module,
                entryPoint: 'fs_main',
                targets: [{ format: outputFormat }],
            },
            primitive: { topology: 'triangle-list' },
        });
        frame.state.pipelineFormat = outputFormat;
    }
    var bindGroup = device.createBindGroup({
        layout: frame.state.pipeline.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: frame.state.uniformBuf } },
        ],
    });
    var encoder = device.createCommandEncoder();
    var pass = encoder.beginRenderPass({
        colorAttachments: [{
                view: frame.output.createView(),
                loadOp: 'clear',
                clearValue: { r: 0, g: 0, b: 0, a: 0 },
                storeOp: 'store',
            }],
    });
    pass.setPipeline(frame.state.pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.setVertexBuffer(0, frame.state.quad);
    pass.draw(6);
    pass.end();
    device.queue.submit([encoder.finish()]);
}
defineProperties(Effect, {
    "infoSection": {
        type: "section",
        label: "Best on shapes ≥ 500 × 500 px",
    },
    "edgeRoughness": {
        type: "number",
        label: "Edge roughness",
        defaultValue: 0,
        control: "slider",
        min: 0,
        max: 10,
        step: 0.1,
    },
    "tearSeed": {
        type: "number",
        label: "Tear seed",
        defaultValue: 0,
        control: "slider",
        min: 0,
        max: 100,
        step: 1,
    },
    "paperAge": {
        type: "number",
        label: "Paper age",
        defaultValue: 0,
        control: "slider",
        min: 0,
        max: 1,
        step: 0.01,
    },
    "paperAgeSeed": {
        type: "number",
        label: "Paper age seed",
        defaultValue: 0,
        control: "slider",
        min: 0,
        max: 100,
        step: 1,
    },
    "grainIntensity": {
        type: "number",
        label: "Grain intensity",
        defaultValue: 0.15,
        control: "slider",
        min: 0,
        max: 1,
        step: 0.01,
    },
    "grainScale": {
        type: "number",
        label: "Grain scale",
        defaultValue: 1,
        control: "slider",
        min: 0.5,
        max: 5,
        step: 0.1,
    },
    "lineCount": {
        type: "number",
        label: "Line count",
        defaultValue: 0,
        control: "slider",
        min: 0,
        max: 100,
        step: 1,
    },
    "lineColor": {
        type: "color",
        label: "Line color",
        defaultValue: { "r": 0.141, "g": 0.714, "b": 0.898, "a": 1 },
    },
    "showGrid": {
        type: "boolean",
        label: "Grid",
        defaultValue: false,
    },
    "verticalLineCount": {
        type: "number",
        label: "Vertical lines",
        defaultValue: 0,
        control: "slider",
        min: 0,
        max: 100,
        step: 1,
    },
    "marginLine": {
        type: "boolean",
        label: "Margin line",
        defaultValue: false,
    },
    "marginLineInset": {
        type: "number",
        label: "Margin line inset",
        defaultValue: 60,
        control: "slider",
        min: 0,
        max: 200,
        step: 1,
        unit: "px",
    },
    "perforationCount": {
        type: "number",
        label: "Perforation count",
        defaultValue: 0,
        control: "slider",
        min: 0,
        max: 15,
        step: 1,
    },
    "perforationSize": {
        type: "number",
        label: "Perforation size",
        defaultValue: 12,
        control: "slider",
        min: 5,
        max: 100,
        step: 1,
    },
    "perforationInset": {
        type: "number",
        label: "Perforation inset",
        defaultValue: 30,
        control: "slider",
        min: 0,
        max: 100,
        step: 1,
        unit: "px",
    },
    "paperColor": {
        type: "color",
        label: "Paper color",
        defaultValue: { "r": 1, "g": 1, "b": 1, "a": 1 },
    },
});

export const manifest = {
  "version": 2,
  "name": "Paper texture",
  "isAnimated": false,
  "usesMouse": false
}
