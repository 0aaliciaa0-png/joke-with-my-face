"use client";
import { useEffect, useRef, useState } from "react";

export default function Home() {
  const [showPopup, setShowPopup] = useState(false);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [isPaid, setIsPaid] = useState(false);
  const [count, setCount] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  const mountRef = useRef(null);
  const appRef = useRef(null);
  const planeRef = useRef(null);
  const initialPositionsRef = useRef(null);
  const isPaidRef = useRef(false);
  const demoModeCheckedRef = useRef(false);

  const draggingRef = useRef(false);
  const movedRef = useRef(false);
  const lastLocalRef = useRef({ x: 0, y: 0 });
  const mobileDraggingRef = useRef(false);
const mobileStartRef = useRef({ x: 0, y: 0 });

const [mobileStretch, setMobileStretch] = useState({
  x: 0,
  y: 0,
  scaleX: 1,
  scaleY: 1
});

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
  const checkMobile = () => {
    setIsMobile(window.innerWidth < 768);
  };

  checkMobile();
  window.addEventListener("resize", checkMobile);

  return () => {
    window.removeEventListener("resize", checkMobile);
  };
}, []);

  useEffect(() => {
    const paid = localStorage.getItem("paid");

    if (paid === "true") {
      setIsPaid(true);
      isPaidRef.current = true;
    }
  }, []);

  useEffect(() => {
  fetch("/api/count")
    .then(async (res) => {
      const text = await res.text();

      if (!res.ok) {
        throw new Error(`Count API failed: ${text}`);
      }

      return text ? JSON.parse(text) : { count: 0 };
    })
    .then((data) => {
      setCount(data.count ?? 0);
    })
    .catch((error) => {
      console.error("Error loading count:", error);
      setCount(0);
    });
}, []);

useEffect(() => {
  const loadCount = async () => {
    try {
      const res = await fetch(`/api/count?ts=${Date.now()}`, {
        cache: "no-store",
      });

      const data = await res.json();
      setCount(data.count ?? 0);
    } catch (error) {
      console.error("Error loading count:", error);
      setCount(0);
    }
  };

  loadCount();
}, []);

