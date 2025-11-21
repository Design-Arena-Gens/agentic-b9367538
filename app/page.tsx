"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Speaker = "monkey" | "cat";

type Line = {
  speaker: Speaker;
  text: string;
  start: number;
  end: number;
};

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 540;
const LOOP_DURATION = 7000;

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number>();
  const startTimeRef = useRef<number>(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("Ready to animate");

  const lines = useMemo<Line[]>(
    () => [
      { speaker: "monkey", text: "Hey, how are you mate?", start: 800, end: 3200 },
      { speaker: "cat", text: "Meow!", start: 3600, end: 5400 }
    ],
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const context = canvas.getContext("2d");
    if (!context) {
      setStatus("Unable to access canvas context");
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;
    canvas.style.width = `${CANVAS_WIDTH}px`;
    canvas.style.height = `${CANVAS_HEIGHT}px`;
    context.scale(dpr, dpr);

    const render = (time: number) => {
      if (!startTimeRef.current) {
        startTimeRef.current = time;
      }
      const elapsed = ((time - startTimeRef.current) % LOOP_DURATION + LOOP_DURATION) % LOOP_DURATION;
      drawScene(context, elapsed, lines);
      animationRef.current = requestAnimationFrame(render);
    };

    animationRef.current = requestAnimationFrame(render);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [lines]);

  useEffect(() => {
    return () => {
      if (downloadUrl) {
        URL.revokeObjectURL(downloadUrl);
      }
    };
  }, [downloadUrl]);

  const startRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      setStatus("Canvas unavailable for recording");
      return;
    }
    if (isRecording) {
      return;
    }

    setStatus("Recording...");
    chunksRef.current = [];
    const stream = canvas.captureStream(60);

    const mimeTypeOptions = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    const mimeType = mimeTypeOptions.find((type) => MediaRecorder.isTypeSupported(type)) ?? "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5_000_000 });

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onerror = () => {
      setStatus("Recording error");
    };

    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mimeType });
      const url = URL.createObjectURL(blob);
      if (downloadUrl) {
        URL.revokeObjectURL(downloadUrl);
      }
      setDownloadUrl(url);
      setStatus("Recording complete");
      setIsRecording(false);
    };

    recorder.start();
    recorderRef.current = recorder;
    setIsRecording(true);
  };

  const stopRecording = () => {
    if (!isRecording || !recorderRef.current) {
      return;
    }
    setStatus("Finalizing...");
    recorderRef.current.stop();
  };

  return (
    <main className="page">
      <section className="panel">
        <h1 className="title">Monkey & Cat Conversation</h1>
        <p className="subhead">
          Watch a playful monkey greet a curious cat. Record the loop as a downloadable WebM video right from your
          browser.
        </p>
        <canvas ref={canvasRef} className="stage" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} aria-label="Animation" />
        <div className="controls">
          <button className="control" onClick={startRecording} disabled={isRecording}>
            {isRecording ? "Recording…" : "Start Recording"}
          </button>
          <button className="control" onClick={stopRecording} disabled={!isRecording}>
            Stop Recording
          </button>
          {downloadUrl ? (
            <a className="control link" href={downloadUrl} download="monkey-cat-conversation.webm">
              Download Video
            </a>
          ) : null}
        </div>
        <p className="status">Status: {status}</p>
      </section>
    </main>
  );
}

function drawScene(context: CanvasRenderingContext2D, elapsed: number, lines: Line[]) {
  context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawBackground(context);
  drawStage(context);
  drawMonkey(context, elapsed);
  drawCat(context, elapsed);
  drawDialogue(context, elapsed, lines);
}

function drawBackground(context: CanvasRenderingContext2D) {
  const gradient = context.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, "#0f172a");
  gradient.addColorStop(1, "#020617");
  context.fillStyle = gradient;
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  context.fillStyle = "rgba(255, 255, 255, 0.05)";
  for (let i = 0; i < 80; i++) {
    const radius = 2 + Math.random() * 3;
    const x = (Math.sin(i) * 0.5 + 0.5) * CANVAS_WIDTH + (Math.random() - 0.5) * 80;
    const y = (Math.cos(i) * 0.5 + 0.5) * CANVAS_HEIGHT + (Math.random() - 0.5) * 80;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
}

function drawStage(context: CanvasRenderingContext2D) {
  context.fillStyle = "#1f2937";
  context.fillRect(0, CANVAS_HEIGHT - 90, CANVAS_WIDTH, 120);

  const lightGradient = context.createLinearGradient(0, CANVAS_HEIGHT - 90, 0, CANVAS_HEIGHT);
  lightGradient.addColorStop(0, "rgba(255, 255, 255, 0.12)");
  lightGradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = lightGradient;
  context.fillRect(0, CANVAS_HEIGHT - 90, CANVAS_WIDTH, 90);
}

