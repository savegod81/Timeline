'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MONTH_COLORS } from './colors';
import { MonthBackground } from './MonthBackground';

// Simile Timeline (classic 2.x) is vendored under public/timeline (see README.txt).
const LIB_BASE = '/timeline';
const LIB_FILES = ['bundle.js', 'strings-en.js', 'labellers-en.js'];

declare const T: any; // Simile Timeline global type declaration

type ScaleKey = 'year' | 'month' | 'week' | 'day';

interface ScaleConfig {
  key: ScaleKey;
  label: string;
  unit: string;   // key into Timeline.DateTime (e.g. 'MONTH')
  px: number;     // intervalPixels for the primary band
  ovUnit: string; // overview (context) band unit
  ovPx: number;   // overview band intervalPixels
}

// Primary band zoom + a coarser overview band for context
const SCALES: ScaleConfig[] = [
  { key: 'year',  label: 'Year',  unit: 'YEAR',  px: 400, ovUnit: 'YEAR',  ovPx: 400 },
  { key: 'month', label: 'Month', unit: 'MONTH', px: 100, ovUnit: 'YEAR',  ovPx: 300 },
  { key: 'week',  label: 'Week',  unit: 'WEEK',  px: 120, ovUnit: 'MONTH', ovPx: 150 },
  { key: 'day',   label: 'Day',   unit: 'DAY',   px: 40,  ovUnit: 'MONTH', ovPx: 150 },
];

function byKey(key: ScaleKey): ScaleConfig {
  return SCALES.find((s) => s.key === key) || SCALES[1];
}

