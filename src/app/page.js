"use client";
import { useEffect, useRef, useState } from "react";

export default function Home() {
  const [showPopup, setShowPopup] = useState(false);
  const [cursor, setCursor] = useState({ x: 0, y: 0, visible: false });
  const [isPaid, setIsPaid] = useState(false);
  const [count, setCount] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [isMobilePortrait, setIsMobilePortrait] = useState(false);
  const [mobileViewportHeight, setMobileViewportHeight] = useState(0);
  const [canvasLayoutVersion, setCanvasLayoutVersion] = useState(0);

  const mountRef = useRef(null);
  const appRef = useRef(null);
  const planeRef = useRef(null);
  const initialPositionsRef = useRef(null);
  const isPaidRef = useRef(false);
  const demoModeCheckedRef = useRef(false);
  const mobileViewportHeightRef = useRef(0);
  const cursorPointerRef = useRef(null);
  const cursorHasMovedRef = useRef(false);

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
  const showCursorAt = (event) => {
    cursorHasMovedRef.current = true;
    setCursor({ x: event.clientX, y: event.clientY, visible: true });
  };

  const handlePointerMove = (event) => {
    const activePointer = cursorPointerRef.current;

    if (event.pointerType === "mouse") {
      if (activePointer && activePointer.pointerType !== "mouse") return;
      showCursorAt(event);
      return;
    }

    if (activePointer && activePointer.pointerId !== event.pointerId) return;
    if (event.pointerType === "touch" && !activePointer) return;

    if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
    if (!activePointer) return;
    showCursorAt(event);
  };

  const handlePointerDown = (event) => {
    if (!event.isPrimary) return;

    const activePointer = cursorPointerRef.current;
    if (activePointer && activePointer.pointerId !== event.pointerId) return;

    cursorPointerRef.current = {
      pointerId: event.pointerId,
      pointerType: event.pointerType
    };
    showCursorAt(event);
  };

  const keepCursorForTouchDevices = window.matchMedia(
    "(any-pointer: coarse)"
  ).matches;

  const finishPointer = (event) => {
    if (cursorPointerRef.current?.pointerId !== event.pointerId) return;

    cursorPointerRef.current = null;
  };

  const handlePointerOut = (event) => {
    if (
      keepCursorForTouchDevices ||
      event.pointerType !== "mouse" ||
      event.relatedTarget !== null
    ) {
      return;
    }

    if (cursorPointerRef.current?.pointerId === event.pointerId) {
      cursorPointerRef.current = null;
    }
    setCursor((current) => ({ ...current, visible: false }));
  };

  const handleWindowBlur = () => {
    if (keepCursorForTouchDevices) return;

    cursorPointerRef.current = null;
    setCursor((current) => ({ ...current, visible: false }));
  };

  window.addEventListener("pointermove", handlePointerMove, true);
  window.addEventListener("pointerdown", handlePointerDown, true);
  window.addEventListener("pointerup", finishPointer, true);
  window.addEventListener("pointercancel", finishPointer, true);
  window.addEventListener("pointerout", handlePointerOut, true);
  window.addEventListener("blur", handleWindowBlur);

  return () => {
    window.removeEventListener("pointermove", handlePointerMove, true);
    window.removeEventListener("pointerdown", handlePointerDown, true);
    window.removeEventListener("pointerup", finishPointer, true);
    window.removeEventListener("pointercancel", finishPointer, true);
    window.removeEventListener("pointerout", handlePointerOut, true);
    window.removeEventListener("blur", handleWindowBlur);
  };
}, []);

