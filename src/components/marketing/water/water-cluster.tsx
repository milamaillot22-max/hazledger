"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import poster from "@/assets/images/water-cluster.webp";
import { cn } from "@/lib/utils";

import { WATER_FRAG, WATER_VERT } from "./shader";

/**
 * The brand's signature object: a cluster of water spheres in slow motion,
 * rendered live with WebGL. A still render sits underneath as the poster, so
 * the hero never shows an empty box (no WebGL, slow device, before hydration).
 * Motion runs for everyone, with a visible Pause control (WCAG 2.2.2).
 */
export function WaterCluster({
  className,
  labels = { play: "Play animation", pause: "Pause animation" },
}: {
  className?: string;
  labels?: { play: string; pause: string };
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    let raf = 0;
    let disposed = false;
    let cleanup = () => {};

    const start = () => {
      if (disposed) return;
      const gl = cv.getContext("webgl", { antialias: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
      if (!gl) return;
      // Software renderers (no GPU, VMs, some locked-down PCs) would freeze the page: keep the still render.
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
      if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return;
      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
      };
      const vs = compile(gl.VERTEX_SHADER, WATER_VERT);
      const fs = compile(gl.FRAGMENT_SHADER, WATER_FRAG);
      if (!vs || !fs) return;
      const pr = gl.createProgram()!;
      gl.attachShader(pr, vs);
      gl.attachShader(pr, fs);
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
      gl.useProgram(pr);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const uR = gl.getUniformLocation(pr, "R");
      const uT = gl.getUniformLocation(pr, "T");
      const uZ = gl.getUniformLocation(pr, "Z");

      // Phones: the water is soft and refractive, so 1.5x is visually identical
      // to 3x while tracing up to 4x fewer pixels (battery, smoother frames).
      let scale = Math.min(window.devicePixelRatio || 1, cv.clientWidth < 700 ? 1.5 : 2);
      let ema = 16;
      let last = 0;
      let t = 4;
      let visible = true;
      let first = true;

      const size = () => {
        cv.width = Math.max(1, Math.round(cv.clientWidth * scale));
        cv.height = Math.max(1, Math.round(cv.clientHeight * scale));
        gl.viewport(0, 0, cv.width, cv.height);
      };
      const draw = () => {
        const a = cv.width / cv.height;
        gl.uniform2f(uR, cv.width, cv.height);
        gl.uniform1f(uT, t);
        gl.uniform1f(uZ, cv.clientWidth < 700 ? 0.7 : a > 1.2 ? 0.44 : 0.46);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (first) {
          first = false;
          setLive(true);
        }
      };
      const loop = (now: number) => {
        const dt = last ? Math.min(now - last, 100) : 16;
        last = now;
        if (visible && !pausedRef.current && !document.hidden) {
          t += dt / 1000;
          ema = ema * 0.9 + dt * 0.1;
          // Keep it smooth on modest GPUs: lower the internal resolution, never the motion.
          if (ema > 30 && scale > 0.55) {
            scale *= 0.85;
            size();
            ema = 20;
          }
          draw();
        }
        raf = requestAnimationFrame(loop);
      };

      const ro = new ResizeObserver(() => {
        size();
        draw();
      });
      ro.observe(cv);
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
      io.observe(cv);
      const lost = (e: Event) => {
        e.preventDefault();
        setLive(false);
        cancelAnimationFrame(raf);
      };
      cv.addEventListener("webglcontextlost", lost);
      size();
      // Probe one frame: if this device needs more than ~120 ms for it, stay on the still render.
      const t0 = performance.now();
      draw();
      gl.finish();
      if (performance.now() - t0 > 120) {
        setLive(false);
        ro.disconnect();
        io.disconnect();
        return;
      }
      raf = requestAnimationFrame(loop);
      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        cv.removeEventListener("webglcontextlost", lost);
      };
    };

    // Compile after the page is interactive so the shader never delays the first paint.
    const idle = "requestIdleCallback" in window;
    const id = idle ? window.requestIdleCallback(start) : window.setTimeout(start, 300);
    return () => {
      disposed = true;
      if (idle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
      cleanup();
    };
  }, []);

  return (
    <div className={cn("relative", className)}>
      <Image
        src={poster}
        alt=""
        aria-hidden="true"
        fill
        sizes="(min-width: 960px) 50vw, 100vw"
        priority
        className={cn("object-contain mix-blend-multiply transition-opacity duration-700", live && "opacity-0")}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn("absolute inset-0 size-full opacity-0 mix-blend-multiply transition-opacity duration-700", live && "opacity-100")}
      />
      <button
        type="button"
        aria-pressed={paused}
        onClick={() => {
          pausedRef.current = !pausedRef.current;
          setPaused(pausedRef.current);
        }}
        className={cn(
          "absolute right-3 bottom-3 z-10 rounded-md border border-slate-200 bg-white/90 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-opacity hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none",
          !live && "pointer-events-none opacity-0"
        )}
      >
        {paused ? labels.play : labels.pause}
      </button>
    </div>
  );
}
