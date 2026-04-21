"use client";
import { useEffect, useRef, useState } from "react";

export default function Home() {
  const [showPopup, setShowPopup] = useState(false);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  const mountRef = useRef(null);
  const appRef = useRef(null);
  const planeRef = useRef(null);

  const draggingRef = useRef(false);
  const movedRef = useRef(false);
  const lastLocalRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMouse({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  useEffect(() => {
    let destroyed = false;
    let cleanupFns = [];

    const initPixi = async () => {
      const PIXI = await import("pixi.js");
      if (!mountRef.current || destroyed) return;

      const appWidth = window.innerWidth;
      const appHeight = window.innerHeight;

      const app = new PIXI.Application();

      await app.init({
        width: appWidth,
        height: appHeight,
        backgroundAlpha: 0,
        antialias: true,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true
      });

      if (destroyed) {
        app.destroy(true);
        return;
      }

      appRef.current = app;
      mountRef.current.innerHTML = "";
      mountRef.current.appendChild(app.canvas);

      const texture = await PIXI.Assets.load("/face.png");
      if (destroyed) return;

      const plane = new PIXI.MeshPlane({
        texture,
        verticesX: 34,
        verticesY: 42
      });

      // cara mucho más grande pero estable
     const desiredWidth = Math.min(window.innerWidth * 0.82, 1100);
      const scale = desiredWidth / texture.width;

      plane.scale.set(scale);

      const visualWidth = texture.width * scale;
      const visualHeight = texture.height * scale;

      plane.x = (app.screen.width - visualWidth) / 2;
plane.y = (app.screen.height - visualHeight) / 2 + 30;

      app.stage.addChild(plane);
      planeRef.current = plane;

      const getCanvasPoint = (event) => {
        const rect = app.canvas.getBoundingClientRect();
        const scaleX = app.screen.width / rect.width;
        const scaleY = app.screen.height / rect.height;

        return {
          x: (event.clientX - rect.left) * scaleX,
          y: (event.clientY - rect.top) * scaleY
        };
      };

      const getPlaneLocalPoint = (event) => {
        const global = getCanvasPoint(event);

        return {
          x: (global.x - plane.x) / plane.scale.x,
          y: (global.y - plane.y) / plane.scale.y
        };
      };

      const deformMesh = (fromLocal, toLocal) => {
        const positions = plane.geometry.positions;
        const buffer = plane.geometry.getBuffer("aPosition");

        const dx = toLocal.x - fromLocal.x;
        const dy = toLocal.y - fromLocal.y;

        // más amplio = más "chicle"
       const radius = 240;
const strength = 1.08;
const softness = 1.25;

        for (let i = 0; i < positions.length; i += 2) {
          const vx = positions[i];
          const vy = positions[i + 1];

          const distX = vx - toLocal.x;
          const distY = vy - toLocal.y;
          const distance = Math.sqrt(distX * distX + distY * distY);

          if (distance > radius) continue;

         const falloff = (radius - distance) / radius;
const influence = Math.pow(falloff, softness) * strength * falloff;

          positions[i] += dx * influence;
          positions[i + 1] += dy * influence;
        }

        buffer.update();
      };

      const handlePointerDown = (event) => {
        draggingRef.current = true;
        movedRef.current = false;
        lastLocalRef.current = getPlaneLocalPoint(event);
      };

      const handlePointerMove = (event) => {
        if (!draggingRef.current) return;

        const point = getPlaneLocalPoint(event);
        const dx = point.x - lastLocalRef.current.x;
        const dy = point.y - lastLocalRef.current.y;

        if (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35) {
          movedRef.current = true;
          deformMesh(lastLocalRef.current, point);
          lastLocalRef.current = point;
        }
      };

      const handlePointerUp = () => {
        if (draggingRef.current && !movedRef.current) {
          setShowPopup(true);
        }
        draggingRef.current = false;
      };

      app.canvas.style.touchAction = "none";
      app.canvas.addEventListener("pointerdown", handlePointerDown);
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", handlePointerUp);

      cleanupFns = [
        () => app.canvas.removeEventListener("pointerdown", handlePointerDown),
        () => window.removeEventListener("pointermove", handlePointerMove),
        () => window.removeEventListener("pointerup", handlePointerUp)
      ];
    };

    initPixi();

    return () => {
      destroyed = true;
      cleanupFns.forEach((fn) => fn());

      if (appRef.current) {
        appRef.current.destroy(true);
        appRef.current = null;
      }
    };
  }, []);

  return (
   <main
  style={{
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "column",
    backgroundImage: `
      linear-gradient(rgba(255,255,255,0.2), rgba(0,0,0,0.1)),
      url('/wall.jpg')
    `,
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
    position: "relative",
    overflow: "hidden",
    cursor: "none"
  }}
>
      
      <div
        style={{
          position: "absolute",
          top: "90px",
          left: "50%",
          transform: "translateX(-50%)",
          color: "#111",
          fontSize: "16px",
          fontWeight: 400,
          zIndex: 2
        }}
      >
        joke with my face
      </div>

      <div
        style={{
          position: "absolute",
          left: "70px",
          top: "50%",
          transform: "translateY(-50%)",
          color: "#111",
          fontSize: "16px",
          fontWeight: 400,
          zIndex: 2
        }}
      >
        001
      </div>

      <div
        ref={mountRef}
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1
        }}
      />

      {showPopup && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.9)",
            color: "white",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 20
          }}
        >
          <div
            style={{
              background: "black",
              padding: "32px 36px",
              borderRadius: "14px",
              textAlign: "center"
            }}
          >
            <p style={{ margin: "0 0 18px 0", fontSize: "18px" }}>
              Would you pay €1 to mess with my face?
            </p>

            <button
              style={{
                marginRight: "10px",
                padding: "10px 18px",
                borderRadius: "8px",
                border: "none"
              }}
            >
              Yes 😈
            </button>

            <button
              onClick={() => setShowPopup(false)}
              style={{
                padding: "10px 18px",
                borderRadius: "8px",
                background: "transparent",
                color: "white",
                border: "1px solid white"
              }}
            >
              No
            </button>
          </div>
        </div>
      )}

      <img
        src="/cursor.png"
        alt="cursor"
        style={{
          position: "fixed",
          left: mouse.x,
          top: mouse.y,
          width: "40px",
          transform: "translate(-10px,-5px)",
          pointerEvents: "none",
          zIndex: 9999
        }}
      />
    </main>
  );
}