function injectStylesheet(href: string) {
  if (document.querySelector(`link[href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}

let libPromise: Promise<any> | null = null;

function loadTimelineLib(): Promise<any> {
  if (!libPromise) {
    libPromise = (async () => {
      const win = window as any;
      win.Timeline = win.Timeline || {};
      win.Timeline.Platform = win.Timeline.Platform || {};
      injectStylesheet(`${LIB_BASE}/bundle.css`);
      for (const file of LIB_FILES) {
        await loadScriptOnce(`${LIB_BASE}/${file}`);
      }
      win.Timeline.Platform.clientLocale = 'en';
      win.Timeline.Platform.serverLocale = 'en';
      win.Timeline.urlPrefix = 'https://simile.mit.edu/timeline/api/';
      return win.Timeline;
    })();
  }
  return libPromise;
}

interface TimelineWrapperProps {
  events: any[];
  onDateClick: (date: Date) => void;
  onEventClick: (event: any) => void;
  onEventCreate: (event: any) => Promise<void>;
  onEventUpdate: (event: any) => Promise<void>;
  onEventDelete: (event: any) => Promise<void>;
}

export function TimelineWrapper({ events, onDateClick }: TimelineWrapperProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timelineRef = useRef<any>(null);
  const sourceRef = useRef<any>(null);
  const eventsRef = useRef(events);
  const onDateClickRef = useRef(onDateClick);
  const builtScaleRef = useRef<ScaleKey>('year');
  const scaleRef = useRef<ScaleKey>('year');
  const [scale, setScale] = useState<ScaleKey>('year');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => { eventsRef.current = events; }, [events]);
  useEffect(() => { onDateClickRef.current = onDateClick; }, [onDateClick]);
  useEffect(() => { scaleRef.current = scale; }, [scale]);

  const renderEvents = useCallback(() => {
    const T = (window as any).Timeline;
    const source = sourceRef.current;
    const tl = timelineRef.current;
    if (!T || !source || !tl) return;
    source.clear();

    eventsRef.current.forEach((ev) => {
      const start = new Date(ev.startDate);
      const end = ev.endDate ? new Date(ev.endDate) : start;
      source.add(new T.DefaultEventSource.Event(
        start, end, null, null, false,
        ev.title || '', ev.description || '',
        '', '', '', ev.category?.color || null, null,
      ));
    });

    // Add custom decorator after events are added
    tl.ready = function () {
      const band = tl.getBand(0);
      if (!band) return;

      // Custom paint function for cubism-style events
      const originalPaint = band.eventPainter.paintEvents.bind(band.eventPainter);

      band.eventPainter.paintEvents = function (ctx: CanvasRenderingContext2D, time: any, visibleArea: any) {
        // First call default painting
        originalPaint(ctx, time, visibleArea);

        // Then overlay custom styling
        const events = this.getEventSource().getEvents();
        for (let i = 0; i < events.length; i++) {
          const event = events[i];
          if (!event || !event.getStart() || !event.getEnd()) continue;

          const left = event.getPixelBound(0).left;
          const right = event.getPixelBound(1).right;
          const width = right - left;
          const height = ctx.canvas.height || 50;
          const centerY = height / 2;

          const startDate = new Date(event.getStart());
          const endDate = new Date(event.getEnd());
          const isOneDayEvent = startDate.toDateString() === endDate.toDateString();
          const title = event.getTitle();
          const color = event.getColor() || '#45B7D1';

          if (isOneDayEvent) {
            // One-day event: red bubble
            const radius = Math.max(8, width / 2);
            ctx.beginPath();
            ctx.arc(left + width / 2, centerY, radius, 0, Math.PI * 2);
            ctx.fillStyle = '#FF6B6B';
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Title text
            if (width > 50 && title) {
              ctx.fillStyle = '#fff';
              ctx.font = 'bold 11px Arial';
              ctx.textAlign = 'center';
              ctx.fillText(title.substring(0, 12), left + width / 2, centerY + 4);
            }
          } else {
            // Duration event: blue bar
            const barHeight = Math.min(20, height * 0.6);
            ctx.beginPath();
            ctx.roundRect(left, centerY - barHeight / 2, width, barHeight, 5);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Title text
            if (width > 60 && title) {
              ctx.fillStyle = '#fff';
              ctx.font = 'bold 11px Arial';
              ctx.textAlign = 'center';
              ctx.fillText(title.substring(0, 20), left + width / 2, centerY + 4);
            }
          }
        }
      };

      // Also update the context for overview band
      const overviewBand = tl.getBand(1);
      if (overviewBand) {
        const overviewPaint = overviewBand.eventPainter.paintEvents.bind(overviewBand.eventPainter);
        overviewBand.eventPainter.paintEvents = function (ctx: CanvasRenderingContext2D, time: any, visibleArea: any) {
          overviewPaint(ctx, time, visibleArea);
          // Simplified version for overview
          const events = this.getEventSource().getEvents();
          for (let i = 0; i < events.length; i++) {
            const event = events[i];
            if (!event || !event.getStart() || !event.getEnd()) continue;
            const left = event.getPixelBound(0).left;
            const right = event.getPixelBound(1).right;
            const width = right - left;
            if (width > 2) {
              ctx.beginPath();
              ctx.roundRect(left, 5, width, 35, 5);
              ctx.fillStyle = event.getColor() || '#45B7D1';
              ctx.fill();
            }
          }
        };
      }
    };

    tl.paint();
  }, []);

  const attachListeners = useCallback((tl: any, container: HTMLElement) => {
    const onResize = () => tl.layout();
    window.addEventListener('resize', onResize);
    // Changed from single click to double click for event creation
    const onDoubleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const bandEl = target.closest('.timeline-band') as HTMLElement | null;
      if (!bandEl || !container.contains(target)) return;
      const band = tl.getBand(0);
      const x = e.clientX - bandEl.getBoundingClientRect().left;
      onDateClickRef.current(band.pixelOffsetToDate(band.getViewOffset() + x));
    };
    container.addEventListener('dblclick', onDoubleClick);
    (container as any).__timelineCleanup = () => {
      window.removeEventListener('resize', onResize);
      container.removeEventListener('dblclick', onDoubleClick);
    };
  }, []);

  const disposeTimeline = useCallback(() => {
    const container = containerRef.current as any;
    if (container) {
      container.__timelineCleanup?.();
      container.__timelineCleanup = undefined;
    }
    if (timelineRef.current) {
      try { timelineRef.current.dispose(); } catch { /* ignore */ }
    }
    timelineRef.current = null;
    sourceRef.current = null;
  }, []);

  const buildTimeline = useCallback((cfg: ScaleConfig) => {
    const T = (window as any).Timeline;
    const container = containerRef.current;
    if (!T || !container) return;

    const source = new T.DefaultEventSource();
    sourceRef.current = source;

    const primary = T.createBandInfo({
      width: '70%',
      intervalUnit: T.DateTime[cfg.unit],
      intervalPixels: cfg.px,
      trackHeight: 50,
      trackGap: 10,
      eventSource: source,
      date: new Date(),
    });
    const overview = T.createBandInfo({
      width: '30%',
      intervalUnit: T.DateTime[cfg.ovUnit],
      intervalPixels: cfg.ovPx,
      trackHeight: 50,
      trackGap: 10,
      eventSource: new T.DefaultEventSource(),
      date: new Date(),
    });
    overview.syncWith = 0;
    overview.highlight = true;
    overview.eventPainter.setLayout(primary.eventPainter.getLayout());

    timelineRef.current = T.create(container, [primary, overview]);
    builtScaleRef.current = cfg.key;
    attachListeners(timelineRef.current, container);
    renderEvents();
  }, [attachListeners, renderEvents]);

  // Add colored vertical bands for each month in Year view
  const addYearBackgrounds = useCallback((container: HTMLElement) => {
    if (!container || !timelineRef.current) return;

    console.log('[addYearBackgrounds] Called');

    // Clear existing color bands first
    document.querySelectorAll('.month-color-band').forEach(el => el.remove());

    const percentage = 100 / 12;

    MONTH_COLORS.forEach((color, monthIndex) => {
      const bandWidth = percentage - (percentage/8);

      // Create the colored background band for this month
      const monthBand = document.createElement('div');
      monthBand.className = 'month-color-band';
      monthBand.style.cssText = `
        position: absolute;
        top: 0;
        left: ${monthIndex * percentage}%;
        width: ${bandWidth}%;
        height: 100%;
        background-color: ${color};
        opacity: 0.6;
        pointer-events: none;
      `;

      // Add month number label on top of the colored band
      const monthLabel = document.createElement('div');
      monthLabel.className = 'month-number-label';
      monthLabel.style.cssText = `
        position: absolute;
        top: 35%;
        left: 50%;
        transform: translate(-50%, -50%);
        font-size: 18px;
        font-weight: bold;
        color: #fff;
        text-shadow: 1px 1px 3px rgba(0,0,0,0.5);
        background-color: rgba(0,0,0,0.2);
        padding: 8px 12px;
        border-radius: 6px;
        box-shadow: 0 3px 10px rgba(0,0,0,0.4);
      `;
      monthLabel.textContent = `${monthIndex + 1}`;

      monthBand.appendChild(monthLabel);
      container.appendChild(monthBand);
    });

    // Add legend at bottom
    const legend = document.createElement('div');
    legend.className = 'year-legend';
    legend.style.cssText = `
      position: absolute;
      bottom: 5px;
      left: 10px;
      font-size: 13px;
      color: #333;
      background: rgba(255,255,255,0.95);
      padding: 6px 10px;
      border-radius: 4px;
      font-weight: bold;
    `;
    legend.textContent = `${new Date().getFullYear()} Months`;
    container.appendChild(legend);

    console.log('[addYearBackgrounds] Created bands');
  }, []);

  // Remove year background colors when leaving Year mode (obsolete - using React conditional rendering)
  const clearYearBackgrounds = useCallback((_container: HTMLElement) => {
    // No-op - colors are now rendered via React conditional rendering
  }, []);

  // Build the timeline once the library is ready; tear down on unmount.
  useEffect(() => {
    let disposed = false;
    loadTimelineLib()
      .then(() => {
        if (disposed) return;
        buildTimeline(byKey(scaleRef.current));
        setStatus('ready');
      })
      .catch((err) => {
        if (!disposed) { setError(err?.message || String(err)); setStatus('error'); }
      });
    return () => { disposed = true; disposeTimeline(); };
  }, [buildTimeline, disposeTimeline]);

  // Handle background colors when scale changes - more aggressive timing
  useEffect(() => {
    const container = containerRef.current;
    console.log('[color useEffect] scale changed to:', scale, 'container:', !!container, 'timeline:', !!timelineRef.current);

    if (scale === 'year') {
      // Try multiple times with increasing delays
      setTimeout(() => {
        console.log('[color useEffect] Attempt 1 at adding backgrounds');
        addYearBackgrounds(container!);
      }, 100);
      setTimeout(() => {
        console.log('[color useEffect] Attempt 2 at adding backgrounds');
        addYearBackgrounds(container!);
      }, 500);
      setTimeout(() => {
        console.log('[color useEffect] Attempt 3 at adding backgrounds');
        addYearBackgrounds(container!);
      }, 1000);
    } else {
      if (container) clearYearBackgrounds(container);
    }
  }, [scale, addYearBackgrounds, clearYearBackgrounds]);

  // Rebuild when the user switches the time scale.
  useEffect(() => {
    if (!timelineRef.current || builtScaleRef.current === scale) return;
    buildTimeline(byKey(scale));
  }, [scale, buildTimeline]);

  // Keep events in sync when the list changes.
  useEffect(() => {
    if (timelineRef.current) renderEvents();
  }, [events, renderEvents]);

  if (status === 'error') {
    return (
      <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700">
        The timeline could not be loaded: {error}
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Scale selector */}
      <div className="mb-3 flex flex-wrap items-center gap-3" style={{ zIndex: 10, position: 'relative' }}>
        <span className="text-sm font-medium text-gray-700">Time scale</span>
        <div className="inline-flex overflow-hidden rounded-md border border-gray-300">
          {SCALES.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setScale(s.key)}
              className={
                'px-3 py-1.5 text-sm transition-colors ' +
                (scale === s.key
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100')
              }
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative" style={{ zIndex: 5 }}>
        {/* Timeline container wrapper */}
        <div className="timeline-wrapper">
          {(scale === 'year' || scale === 'day') && <MonthBackground scale={scale} />}

          {/* Timeline container */}
          <div
            ref={containerRef}
            className="timeline-container"
            style={{
              width: '100%',
              height: '500px',
              border: '1px solid #ccc',
              background: '#fff'
            }}
          />
          {status === 'loading' && (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-500">
              Loading timeline...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
