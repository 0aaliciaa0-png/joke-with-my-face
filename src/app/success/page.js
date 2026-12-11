"use client";

import { useEffect } from "react";

export default function SuccessPage() {
  useEffect(() => {
    const run = async () => {
      const params = new URLSearchParams(window.location.search);
      const sessionId = params.get("session_id");

      console.log("SESSION ID:", sessionId);

      if (!sessionId) {
        window.location.href = "/";
        return;
      }

      try {
        const res = await fetch("/api/confirm-payment", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ sessionId }),
        });

        const data = await res.json();
        console.log("CONFIRM RESPONSE:", data);

        if (data.ok) {
          localStorage.setItem("paid", "true");
        } else {
          console.error("Pago no confirmado:", data);
        }

      } catch (error) {
        console.error("ERROR confirmando pago:", error);
      }

      window.location.href = "/?paid=1";
    };

    run();
  }, []);

  return (
    <div style={{ color: "black", padding: 20 }}>
      Procesando pago...
    </div>
  );
}