useEffect(() => {
  const isPortraitPhone = () =>
    window.matchMedia("(max-width: 767px) and (orientation: portrait)").matches;

  const measureMobileViewport = () => {
    const height = Math.round(
      window.visualViewport?.height || window.innerHeight
    );

    mobileViewportHeightRef.current = height;
    setMobileViewportHeight(height);
  };

  const checkMobile = () => {
    setIsMobile(window.innerWidth < 768);
    const portraitPhone = isPortraitPhone();
    setIsMobilePortrait(portraitPhone);

    if (portraitPhone && !mobileViewportHeightRef.current) {
      measureMobileViewport();
    }
  };

  let orientationTimer;
  const handleOrientationChange = () => {
    window.clearTimeout(orientationTimer);
    orientationTimer = window.setTimeout(() => {
      const portraitPhone = isPortraitPhone();
      setIsMobile(window.innerWidth < 768);
      setIsMobilePortrait(portraitPhone);

      if (portraitPhone) {
        measureMobileViewport();
      } else {
        mobileViewportHeightRef.current = 0;
        setMobileViewportHeight(0);
      }

      setCanvasLayoutVersion((version) => version + 1);
    }, 250);
  };

  checkMobile();
  window.addEventListener("resize", checkMobile);
  window.addEventListener("orientationchange", handleOrientationChange);

  return () => {
    window.clearTimeout(orientationTimer);
    window.removeEventListener("resize", checkMobile);
    window.removeEventListener("orientationchange", handleOrientationChange);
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
    const isMobilePortraitCanvas = window.matchMedia(
      "(max-width: 767px) and (orientation: portrait)"
    ).matches;

    const appWidth = window.innerWidth;
    const appHeight = isMobilePortraitCanvas
      ? mobileViewportHeightRef.current || window.innerHeight
      : window.innerHeight;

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
    app.canvas.style.width = "100%";
    app.canvas.style.height = "100%";
    app.canvas.style.display = "block";
    app.canvas.style.touchAction = "none";
    app.canvas.style.userSelect = "none";
    app.canvas.style.webkitUserSelect = "none";
    app.canvas.style.webkitTouchCallout = "none";

    const texture = await PIXI.Assets.load("/face.png");
    if (destroyed) return;

    // Trim transparent margins from the portrait crop on vertical phones.
    const portraitFrame = new PIXI.Rectangle(297, 257, 722, 610);
    const portraitTexture = isMobilePortraitCanvas
      ? new PIXI.Texture({
          source: texture.source,
          frame: portraitFrame
        })
      : texture;

    const plane = new PIXI.MeshPlane({
      texture: portraitTexture,
      verticesX: isMobileCanvas ? 34 : 46,
      verticesY: isMobileCanvas ? 42 : 58
    });

    const mobilePortraitScale = isMobilePortraitCanvas
      ? (app.screen.height * 0.5) / portraitTexture.height
      : null;
    const maxWidth = isMobileCanvas
      ? app.screen.width * 0.92
      : app.screen.width * 0.82;
    const maxHeightAsWidth = isMobileCanvas
      ? app.screen.height * 0.62 * (portraitTexture.width / portraitTexture.height)
      : app.screen.height *
        0.86 *
        (portraitTexture.width / portraitTexture.height);
    const desiredWidth = isMobileCanvas
      ? Math.min(maxWidth, maxHeightAsWidth)
      : Math.min(maxWidth, 1100);
    const scale = mobilePortraitScale ?? desiredWidth / portraitTexture.width;
    plane.scale.set(scale);

    const visualWidth = portraitTexture.width * scale;
    const visualHeight = portraitTexture.height * scale;

    if (isMobilePortraitCanvas) {
      plane.x = (app.screen.width - visualWidth) / 2;
      plane.y = app.screen.height - visualHeight;
    } else {
      plane.x =
        (app.screen.width - visualWidth) / 2 + (isMobileCanvas ? 0 : -20);
      plane.y =
        (app.screen.height - visualHeight) / 2 + (isMobileCanvas ? 20 : 20);
    }

    app.stage.addChild(plane);
    planeRef.current = plane;
    initialPositionsRef.current = plane.geometry.positions.slice();

    if (!cursorHasMovedRef.current) {
      const visibleFace = document.querySelector(".mobile-face");
      const visibleFaceStyle = visibleFace && getComputedStyle(visibleFace);

      if (
        visibleFace &&
        visibleFaceStyle.display !== "none" &&
        visibleFace.getBoundingClientRect().width > 0
      ) {
        const faceRect = visibleFace.getBoundingClientRect();
        const imageScale = Math.min(
          faceRect.width / texture.width,
          faceRect.height / texture.height
        );
        const imageWidth = texture.width * imageScale;
        const imageHeight = texture.height * imageScale;
        const foreheadX = portraitFrame.x + portraitFrame.width / 2;
        const foreheadY = portraitFrame.y + portraitFrame.height * 0.31;

        setCursor({
          x:
            faceRect.left +
            (faceRect.width - imageWidth) / 2 +
            foreheadX * imageScale,
          y:
            faceRect.top +
            faceRect.height -
            imageHeight +
            foreheadY * imageScale,
          visible: true
        });
      } else {
        const foreheadPoint = new PIXI.Point(
          isMobilePortraitCanvas
            ? portraitTexture.width / 2
            : portraitFrame.x + portraitFrame.width / 2,
          isMobilePortraitCanvas
            ? portraitTexture.height * 0.31
            : portraitFrame.y + portraitFrame.height * 0.31
        );
        const globalPoint = plane.toGlobal(foreheadPoint);
        const canvasRect = app.canvas.getBoundingClientRect();

        setCursor({
          x:
            canvasRect.left +
            (globalPoint.x * canvasRect.width) / app.screen.width,
          y:
            canvasRect.top +
            (globalPoint.y * canvasRect.height) / app.screen.height,
          visible: true
        });
      }
    }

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

    let activePointerId = null;
    const handlePointerDown = (event) => {
      if (!event.isPrimary || draggingRef.current) return;

      const localPoint = getPlaneLocalPoint(event);
      if (
        isMobilePortraitCanvas &&
        (localPoint.x < 0 ||
          localPoint.x > portraitTexture.width ||
          localPoint.y < 0 ||
          localPoint.y > portraitTexture.height)
      ) {
        return;
      }

      if (!isPaidRef.current) {
        if (demoModeCheckedRef.current) {
          setShowPopup(true);
        }
        return;
      }

      draggingRef.current = true;
      activePointerId = event.pointerId;
      movedRef.current = false;
      lastLocalRef.current = localPoint;
    };

    const handlePointerMove = (event) => {
      if (!draggingRef.current || event.pointerId !== activePointerId) return;

      const point = getPlaneLocalPoint(event);
      const dx = point.x - lastLocalRef.current.x;
      const dy = point.y - lastLocalRef.current.y;

      if (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35) {
        movedRef.current = true;
        deformMesh(lastLocalRef.current, point);
        lastLocalRef.current = point;
      }
    };

    const handlePointerUp = (event) => {
      if (event.pointerId !== activePointerId) return;

      draggingRef.current = false;
      activePointerId = null;
    };

    app.canvas.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    cleanupFns = [
      () => app.canvas.removeEventListener("pointerdown", handlePointerDown),
      () => window.removeEventListener("pointermove", handlePointerMove),
      () => window.removeEventListener("pointerup", handlePointerUp),
      () => window.removeEventListener("pointercancel", handlePointerUp)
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
}, [canvasLayoutVersion]);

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
  className="game-screen"
  style={{
    minHeight: "100vh",
    "--mobile-viewport-height":
      isMobilePortrait && mobileViewportHeight
        ? `${mobileViewportHeight}px`
        : undefined,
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
    top: isMobilePortrait ? "50%" : isMobile ? "39%" : "50%",
    transform: "translateY(-50%)",
    color: "#111",
  fontSize: isMobilePortrait ? "20px" : isMobile ? "24px" : "16px",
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
    top: isMobilePortrait ? "50%" : isMobile ? "39%" : "50%",
    transform: "translateY(-50%)",
    color: "#111",
    fontSize: isMobilePortrait ? "20px" : isMobile ? "24px" : "16px",
    fontWeight: 400,
    zIndex: 2
  }}
>
  {String(count).padStart(4, "0")}
</div> 

      <div
        style={{
          position: "absolute",
          top: isMobilePortrait ? "17%" : isMobile ? "28%" : "90px",
          left: "50%",
          transform: "translateX(-50%)",
          whiteSpace: isMobilePortrait ? "nowrap" : undefined,
          textAlign: isMobilePortrait ? "center" : undefined,
          color: "#111",
      fontSize: isMobilePortrait ? "26px" : isMobile ? "28px" : "20px",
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
.mobile-face {
  display: none;
}

@media (max-width: 768px) and (orientation: landscape) {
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
          left: cursor.x,
          top: cursor.y,
          width: "28px",
          transform: "translate(-10px,-5px)",
          pointerEvents: "none",
          zIndex: 1000000,
          display: cursor.visible ? "block" : "none",
        }}
      />
    </main>
  );
}
