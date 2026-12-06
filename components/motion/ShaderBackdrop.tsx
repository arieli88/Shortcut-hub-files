"use client";
import { useEffect, useRef } from "react";
import { useMotionTier } from "./useMotionTier";

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
// Slow flowing blend of 3 brand colors with soft value noise. highp: the sin-hash breaks into visible blocks at mediump.
const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r;uniform float t;uniform vec3 c1,c2,c3;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 u=gl_FragCoord.xy/r;float a=n(u*3.+t*.05)+.5*n(u*6.-t*.08);
vec3 col=mix(c1,c2,smoothstep(.3,1.,a));col=mix(col,c3,smoothstep(.8,1.4,a+u.y*.3));
gl_FragColor=vec4(col,1.);}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/**
 * Lightweight WebGL background (no three.js). Renders at half resolution, pauses offscreen.
 * Static tier or no WebGL: CSS gradient of the same colors.
 */
export function ShaderBackdrop({ colors, className = "absolute inset-0" }: { colors: [string, string, string]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const tier = useMotionTier();

  useEffect(() => {
    if (tier === "static") return;
    const cv = ref.current!;
    const gl = cv.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return; // keep CSS fallback
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    colors.forEach((c, i) => gl.uniform3fv(u(`c${i + 1}`), rgb(c)));

    const scale = tier === "full" ? 0.5 : 0.25; // render below CSS size; blur hides it
    const resize = () => {
      cv.width = Math.max(1, cv.clientWidth * scale);
      cv.height = Math.max(1, cv.clientHeight * scale);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(u("r"), cv.width, cv.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);

    // Exactly one loop, only while on screen; the observer is the only thing that starts it.
    let raf = 0, visible = false, alive = true;
    const t0 = performance.now();
    const frame = (now: number) => {
      if (!alive || !visible) return void (raf = 0);
      gl.uniform1f(u("t"), (now - t0) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    });
    io.observe(cv);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      gl.deleteProgram(prog);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier, colors.join()]); // join: an inline array literal must not restart the effect every render

  return (
    // contain + absolute canvas: an inline canvas (300x150 before first resize, plus baseline gap) caused CLS. Validated.
    <div className={className} aria-hidden style={{ background: `linear-gradient(135deg, ${colors.join(", ")})`, contain: "strict" }}>
      {tier !== "static" && <canvas ref={ref} className="absolute inset-0 block h-full w-full" />}
    </div>
  );
}
