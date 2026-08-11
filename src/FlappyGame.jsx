import { useState, useEffect, useRef, useCallback } from "react";

const GRAVITY = 0.5;
const JUMP = -9;
const PIPE_WIDTH = 60;
const PIPE_GAP = 150;
const PIPE_SPEED = 3;
const BIRD_X = 80;
const BIRD_SIZE = 32;
const GAME_W = 480;
const GAME_H = 560;
const GROUND_H = 60;

function generatePipe(x) {
  const minTop = 60;
  const maxTop = GAME_H - GROUND_H - PIPE_GAP - 60;
  const topH = Math.floor(Math.random() * (maxTop - minTop + 1)) + minTop;
  return { x, topH, scored: false, id: Math.random() };
}

export default function FlappyGame() {
  const [screen, setScreen] = useState("idle"); // idle | playing | dead
  const [renderTick, setRenderTick] = useState(0);

  const stateRef = useRef({
    birdY: GAME_H / 2 - 40,
    velY: 0,
    pipes: [generatePipe(GAME_W + 100), generatePipe(GAME_W + 100 + 220)],
    score: 0,
    best: 0,
    frame: 0,
  });

  const rafRef = useRef(null);
  const screenRef = useRef("idle");

  const jump = useCallback(() => {
    if (screenRef.current === "idle") {
      screenRef.current = "playing";
      setScreen("playing");
      stateRef.current.velY = JUMP;
      return;
    }
    if (screenRef.current === "dead") {
      const s = stateRef.current;
      s.birdY = GAME_H / 2 - 40;
      s.velY = 0;
      s.pipes = [generatePipe(GAME_W + 100), generatePipe(GAME_W + 100 + 220)];
      s.score = 0;
      s.frame = 0;
      screenRef.current = "playing";
      setScreen("playing");
      return;
    }
    stateRef.current.velY = JUMP;
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [jump]);

  useEffect(() => {
    const loop = () => {
      if (screenRef.current !== "playing") {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      const s = stateRef.current;
      s.velY += GRAVITY;
      s.birdY += s.velY;
      s.frame++;

      s.pipes = s.pipes.map((p) => ({ ...p, x: p.x - PIPE_SPEED }));

      if (s.pipes[0].x < -PIPE_WIDTH) {
        s.pipes.shift();
        s.pipes.push(generatePipe(s.pipes[0].x + 220));
      }

      s.pipes.forEach((p) => {
        if (!p.scored && p.x + PIPE_WIDTH < BIRD_X) {
          p.scored = true;
          s.score++;
          if (s.score > s.best) s.best = s.score;
        }
      });

      const bTop = s.birdY;
      const bBot = s.birdY + BIRD_SIZE;
      const bLeft = BIRD_X;
      const bRight = BIRD_X + BIRD_SIZE;
      const ground = GAME_H - GROUND_H;

      let dead = bTop < 0 || bBot > ground;

      for (const p of s.pipes) {
        const pLeft = p.x;
        const pRight = p.x + PIPE_WIDTH;
        if (bRight > pLeft + 5 && bLeft < pRight - 5) {
          if (bTop < p.topH || bBot > p.topH + PIPE_GAP) {
            dead = true;
          }
        }
      }

      if (dead) {
        screenRef.current = "dead";
        setScreen("dead");
      }

      setRenderTick((t) => t + 1);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const s = stateRef.current;
  const wingUp = Math.floor(s.frame / 8) % 2 === 0;
  const birdRot = Math.max(-30, Math.min(45, s.velY * 3));
  const ground = GAME_H - GROUND_H;

  const bgColors = ["#87CEEB", "#a8d8f0", "#c8eaff"];
  const cloudOffset = (s.frame * 0.3) % GAME_W;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "1.5rem 0",
        fontFamily: "var(--font-sans)",
        gap: "1rem",
      }}
    >
      <h2 className="sr-only">Flappy Bird game</h2>

      <div
        onClick={jump}
        style={{
          width: GAME_W,
          height: GAME_H,
          position: "relative",
          overflow: "hidden",
          borderRadius: "16px",
          border: "2px solid rgba(0,0,0,0.12)",
          cursor: "pointer",
          userSelect: "none",
          touchAction: "none",
          background: `linear-gradient(180deg, #87CEEB 0%, #b8e0f7 70%, #caeeff 100%)`,
          boxShadow: "0 4px 24px rgba(0,0,0,0.10)",
        }}
        onTouchStart={(e) => { e.preventDefault(); jump(); }}
      >
        {/* Clouds */}
        {[0, 1, 2].map((i) => {
          const cx = ((i * 160 - cloudOffset + GAME_W) % (GAME_W + 80)) - 40;
          const cy = [60, 100, 50][i];
          return (
            <div key={i} style={{ position: "absolute", left: cx, top: cy, pointerEvents: "none" }}>
              <svg width="90" height="40" viewBox="0 0 90 40">
                <ellipse cx="45" cy="28" rx="45" ry="14" fill="white" opacity="0.82" />
                <ellipse cx="30" cy="22" rx="22" ry="16" fill="white" opacity="0.82" />
                <ellipse cx="60" cy="20" rx="18" ry="14" fill="white" opacity="0.82" />
              </svg>
            </div>
          );
        })}

        {/* Pipes */}
        {s.pipes.map((p) => (
          <g key={p.id} style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
            {/* Top pipe */}
            <div style={{
              position: "absolute", left: p.x, top: 0, width: PIPE_WIDTH, height: p.topH,
              background: "linear-gradient(90deg, #4CAF50 0%, #66BB6A 40%, #388E3C 100%)",
              borderRadius: "0 0 6px 6px",
              border: "2px solid #2E7D32",
              boxSizing: "border-box",
            }}>
              <div style={{
                position: "absolute", bottom: 0, left: -4, right: -4, height: 18,
                background: "#43A047", border: "2px solid #2E7D32",
                borderRadius: "4px", boxSizing: "border-box",
              }} />
            </div>
            {/* Bottom pipe */}
            <div style={{
              position: "absolute", left: p.x, top: p.topH + PIPE_GAP, width: PIPE_WIDTH,
              height: GAME_H - p.topH - PIPE_GAP,
              background: "linear-gradient(90deg, #4CAF50 0%, #66BB6A 40%, #388E3C 100%)",
              borderRadius: "6px 6px 0 0",
              border: "2px solid #2E7D32",
              boxSizing: "border-box",
            }}>
              <div style={{
                position: "absolute", top: 0, left: -4, right: -4, height: 18,
                background: "#43A047", border: "2px solid #2E7D32",
                borderRadius: "4px", boxSizing: "border-box",
              }} />
            </div>
          </g>
        ))}

        {/* Ground */}
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0, height: GROUND_H,
          background: "linear-gradient(180deg, #8BC34A 0%, #7CB342 30%, #D4A843 30%, #C8993A 100%)",
          borderTop: "3px solid #558B2F",
        }} />

        {/* Bird */}
        <div style={{
          position: "absolute",
          left: BIRD_X,
          top: s.birdY,
          width: BIRD_SIZE,
          height: BIRD_SIZE,
          transform: `rotate(${birdRot}deg)`,
          transformOrigin: "center",
          pointerEvents: "none",
        }}>
          <svg viewBox="0 0 32 32" width={BIRD_SIZE} height={BIRD_SIZE}>
            {/* Body */}
            <ellipse cx="16" cy="17" rx="12" ry="11" fill="#FFCA28" />
            {/* Wing */}
            <ellipse
              cx={wingUp ? "13" : "14"}
              cy={wingUp ? "13" : "20"}
              rx="7" ry="4"
              fill="#FFA000"
              transform={wingUp ? "rotate(-30 13 13)" : "rotate(15 14 20)"}
            />
            {/* Eye */}
            <circle cx="21" cy="13" r="4" fill="white" />
            <circle cx="22" cy="13" r="2.2" fill="#1A1A2E" />
            <circle cx="22.8" cy="12.2" r="0.7" fill="white" />
            {/* Beak */}
            <path d="M24 16 L30 14 L28 18 Z" fill="#FF6F00" />
            {/* Cheek blush */}
            <ellipse cx="19" cy="18" rx="3" ry="2" fill="#FFB300" opacity="0.5" />
          </svg>
        </div>

        {/* Score */}
        {screen !== "idle" && (
          <div style={{
            position: "absolute", top: 20, left: 0, right: 0,
            textAlign: "center", fontSize: 36, fontWeight: 700,
            color: "white", textShadow: "0 2px 6px rgba(0,0,0,0.35)",
            pointerEvents: "none",
          }}>
            {s.score}
          </div>
        )}

        {/* Idle overlay */}
        {screen === "idle" && (
          <div style={{
            position: "absolute", inset: 0, display: "flex",
            flexDirection: "column", alignItems: "center", justifyContent: "center",
            gap: 12, pointerEvents: "none",
          }}>
            <div style={{
              background: "rgba(255,255,255,0.92)", borderRadius: 16,
              padding: "28px 40px", textAlign: "center",
              boxShadow: "0 4px 20px rgba(0,0,0,0.12)",
            }}>
              <div style={{ fontSize: 44, marginBottom: 4 }}>🐦</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#E65100", letterSpacing: 1 }}>Flappy Bird</div>
              <div style={{ fontSize: 14, color: "#555", marginTop: 12, lineHeight: 1.6 }}>
                Click / tap / Space to flap
              </div>
            </div>
          </div>
        )}

        {/* Dead overlay */}
        {screen === "dead" && (
          <div style={{
            position: "absolute", inset: 0, display: "flex",
            flexDirection: "column", alignItems: "center", justifyContent: "center",
            background: "rgba(0,0,0,0.35)",
          }}>
            <div style={{
              background: "rgba(255,255,255,0.96)", borderRadius: 16,
              padding: "28px 44px", textAlign: "center",
              boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
            }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#C62828", marginBottom: 12 }}>Game over</div>
              <div style={{ fontSize: 15, color: "#444", marginBottom: 4 }}>Score: <b>{s.score}</b></div>
              <div style={{ fontSize: 15, color: "#444", marginBottom: 20 }}>Best: <b>{s.best}</b></div>
              <div style={{
                background: "#FFCA28", borderRadius: 10, padding: "10px 28px",
                fontWeight: 600, fontSize: 15, color: "#5D4037", cursor: "pointer",
                pointerEvents: "all",
              }}
                onClick={(e) => { e.stopPropagation(); jump(); }}
              >
                Play again
              </div>
              <div style={{ fontSize: 12, color: "#999", marginTop: 10 }}>or click anywhere / press space</div>
            </div>
          </div>
        )}
      </div>

      <p style={{ fontSize: 13, color: "var(--color-text-secondary)", textAlign: "center" }}>
        Click, tap, or press <kbd style={{ background: "var(--color-background-secondary)", border: "1px solid var(--color-border-tertiary)", borderRadius: 4, padding: "1px 6px", fontSize: 12 }}>Space</kbd> to flap
      </p>
    </div>
  );
}
