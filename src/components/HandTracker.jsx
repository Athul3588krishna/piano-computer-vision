import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { HAND_CONNECTIONS, LANDMARKS } from '../utils/handGeometry.js';
import { KEYBOARD_ZONE, PIANO_KEYS } from '../utils/pianoMapping.js';
import { GESTURE_STATE } from '../utils/gestureDetection.js';

const KEY_TIPS = new Set([
  LANDMARKS.THUMB_TIP,
  LANDMARKS.INDEX_TIP,
  LANDMARKS.MIDDLE_TIP,
  LANDMARKS.RING_TIP,
  LANDMARKS.PINKY_TIP,
]);

/**
 * High-performance HTML5 Canvas overlay that renders:
 * - Translucent virtual piano strike zone guide at the bottom of the camera view
 * - Detected hand skeletons and 21 landmarks (color-coded Right=Cyan, Left=Violet)
 * - Active fingertip cursors with press/hover rings and note labels
 */
const HandTracker = React.forwardRef(function HandTracker({ showSkeleton = true }, ref) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    return () => observer.disconnect();
  }, []);

  useImperativeHandle(ref, () => ({
    clear() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },

    draw(results, pointerCursors = [], options = {}) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { mirrorX = true, isPlaying = false, guideNote = null } = options;

      ctx.clearRect(0, 0, w, h);

      // Draw translucent strike-zone piano guide overlay on the camera frame
      const zx = KEYBOARD_ZONE.left * w;
      const zy = KEYBOARD_ZONE.top * h;
      const zw = (KEYBOARD_ZONE.right - KEYBOARD_ZONE.left) * w;
      const zh = (KEYBOARD_ZONE.bottom - KEYBOARD_ZONE.top) * h;

      ctx.save();
      ctx.fillStyle = isPlaying ? 'rgba(6, 12, 22, 0.34)' : 'rgba(6, 12, 22, 0.18)';
      ctx.strokeStyle = isPlaying
        ? 'rgba(34, 211, 238, 0.55)'
        : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      ctx.roundRect(zx, zy, zw, zh, 10 * dpr);
      ctx.fill();
      ctx.stroke();

      // White key dividers inside camera zone
      const keyW = zw / PIANO_KEYS.totalWhite;
      ctx.font = `${Math.max(9, Math.round(10 * dpr))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';

      PIANO_KEYS.whiteKeys.forEach((wk, i) => {
        const kx = zx + i * keyW;
        const isHovered = pointerCursors.some((c) => c.hoveredNote === wk.note);
        const isPressed = pointerCursors.some((c) => c.activeNote === wk.note);
        const isGuide = guideNote === wk.note;

        if (isPressed) {
          ctx.fillStyle = 'rgba(34, 211, 238, 0.42)';
          ctx.fillRect(kx, zy, keyW, zh);
        } else if (isGuide) {
          ctx.fillStyle = 'rgba(167, 139, 250, 0.32)';
          ctx.fillRect(kx, zy, keyW, zh);
        } else if (isHovered) {
          ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
          ctx.fillRect(kx, zy, keyW, zh);
        }

        if (i > 0) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.lineWidth = 1 * dpr;
          ctx.beginPath();
          ctx.moveTo(kx, zy);
          ctx.lineTo(kx, zy + zh);
          ctx.stroke();
        }

        ctx.fillStyle = isPressed
          ? '#ecfeff'
          : isGuide
            ? '#ede9fe'
            : 'rgba(226, 232, 240, 0.6)';
        ctx.fillText(wk.note, kx + keyW / 2, zy + zh - 7 * dpr);
      });

      // Black key visual strips inside upper 58% of camera strike zone
      PIANO_KEYS.blackKeys.forEach((bk) => {
        const bx = zx + (bk.leftPct / 100) * zw;
        const bw = ((bk.rightPct - bk.leftPct) / 100) * zw;
        const bh = zh * 0.58;
        const isPressed = pointerCursors.some((c) => c.activeNote === bk.note);
        const isGuide = guideNote === bk.note;

        ctx.fillStyle = isPressed
          ? 'rgba(34, 211, 238, 0.78)'
          : isGuide
            ? 'rgba(167, 139, 250, 0.7)'
            : 'rgba(5, 7, 12, 0.58)';
        ctx.fillRect(bx, zy, bw, bh);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1 * dpr;
        ctx.strokeRect(bx, zy, bw, bh);
      });

      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.font = `600 ${Math.round(10 * dpr)}px "Inter", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(
        isPlaying ? 'AIR PIANO STRIKE ZONE — TAP DOWN TO PLAY' : 'ALIGN HANDS IN ZONE & CLICK START PLAYING',
        zx + 8 * dpr,
        zy - 7 * dpr
      );
      ctx.restore();

      // Draw skeletons & landmarks
      if (showSkeleton && results?.landmarks?.length) {
        results.landmarks.forEach((landmarks, handIdx) => {
          const handedness = results.handednesses?.[handIdx]?.[0]?.categoryName || 'Right';
          const isLeft = handedness === 'Left';
          const primaryColor = isLeft ? '#a78bfa' : '#22d3ee';
          const glowColor = isLeft ? 'rgba(167, 139, 250, 0.55)' : 'rgba(34, 211, 238, 0.55)';

          const toPx = (pt) => ({
            x: (mirrorX ? 1 - pt.x : pt.x) * w,
            y: pt.y * h,
          });

          // Bones
          ctx.save();
          ctx.strokeStyle = primaryColor;
          ctx.lineWidth = 2.4 * dpr;
          ctx.lineCap = 'round';
          ctx.shadowColor = glowColor;
          ctx.shadowBlur = 8 * dpr;

          for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
            const p1 = toPx(landmarks[startIdx]);
            const p2 = toPx(landmarks[endIdx]);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }

          // Landmarks
          ctx.shadowBlur = 0;
          landmarks.forEach((pt, idx) => {
            const p = toPx(pt);
            const isTip = KEY_TIPS.has(idx);
            ctx.beginPath();
            ctx.arc(p.x, p.y, (isTip ? 5 : 3.1) * dpr, 0, Math.PI * 2);
            ctx.fillStyle = isTip ? '#ffffff' : primaryColor;
            ctx.fill();
            if (isTip) {
              ctx.lineWidth = 1.8 * dpr;
              ctx.strokeStyle = primaryColor;
              ctx.stroke();
            }
          });
          ctx.restore();
        });
      }

      // Draw active fingertip gesture cursors
      pointerCursors.forEach((cursor) => {
        const cx = cursor.x * w;
        const cy = cursor.y * h;
        const isPressed = cursor.state === GESTURE_STATE.PRESSED;
        const isLeft = cursor.handedness === 'Left';
        const color = isPressed ? '#fbbf24' : isLeft ? '#a78bfa' : '#22d3ee';

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, (isPressed ? 16 : 11) * dpr, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = (isPressed ? 3 : 2) * dpr;
        ctx.fillStyle = isPressed ? 'rgba(251, 191, 36, 0.25)' : 'rgba(34, 211, 238, 0.1)';
        ctx.fill();
        ctx.stroke();

        const label = cursor.activeNote || cursor.hoveredNote;
        if (label) {
          ctx.font = `700 ${Math.round(11 * dpr)}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillStyle = isPressed ? '#fef3c7' : '#ecfeff';
          ctx.fillText(label, cx, cy - 19 * dpr);
        }
        ctx.restore();
      });
    },
  }));

  return <canvas ref={canvasRef} className="camera-canvas" aria-hidden="true" />;
});

export default HandTracker;
