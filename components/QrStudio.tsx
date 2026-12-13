"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const POSTER_W = 1080;
const POSTER_H = 1440;

function drawSpacedText(
  context: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  spacing: number,
) {
  const total = context.measureText(text).width + spacing * Math.max(0, text.length - 1);
  let x = centerX - total / 2;
  for (const char of text) {
    context.fillText(char, x, y);
    x += context.measureText(char).width + spacing;
  }
}

export default function QrStudio() {
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const generated = useRef("");

  useEffect(() => {
    const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
    setUrl(configured || window.location.origin);
  }, []);

  useEffect(() => {
    if (!url || generated.current === url) return;
    let cancelled = false;
    (async () => {
      try {
        const QR = (await import("qrcode")).default;
        const dataUrl = await QR.toDataURL(url, {
          width: 900,
          margin: 1,
          errorCorrectionLevel: "M",
          color: { dark: "#121212", light: "#FFFFFF" },
        });
        if (!cancelled) {
          generated.current = url;
          setQr(dataUrl);
        }
      } catch {
        if (!cancelled) setError("Hindi magawa ang QR code.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [url]);

  const download = useCallback(async () => {
    if (!qr) return;
    setBusy(true);
    setError("");
    try {
      await document.fonts.ready;
      /* next/font puts the variables on <body>, not <html>. */
      const styles = getComputedStyle(document.body);
      const logoFamily =
        styles.getPropertyValue("--font-stencil").trim() || "system-ui, sans-serif";
      const headFamily =
        styles.getPropertyValue("--font-barlow").trim() || "system-ui, sans-serif";

      await Promise.all([
        document.fonts.load(`400 112px ${logoFamily}`).catch(() => undefined),
        document.fonts.load(`600 46px ${headFamily}`).catch(() => undefined),
      ]);

      const canvas = document.createElement("canvas");
      canvas.width = POSTER_W;
      canvas.height = POSTER_H;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("canvas");

      context.fillStyle = "#121212";
      context.fillRect(0, 0, POSTER_W, POSTER_H);

      const stripe = (top: number) => {
        context.save();
        context.beginPath();
        context.rect(0, top, POSTER_W, 48);
        context.clip();
        context.fillStyle = "#E8590C";
        context.fillRect(0, top, POSTER_W, 48);
        context.fillStyle = "#121212";
        for (let x = -96; x < POSTER_W + 96; x += 96) {
          context.beginPath();
          context.moveTo(x, top + 48);
          context.lineTo(x + 48, top);
          context.lineTo(x + 96, top);
          context.lineTo(x + 48, top + 48);
          context.closePath();
          context.fill();
        }
        context.restore();
      };
      stripe(0);
      stripe(POSTER_H - 48);

      const gradient = context.createLinearGradient(140, 0, 940, 0);
      gradient.addColorStop(0, "#E8590C");
      gradient.addColorStop(0.55, "#F97316");
      gradient.addColorStop(1, "#FFC107");
      context.fillStyle = gradient;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = `400 112px ${logoFamily}`;
      context.fillText("TEAM KULKOG", POSTER_W / 2, 168);

      context.fillStyle = "rgba(250,247,242,0.72)";
      context.font = `600 34px ${headFamily}`;
      const tagline = "OLD LANDFILL FIGHTERS";
      drawSpacedText(context, tagline, POSTER_W / 2, 250, 7);

      context.strokeStyle = "rgba(250,247,242,0.28)";
      context.lineWidth = 2;
      const taglineWidth = context.measureText(tagline).width + 7 * tagline.length;
      context.beginPath();
      context.moveTo(POSTER_W / 2 - taglineWidth / 2 - 90, 250);
      context.lineTo(POSTER_W / 2 - taglineWidth / 2 - 24, 250);
      context.moveTo(POSTER_W / 2 + taglineWidth / 2 + 24, 250);
      context.lineTo(POSTER_W / 2 + taglineWidth / 2 + 90, 250);
      context.stroke();

      const cardX = 130;
      const cardY = 330;
      const cardSize = 820;
      context.fillStyle = "#FFFFFF";
      context.beginPath();
      context.roundRect(cardX, cardY, cardSize, cardSize, 44);
      context.fill();

      const image = new Image();
      image.src = qr;
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("qr image"));
      });
      const qrSize = cardSize - 120;
      context.imageSmoothingEnabled = false;
      context.drawImage(
        image,
        cardX + (cardSize - qrSize) / 2,
        cardY + (cardSize - qrSize) / 2,
        qrSize,
        qrSize,
      );

      context.fillStyle = "#FAF7F2";
      context.font = `600 46px ${headFamily}`;
      context.fillText("I-scan para makita ang aming mga larawan", POSTER_W / 2, 1280);
      context.fillStyle = "rgba(250,247,242,0.45)";
      context.font = `500 28px ${headFamily}`;
      drawSpacedText(context, "TEAM KULKOG", POSTER_W / 2, 1350, 6);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      if (!blob) throw new Error("blob");

      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = href;
      link.download = "team-kulkog-qr.png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 4000);
    } catch {
      setError("Hindi ma-download ang poster. Subukan ulit.");
    } finally {
      setBusy(false);
    }
  }, [qr]);

  return (
    <div className="mt-6 flex flex-col items-center">
      <div className="w-full max-w-xs rounded-3xl border border-line bg-surface p-4 shadow-sm">
        <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-white p-2">
          {qr ? (
            <img
              src={qr}
              alt="QR code ng gallery ng TEAM KULKOG"
              width={512}
              height={512}
              className="h-full w-full"
            />
          ) : (
            <div className="skeleton h-full w-full rounded-xl bg-line" aria-hidden="true" />
          )}
        </div>
        <p className="mt-3 break-all text-center text-[0.68rem] text-muted">{url}</p>
      </div>

      <button
        type="button"
        onClick={download}
        disabled={!qr || busy}
        className="mt-5 w-full max-w-xs rounded-xl bg-rust px-5 py-3 font-head text-sm font-bold uppercase tracking-[0.14em] text-white transition-opacity disabled:opacity-50"
      >
        {busy ? "Ginagawa..." : "I-download ang PNG"}
      </button>
      <p className="mt-2 max-w-xs text-center text-[0.68rem] text-muted">
        Poster-style: dark background, logo sa itaas, QR sa gitna.
      </p>
      {error && <p className="mt-2 text-[0.72rem] text-rust">{error}</p>}
    </div>
  );
}
