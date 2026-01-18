"use client";

import { useMemo, useRef, useState } from "react";

const GRID_SIZE = 6;
const TOTAL_MM = 3660;
const CELL_MM = TOTAL_MM / GRID_SIZE; // 610 mm per cell
const WALL_MM = 45;
const WALL_PERCENT = (WALL_MM / TOTAL_MM) * 100; // ~1.23%

type RobotPlacement = {
  xPct: number; // 0-100 across width
  yPct: number; // 0-100 down height (top-origin for overlay math)
};

type Pose = {
  x: number; // mm
  y: number; // mm
  theta: number; // degrees
};

type Step = {
  dx: number;
  dy: number;
  dtheta: number;
  target: Pose;
};

const ORIENTATIONS = [0, 90, 180, 270] as const;

export default function Home() {
  const [robotWidth, setRobotWidth] = useState<number>(300);
  const [robotHeight, setRobotHeight] = useState<number>(300);
  const [orientation, setOrientation] = useState<(typeof ORIENTATIONS)[number]>(0);
  const [placement, setPlacement] = useState<RobotPlacement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startPose, setStartPose] = useState<Pose | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const coordinateText = useMemo(
    () => `${TOTAL_MM}mm × ${TOTAL_MM}mm • ${GRID_SIZE} × ${GRID_SIZE} cells • ${CELL_MM}mm per cell`,
    []
  );

  const percentFromEvent = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const clamp = (v: number) => Math.max(0, Math.min(100, v));
    return { xPct: clamp(x), yPct: clamp(y) };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = percentFromEvent(e);
    if (!p) return;
    const absX = (p.xPct / 100) * TOTAL_MM;
    const absY = (p.yPct / 100) * TOTAL_MM;

    if (!startPose) {
      const pose: Pose = { x: absX, y: absY, theta: orientation };
      setStartPose(pose);
      setSteps([]);
    } else {
      const prev = steps.length ? steps[steps.length - 1].target : startPose;
      const newPose: Pose = { x: absX, y: absY, theta: orientation };
      const dx = newPose.x - prev.x;
      const dy = newPose.y - prev.y;
      const dtheta = newPose.theta - prev.theta;
      setSteps((prevSteps) => [...prevSteps, { dx, dy, dtheta, target: newPose }]);
    }

    setPlacement(p);
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const p = percentFromEvent(e);
    if (!p) return;
    setPlacement(p);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      setIsDragging(false);
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const mmForCell = (index: number) => Math.round(index * CELL_MM);
  const mmToPct = (mm: number) => (mm / TOTAL_MM) * 100;

  const poses = useMemo(() => {
    if (!startPose) return [] as Pose[];
    const list: Pose[] = [startPose];
    steps.forEach((step) => list.push(step.target));
    return list;
  }, [startPose, steps]);

  const handleClearPath = () => {
    setSteps([]);
    setStartPose(null);
    setPlacement(null);
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 antialiased dark:bg-black dark:text-zinc-50">
      <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-8 px-6 py-10 lg:flex-row lg:gap-10 lg:px-10">
        <section className="w-full rounded-2xl border border-zinc-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900 lg:w-1/5">
          <h1 className="text-2xl font-semibold">Robot Planner</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{coordinateText}</p>

          <div className="mt-6 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700 dark:text-zinc-200">
                Width (mm)
                <input
                  type="number"
                  min={100}
                  max={800}
                  step={10}
                  value={robotWidth}
                  onChange={(e) => setRobotWidth(Math.max(100, Math.min(800, Number(e.target.value) || 0)))}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-normal text-zinc-800 shadow-sm transition focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700 dark:text-zinc-200">
                Height (mm)
                <input
                  type="number"
                  min={100}
                  max={800}
                  step={10}
                  value={robotHeight}
                  onChange={(e) => setRobotHeight(Math.max(100, Math.min(800, Number(e.target.value) || 0)))}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-normal text-zinc-800 shadow-sm transition focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
              </label>
            </div>

            <div>
              <h2 className="text-sm font-medium text-zinc-600 dark:text-zinc-300">Orientation</h2>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {ORIENTATIONS.map((deg) => (
                  <button
                    key={deg}
                    onClick={() => setOrientation(deg)}
                    className={`flex items-center justify-center rounded-xl border px-2 py-2 text-sm font-semibold transition dark:border-zinc-700 ${
                      orientation === deg
                        ? "border-amber-500/80 bg-amber-50 text-amber-700 dark:border-amber-400/70 dark:bg-amber-500/10 dark:text-amber-100"
                        : "bg-white text-zinc-700 hover:-translate-y-px hover:shadow-sm dark:bg-zinc-800 dark:text-zinc-200"
                    }`}
                    aria-label={`Facing ${deg} degrees`}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-3 text-sm leading-6 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/50 dark:text-zinc-300">
              <p className="font-semibold text-zinc-800 dark:text-zinc-100">How to use</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                <li>Adjust robot width/height (default 300×300mm).</li>
                <li>Select an orientation in 90° steps.</li>
                <li>Click the field to set the start pose (0,0,0). Each further click adds a relative step.</li>
                <li>Steps are stored as (Δx, Δy, Δθ) relative to the previous pose.</li>
              </ol>
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-200">Tip: Use Reset to clear start and steps.</p>
            </div>
          </div>
        </section>

        <section className="flex w-full rounded-2xl flex-1 flex-col gap-4 border border-zinc-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">Placement grid</h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Click to set start, then click to add waypoints. Deltas are stored relative to the previous pose.
              </p>
            </div>
            <div className="hidden gap-2 text-xs text-zinc-500 sm:flex">
              <span className="rounded-full bg-amber-100 px-3 py-1 font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-100">
                {placement ? "Robot placed" : "Not placed"}
              </span>
            </div>
          </div>

          <div className="relative w-full flex-1">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-full max-w-4xl flex-1">
                <div className="relative aspect-square w-full overflow-visible border border-zinc-300 bg-zinc-200 shadow-inner dark:border-zinc-800 dark:bg-zinc-900">
                  {/* Wall bands (45mm) around the mat - solid white, no shadow */}
                  <div className="pointer-events-none absolute inset-0" aria-hidden>
                    <div className="absolute inset-0 rounded-2xl border border-white/90 dark:border-white" />
                    <div
                      className="absolute left-0 top-0 h-full bg-white"
                      style={{ width: `${WALL_PERCENT}%` }}
                    />
                    <div
                      className="absolute right-0 top-0 h-full bg-white"
                      style={{ width: `${WALL_PERCENT}%` }}
                    />
                    <div
                      className="absolute left-0 top-0 w-full bg-white"
                      style={{ height: `${WALL_PERCENT}%` }}
                    />
                    <div
                      className="absolute bottom-0 left-0 w-full bg-white"
                      style={{ height: `${WALL_PERCENT}%` }}
                    />
                  </div>

                  {/* Background grid lines using CSS gradients */}
                  <div
                    className="absolute inset-0 opacity-60 dark:opacity-70"
                    style={{
                      backgroundImage: `linear-gradient(to right, rgba(0,0,0,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.08) 1px, transparent 1px)`,
                      backgroundSize: `${100 / GRID_SIZE}% ${100 / GRID_SIZE}%`,
                    }}
                  />

                  {/* Stock field objects */}
                  <FieldObjects mmToPct={mmToPct} />

                  {/* Middle line (center of the field) */}
                  <div className="pointer-events-none absolute inset-0" aria-hidden>
                    <div className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-white/90 mix-blend-screen opacity-90 dark:bg-white" />
                  </div>

                  {/* Pronounced grid boundary */}
                  <div className="pointer-events-none absolute inset-0 border-2 border-zinc-600/70" aria-hidden />

                  {/* Axes labels outside the wall area */}
                  <div className="pointer-events-none absolute left-0 top-0 flex h-full -translate-x-full -ml-3 flex-col justify-between pr-1 text-[10px] text-zinc-500 dark:text-zinc-400">
                    {Array.from({ length: GRID_SIZE + 1 }).map((_, idx) => (
                      <span key={`y-${idx}`}>{mmForCell(GRID_SIZE - idx)} mm</span>
                    ))}
                  </div>
                  <div className="pointer-events-none absolute bottom-0 left-0 flex w-full translate-y-full pt-1 text-[10px] text-zinc-500 dark:text-zinc-400">
                    <div className="flex w-full justify-between">
                      {Array.from({ length: GRID_SIZE + 1 }).map((_, idx) => (
                        <span key={`x-${idx}`}>{mmForCell(idx)} mm</span>
                      ))}
                    </div>
                  </div>

                  {/* Interactive cells */}
                  {/* Grid overlay for visual guide only */}
                  <div className="absolute inset-0 grid grid-cols-6 grid-rows-6" aria-hidden>
                    {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, index) => (
                      <div key={index} className="border border-transparent" />
                    ))}
                  </div>

                  {/* Path preview */}
                  {poses.length > 1 && (
                    <svg className="pointer-events-none absolute inset-0" viewBox="0 0 100 100" preserveAspectRatio="none">
                      <polyline
                        fill="none"
                        stroke="rgb(59 130 246)"
                        strokeWidth={0.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={poses
                          .map((p) => `${mmToPct(p.x)},${mmToPct(p.y)}`)
                          .join(" ")}
                      />
                      {poses.map((p, idx) => (
                        <g key={`pose-${idx}`}>
                          <circle cx={mmToPct(p.x)} cy={mmToPct(p.y)} r={0.7} fill="rgb(59 130 246)" />
                          {idx > 0 && (
                            <text x={mmToPct(p.x) + 0.6} y={mmToPct(p.y) - 0.6} fontSize={2} fill="#1d4ed8">
                              {idx}
                            </text>
                          )}
                        </g>
                      ))}
                    </svg>
                  )}

                  {/* Pointer layer for free placement */}
                  <div
                    ref={gridRef}
                    className="absolute inset-0 cursor-crosshair"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerUp}
                    title="Click to set start, then click to add steps"
                  />

                  {/* Robot footprint */}
                  {placement && (
                    <RobotOverlay
                      xPct={placement.xPct}
                      yPct={placement.yPct}
                      widthMm={robotWidth}
                      heightMm={robotHeight}
                      orientation={orientation}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 text-sm text-zinc-600 dark:text-zinc-300 sm:grid-cols-2">
            <div className="rounded-xl border border-zinc-200 bg-white/70 p-3 dark:border-zinc-800 dark:bg-zinc-800/50">
              <p className="text-xs uppercase tracking-wide text-zinc-400">Placement</p>
              {placement ? (
                <div className="mt-2 space-y-1 text-sm text-zinc-700 dark:text-zinc-200">
                  <p>Position: {Math.round((placement.xPct / 100) * TOTAL_MM)}mm, {Math.round((placement.yPct / 100) * TOTAL_MM)}mm</p>
                  <p>Orientation: {orientation}°</p>
                  <p>Size: {robotWidth}mm × {robotHeight}mm</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Click to set start, then click to add steps.</p>
                </div>
              ) : (
                <p className="mt-2 text-sm text-zinc-400">No robot placed yet.</p>
              )}
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white/70 p-3 text-sm dark:border-zinc-800 dark:bg-zinc-800/50">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wide text-zinc-400">Relative steps</p>
                <button
                  onClick={handleClearPath}
                  className="rounded-md bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-700 transition hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  Reset
                </button>
              </div>
              {startPose ? (
                <div className="mt-2 space-y-2">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Start: (0,0,0)</p>
                  {steps.length === 0 && <p className="text-sm text-zinc-400">No steps yet.</p>}
                  <ol className="space-y-2 text-sm text-zinc-700 dark:text-zinc-200">
                    {steps.map((s, idx) => (
                      <li key={idx} className="rounded-lg border border-zinc-200 bg-white px-2 py-2 shadow-sm dark:border-zinc-700 dark:bg-zinc-800">
                        <div className="flex items-center justify-between text-xs uppercase text-zinc-500 dark:text-zinc-400">
                          <span>Step {idx + 1}</span>
                          <span>Δθ {Math.round(s.dtheta)}°</span>
                        </div>
                        <div className="mt-1 text-sm">
                          Δx {Math.round(s.dx)}mm, Δy {Math.round(s.dy)}mm
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : (
                <p className="mt-2 text-sm text-zinc-400">Click the field to set the start pose.</p>
              )}
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white/70 p-3 text-sm dark:border-zinc-800 dark:bg-zinc-800/50">
              <p className="text-xs uppercase tracking-wide text-zinc-400">Stock elements</p>
              <ul className="mt-2 space-y-1 text-zinc-700 dark:text-zinc-200">
                <li>Parking zones: 500×500mm at midpoints on left/right edges.</li>
                <li>Tubes: Ø200mm at y=610mm & 3050mm on both edges.</li>
                <li>Middle bars: 1220–2440mm spans at y=610mm & 3050mm.</li>
              </ul>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

type FieldObjectsProps = {
  mmToPct: (mm: number) => number;
};

function FieldObjects({ mmToPct }: FieldObjectsProps) {
  const parkingZones = [
    { leftMm: 0, topMm: (TOTAL_MM - 500) / 2, widthMm: 500, heightMm: 500, label: "Start" },
    { leftMm: TOTAL_MM - 500, topMm: (TOTAL_MM - 500) / 2, widthMm: 500, heightMm: 500, label: "Start" },
  ];

  const tubeRadius = 100; // diameter 200mm
  const tubeCenters = [
    { xMm: tubeRadius, yMm: 610 },
    { xMm: TOTAL_MM - tubeRadius, yMm: 610 },
    { xMm: tubeRadius, yMm: 3050 },
    { xMm: TOTAL_MM - tubeRadius, yMm: 3050 },
  ];

  const barHeight = 150;
  const bars = [
    { leftMm: 1220, topMm: Math.max(0, 610 - barHeight / 2), widthMm: 1220, heightMm: barHeight },
    { leftMm: 1220, topMm: Math.max(0, 3050 - barHeight / 2), widthMm: 1220, heightMm: barHeight },
  ];

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {parkingZones.map((zone, idx) => (
        <div
          key={`zone-${idx}`}
          className="absolute rounded-lg border-2 border-blue-400/80 bg-blue-300/25 backdrop-blur-sm"
          style={{
            left: `${mmToPct(zone.leftMm)}%`,
            top: `${mmToPct(zone.topMm)}%`,
            width: `${mmToPct(zone.widthMm)}%`,
            height: `${mmToPct(zone.heightMm)}%`,
          }}
        >
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-semibold text-blue-900 dark:text-blue-100">
            {zone.label}
          </div>
        </div>
      ))}

      {tubeCenters.map((tube, idx) => (
        <div
          key={`tube-${idx}`}
          className="absolute rounded-full border-2 border-emerald-500/80 bg-emerald-300/30 shadow-[0_0_0_1px_rgba(16,185,129,0.2)]"
          style={{
            left: `${mmToPct(tube.xMm - tubeRadius)}%`,
            top: `${mmToPct(tube.yMm - tubeRadius)}%`,
            width: `${mmToPct(tubeRadius * 2)}%`,
            height: `${mmToPct(tubeRadius * 2)}%`,
          }}
        />
      ))}

      {bars.map((bar, idx) => (
        <div
          key={`bar-${idx}`}
          className="absolute rounded-sm border-2 border-amber-600/80 bg-amber-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.12)]"
          style={{
            left: `${mmToPct(bar.leftMm)}%`,
            top: `${mmToPct(bar.topMm)}%`,
            width: `${mmToPct(bar.widthMm)}%`,
            height: `${mmToPct(bar.heightMm)}%`,
          }}
        />
      ))}
    </div>
  );
}

type RobotOverlayProps = {
  xPct: number;
  yPct: number;
  widthMm: number;
  heightMm: number;
  orientation: (typeof ORIENTATIONS)[number];
};

function RobotOverlay({ xPct, yPct, widthMm, heightMm, orientation }: RobotOverlayProps) {
  const widthPct = (widthMm / TOTAL_MM) * 100;
  const heightPct = (heightMm / TOTAL_MM) * 100;

  const leftPct = xPct - widthPct / 2;
  const topPct = yPct - heightPct / 2;

  return (
    <div
      className="pointer-events-none absolute"
      style={{ left: `${leftPct}%`, top: `${topPct}%`, width: `${widthPct}%`, height: `${heightPct}%` }}
    >
      <div
        className="relative h-full w-full rounded-md border-2 border-amber-500/80 bg-amber-400/30 shadow-[0_8px_16px_rgba(0,0,0,0.18)] backdrop-blur-sm"
        style={{ transform: `rotate(${orientation}deg)` }}
      >
        <div className="absolute inset-2 rounded border border-white/70" />
        <div className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded bg-white/80 text-center text-[10px] font-semibold text-amber-700 shadow">
          Bot
        </div>
        <div className="absolute left-1/2 top-1.5 h-5 w-1 -translate-x-1/2 bg-amber-600" />
  <div className="absolute left-1/2 top-0 -translate-x-1/2 border-l-[6px] border-r-[6px] border-b-10 border-l-transparent border-r-transparent border-b-amber-600" />
      </div>
    </div>
  );
}