useEffect(() => {
  let active = true;

  fetch("/api/demo-mode", { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Demo mode API failed: ${res.status}`);
      }

      return res.json();
    })
    .then((data) => {
      demoModeCheckedRef.current = true;

      if (active && data.enabled) {
        setIsPaid(true);
        isPaidRef.current = true;
      }
    })
    .catch((error) => {
      demoModeCheckedRef.current = true;
      console.error("Error checking demo mode:", error);
    });

  return () => {
    active = false;
  };
}, []);

useEffect(() => {
  let destroyed = false;
  let cleanupFns = [];

  const initPixi = async () => {
    const PIXI = await import("pixi.js");
    if (!mountRef.current || destroyed) return;

    const isMobileCanvas = window.innerWidth < 768;

    const appWidth = window.innerWidth;
    const appHeight = window.innerHeight;

    const app = new PIXI.Application();

    await app.init({
      width: appWidth,
      height: appHeight,
      backgroundAlpha: 0,
      antialias: true,
      resolution: isMobileCanvas ? 1 : window.devicePixelRatio || 1,
      autoDensity: true
    });

    if (destroyed) {
      app.destroy(true);
      return;
    }

    appRef.current = app;
    mountRef.current.innerHTML = "";
    mountRef.current.appendChild(app.canvas);

    app.canvas.style.position = "absolute";
    app.canvas.style.inset = "0";
    app.canvas.style.width = "100vw";
    app.canvas.style.height = "100vh";
    app.canvas.style.display = "block";

    const texture = await PIXI.Assets.load("/face.png");
    if (destroyed) return;

    const plane = new PIXI.MeshPlane({
      texture,
      verticesX: isMobileCanvas ? 34 : 46,
      verticesY: isMobileCanvas ? 42 : 58
    });

    const maxWidth = isMobileCanvas
      ? app.screen.width * 0.92
      : app.screen.width * 0.82;

    const maxHeightAsWidth = isMobileCanvas
      ? app.screen.height * 0.62 * (texture.width / texture.height)
      : app.screen.height * 0.86 * (texture.width / texture.height);

    const desiredWidth = isMobileCanvas
      ? Math.min(maxWidth, maxHeightAsWidth)
      : Math.min(maxWidth, 1100);

    const scale = desiredWidth / texture.width;
    plane.scale.set(scale);

    const visualWidth = texture.width * scale;
    const visualHeight = texture.height * scale;

    plane.x = (app.screen.width - visualWidth) / 2 + (isMobileCanvas ? 0 : -20);
    plane.y = (app.screen.height - visualHeight) / 2 + (isMobileCanvas ? 20 : 20);

    app.stage.addChild(plane);
    planeRef.current = plane;
    initialPositionsRef.current = plane.geometry.positions.slice();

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

      const radius = isMobileCanvas ? 110 : 140;
      const strength = isMobileCanvas ? 1.25 : 1.4;
      const softness = 0.95;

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
      if (!isPaidRef.current) {
        if (demoModeCheckedRef.current) {
          setShowPopup(true);
        }
        return;
      }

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

const resetFace = () => {
  const plane = planeRef.current;
  const initialPositions = initialPositionsRef.current;

  if (plane && initialPositions) {
    plane.geometry.positions.set(initialPositions);
    plane.geometry.getBuffer("aPosition").update();
  }

  setMobileStretch({ x: 0, y: 0, scaleX: 1, scaleY: 1 });
};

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
    left: isMobile ? "28px" : "70px",
   top: isMobile ? "39%" : "50%",
    transform: "translateY(-50%)",
    color: "#111",
  fontSize: isMobile ? "24px" : "16px",
    fontWeight: 400,
    zIndex: 2
  }}
>
  001
</div>

<div
  style={{
    position: "absolute",
    right: isMobile ? "28px" : "70px",
    top: isMobile ? "39%" : "50%",
    transform: "translateY(-50%)",
    color: "#111",
    fontSize: isMobile ? "24px" : "16px",
    fontWeight: 400,
    zIndex: 2
  }}
>
  {String(count).padStart(4, "0")}
</div> 

      <div
        style={{
          position: "absolute",
         top: isMobile ? "28%" : "90px",
          left: "50%",
          transform: "translateX(-50%)",
          color: "#111",
      fontSize: isMobile ? "28px" : "20px",
          fontWeight: 400,
          zIndex: 2
        }}
      >
        joke with my face
      </div>


<div
  ref={mountRef}
  className="pixi-stage"
  style={{
    position: "absolute",
    inset: 0,
    zIndex: 1
  }}
/>

{isPaid && (
  <button
    type="button"
    aria-label="Reiniciar rostro"
    onClick={resetFace}
    style={{
      position: "fixed",
      top: "12px",
      right: "12px",
      width: isMobile ? "72px" : "48px",
      height: "48px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 0,
      color: "#111",
      fontFamily: "inherit",
      fontSize: isMobile ? "20px" : "13px",
      fontWeight: 400,
      background: "transparent",
      border: "none",
      cursor: "none",
      touchAction: "manipulation",
      textDecoration: "none",
      zIndex: 10000
    }}
  >
    RESET
  </button>
)}

<img
  className="mobile-face"
  src="/face.png"
  alt="face"
  onTouchStart={(e) => {
    if (!isPaidRef.current) {
      if (demoModeCheckedRef.current) {
        setShowPopup(true);
      }
      return;
    }

    const touch = e.touches[0];

    mobileDraggingRef.current = true;
    mobileStartRef.current = {
      x: touch.clientX,
      y: touch.clientY
    };
  }}
  onTouchMove={(e) => {
    if (!mobileDraggingRef.current) return;

    const touch = e.touches[0];

    const dx = touch.clientX - mobileStartRef.current.x;
    const dy = touch.clientY - mobileStartRef.current.y;

    setMobileStretch({
      x: dx * 0.18,
      y: dy * 0.18,
      scaleX: 1 + Math.abs(dx) / 260,
      scaleY: 1 + Math.abs(dy) / 320
    });
  }}
  onTouchEnd={() => {
    mobileDraggingRef.current = false;
  }}
  draggable={false}
/>

<style>{`
.mobile-face,
.mobile-pay-touch {
  display: none;
}

@media (max-width: 768px) {
  .pixi-stage {
    display: none !important;
  }

  .mobile-face {
    display: block !important;
    position: absolute;
    left: 50%;
    bottom: 0;
    height: 56vh;
    width: auto;
    max-width: 125vw;
    object-fit: contain;
    object-position: center bottom;
    z-index: 999;
    touch-action: manipulation;
    pointer-events: auto;
    user-select: none;
    transform:
      translateX(-50%)
      translate(${mobileStretch.x}px, ${mobileStretch.y}px)
      scale(${mobileStretch.scaleX}, ${mobileStretch.scaleY});
    transform-origin: center bottom;
  }

 .mobile-pay-touch {
  display: block !important;
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100vw;
  height: 65vh;
  z-index: 999;
  background: rgba(255, 0, 0, 0.25);
  border: none;
  padding: 0;
  margin: 0;
  touch-action: none;
}
`}</style>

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
      zIndex: 999999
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
        Would you pay 0.50€ to mess with my face?
      </p>

      <button
        onClick={async () => {
          try {
            const res = await fetch("/api/checkout", {
              method: "POST",
            });

            const data = await res.json();

            if (data.url) {
              window.location.href = data.url;
            } else {
              alert("No se pudo abrir el pago.");
            }
          } catch (error) {
            console.error(error);
            alert("Ha ocurrido un error al iniciar el pago.");
          }
        }}
        style={{
          marginRight: "10px",
          padding: "10px 18px",
          borderRadius: "8px",
          border: "none"
        }}
      >
        Yes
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
          width: "28px",
          transform: "translate(-10px,-5px)",
          pointerEvents: "none",
          zIndex: 1000000,
          display: isMobile? "none" : "block",
        }}
      />
    </main>
  );
}