function drawMonkey(context: CanvasRenderingContext2D, elapsed: number) {
  const baseX = CANVAS_WIDTH * 0.32;
  const baseY = CANVAS_HEIGHT * 0.62;
  const bob = Math.sin(elapsed / 500) * 6;
  const mouthOpen = Math.max(0, Math.sin(elapsed / 80)) * 12;

  // tail
  context.strokeStyle = "#5b3a29";
  context.lineWidth = 12;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(baseX - 90, baseY + 40 + bob);
  context.quadraticCurveTo(baseX - 130, baseY - 40 + bob, baseX - 40, baseY - 10 + bob);
  context.stroke();

  // body
  context.fillStyle = "#6b4423";
  context.beginPath();
  context.ellipse(baseX, baseY - 10 + bob, 80, 110, 0, 0, Math.PI * 2);
  context.fill();

  // belly
  context.fillStyle = "#c78f64";
  context.beginPath();
  context.ellipse(baseX, baseY + 10 + bob, 50, 70, 0, 0, Math.PI * 2);
  context.fill();

  // head
  context.fillStyle = "#6b4423";
  context.beginPath();
  context.ellipse(baseX, baseY - 170 + bob, 70, 60, 0, 0, Math.PI * 2);
  context.fill();

  // face
  context.fillStyle = "#d9a066";
  context.beginPath();
  context.ellipse(baseX, baseY - 160 + bob, 50, 40, 0, 0, Math.PI * 2);
  context.fill();

  // ears
  context.fillStyle = "#6b4423";
  context.beginPath();
  context.ellipse(baseX - 65, baseY - 170 + bob, 22, 28, 0, 0, Math.PI * 2);
  context.ellipse(baseX + 65, baseY - 170 + bob, 22, 28, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#d9a066";
  context.beginPath();
  context.ellipse(baseX - 65, baseY - 170 + bob, 14, 18, 0, 0, Math.PI * 2);
  context.ellipse(baseX + 65, baseY - 170 + bob, 14, 18, 0, 0, Math.PI * 2);
  context.fill();

  // eyes
  context.fillStyle = "#0f172a";
  const blink = (Math.sin(elapsed / 400) + 1) / 2 < 0.1 ? 0.08 : 1;
  context.beginPath();
  context.ellipse(baseX - 18, baseY - 170 + bob, 8, 10 * blink, 0, 0, Math.PI * 2);
  context.ellipse(baseX + 18, baseY - 170 + bob, 8, 10 * blink, 0, 0, Math.PI * 2);
  context.fill();

  // mouth
  context.strokeStyle = "#4d2d1a";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(baseX - 15, baseY - 145 + bob);
  context.quadraticCurveTo(baseX, baseY - 140 + bob + mouthOpen * 0.5, baseX + 15, baseY - 145 + bob);
  context.stroke();

  context.beginPath();
  context.moveTo(baseX - 12, baseY - 140 + bob);
  context.quadraticCurveTo(baseX, baseY - 135 + bob + mouthOpen, baseX + 12, baseY - 140 + bob);
  context.stroke();
}

function drawCat(context: CanvasRenderingContext2D, elapsed: number) {
  const baseX = CANVAS_WIDTH * 0.68;
  const baseY = CANVAS_HEIGHT * 0.68;
  const bob = Math.sin((elapsed + 320) / 520) * 4;
  const tailWave = Math.sin((elapsed + 1000) / 150) * 20;
  const mouthOpen = Math.max(0, Math.sin((elapsed - 3400) / 60)) * 8;

  // tail
  context.strokeStyle = "#383850";
  context.lineWidth = 14;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(baseX + 70, baseY + 20 + bob);
  context.quadraticCurveTo(baseX + 130, baseY - 20 + bob + tailWave, baseX + 60, baseY - 60 + bob);
  context.stroke();

  // body
  context.fillStyle = "#4b4b6e";
  context.beginPath();
  context.ellipse(baseX, baseY, 80, 70, 0, 0, Math.PI * 2);
  context.fill();

  // head
  context.beginPath();
  context.ellipse(baseX, baseY - 80 + bob, 60, 55, 0, 0, Math.PI * 2);
  context.fill();

  // ears
  context.beginPath();
  context.moveTo(baseX - 50, baseY - 110 + bob);
  context.lineTo(baseX - 80, baseY - 160 + bob);
  context.lineTo(baseX - 20, baseY - 130 + bob);
  context.closePath();
  context.fill();

  context.beginPath();
  context.moveTo(baseX + 50, baseY - 110 + bob);
  context.lineTo(baseX + 80, baseY - 160 + bob);
  context.lineTo(baseX + 20, baseY - 130 + bob);
  context.closePath();
  context.fill();

  // inner ears
  context.fillStyle = "#ffd3dc";
  context.beginPath();
  context.moveTo(baseX - 54, baseY - 118 + bob);
  context.lineTo(baseX - 74, baseY - 150 + bob);
  context.lineTo(baseX - 28, baseY - 126 + bob);
  context.closePath();
  context.fill();

  context.beginPath();
  context.moveTo(baseX + 54, baseY - 118 + bob);
  context.lineTo(baseX + 74, baseY - 150 + bob);
  context.lineTo(baseX + 28, baseY - 126 + bob);
  context.closePath();
  context.fill();

  // face
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.ellipse(baseX, baseY - 60 + bob, 40, 24, 0, 0, Math.PI * 2);
  context.fill();

  // eyes
  context.fillStyle = "#0f172a";
  const blink = (Math.sin((elapsed + 600) / 420) + 1) / 2 < 0.1 ? 0.08 : 1;
  context.beginPath();
  context.ellipse(baseX - 18, baseY - 90 + bob, 7, 9 * blink, 0, 0, Math.PI * 2);
  context.ellipse(baseX + 18, baseY - 90 + bob, 7, 9 * blink, 0, 0, Math.PI * 2);
  context.fill();

  // nose
  context.fillStyle = "#ffb3c1";
  context.beginPath();
  context.moveTo(baseX, baseY - 75 + bob);
  context.lineTo(baseX - 6, baseY - 68 + bob);
  context.lineTo(baseX + 6, baseY - 68 + bob);
  context.closePath();
  context.fill();

  // mouth
  context.strokeStyle = "#0f172a";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(baseX, baseY - 68 + bob);
  context.quadraticCurveTo(baseX - 8, baseY - 60 + bob + mouthOpen, baseX - 14, baseY - 58 + bob + mouthOpen);
  context.moveTo(baseX, baseY - 68 + bob);
  context.quadraticCurveTo(baseX + 8, baseY - 60 + bob + mouthOpen, baseX + 14, baseY - 58 + bob + mouthOpen);
  context.stroke();

  // whiskers
  context.beginPath();
  context.moveTo(baseX - 12, baseY - 58 + bob);
  context.lineTo(baseX - 50, baseY - 54 + bob);
  context.moveTo(baseX - 12, baseY - 62 + bob);
  context.lineTo(baseX - 50, baseY - 66 + bob);
  context.moveTo(baseX + 12, baseY - 58 + bob);
  context.lineTo(baseX + 50, baseY - 54 + bob);
  context.moveTo(baseX + 12, baseY - 62 + bob);
  context.lineTo(baseX + 50, baseY - 66 + bob);
  context.stroke();
}

function drawDialogue(context: CanvasRenderingContext2D, elapsed: number, lines: Line[]) {
  const activeLine = lines.find((line) => elapsed >= line.start && elapsed <= line.end);
  if (!activeLine) {
    return;
  }

  const bubbleWidth = 320;
  const bubbleHeight = 120;
  const bubbleRadius = 24;
  const bubbleY = CANVAS_HEIGHT * 0.25;
  const isMonkey = activeLine.speaker === "monkey";
  const bubbleX = isMonkey ? CANVAS_WIDTH * 0.16 : CANVAS_WIDTH * 0.84 - bubbleWidth;

  context.fillStyle = "rgba(255, 255, 255, 0.92)";
  context.beginPath();
  context.moveTo(bubbleX + bubbleRadius, bubbleY);
  context.lineTo(bubbleX + bubbleWidth - bubbleRadius, bubbleY);
  context.quadraticCurveTo(bubbleX + bubbleWidth, bubbleY, bubbleX + bubbleWidth, bubbleY + bubbleRadius);
  context.lineTo(bubbleX + bubbleWidth, bubbleY + bubbleHeight - bubbleRadius);
  context.quadraticCurveTo(
    bubbleX + bubbleWidth,
    bubbleY + bubbleHeight,
    bubbleX + bubbleWidth - bubbleRadius,
    bubbleY + bubbleHeight
  );
  const tailOffset = isMonkey ? 90 : bubbleWidth - 90;
  const tailDirection = isMonkey ? 1 : -1;
  context.lineTo(bubbleX + tailOffset + tailDirection * 18, bubbleY + bubbleHeight);
  context.lineTo(bubbleX + tailOffset + tailDirection * 40, bubbleY + bubbleHeight + 36);
  context.lineTo(bubbleX + tailOffset, bubbleY + bubbleHeight);
  context.lineTo(bubbleX + bubbleRadius, bubbleY + bubbleHeight);
  context.quadraticCurveTo(bubbleX, bubbleY + bubbleHeight, bubbleX, bubbleY + bubbleHeight - bubbleRadius);
  context.lineTo(bubbleX, bubbleY + bubbleRadius);
  context.quadraticCurveTo(bubbleX, bubbleY, bubbleX + bubbleRadius, bubbleY);
  context.closePath();
  context.fill();

  context.font = "24px 'Inter', system-ui, sans-serif";
  context.fillStyle = "#020617";
  context.textBaseline = "middle";
  context.textAlign = "left";

  const paddingX = 24;
  const paddingY = 30;
  const words = activeLine.text.split(" ");
  const linesOfText: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const testLine = currentLine.length ? `${currentLine} ${word}` : word;
    const metrics = context.measureText(testLine);
    if (metrics.width > bubbleWidth - paddingX * 2) {
      linesOfText.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    linesOfText.push(currentLine);
  }

  linesOfText.forEach((line, index) => {
    const lineY = bubbleY + paddingY + index * 32;
    context.fillText(line, bubbleX + paddingX, lineY);
  });
}
