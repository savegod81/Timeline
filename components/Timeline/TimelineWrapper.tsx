'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

// Simile Timeline (classic 2.x) is vendored under public/timeline (see README.txt).
// bundle.js does NOT declare the `Timeline` global itself — the MIT loader normally
// creates `Timeline` and `Timeline.Platform` first. We recreate that scaffolding,
// then load the library + English locale, and only build the timeline once
// bundle.js has actually finished loading (no race). Each band is centered on today
// via the `date` option (Simile maps it to `centersOn`).
const LIB_BASE = '/timeline';
const LIB_FILES = ['bundle.js', 'strings-en.js', 'labellers-en.js'];

type ScaleKey = 'year' | 'month' | 'week' | 'day';

interface ScaleConfig {
  key: ScaleKey;
  label: string;
  unit: string;   // key into Timeline.DateTime (e.g. 'MONTH')
  px: number;     // intervalPixels for the primary band
  ovUnit: string; // overview (context) band unit
  ovPx: number;   // overview band intervalPixels
}

// Primary band zoom + a coarser overview band for context. "Day" shows days
// within the month while the overview band shows the month.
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
      // Icon / copyright images live on the CDN; degrade gracefully if offline.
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
  const builtScaleRef = useRef<ScaleKey>('month');
  const scaleRef = useRef<ScaleKey>('month');
  const [scale, setScale] = useState<ScaleKey>('month');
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
      // Signature: (start, end, latestStart, earliestEnd, instant, text, description, ...)
      source.add(new T.DefaultEventSource.Event(
        start, end, null, null, false,
        ev.title || '', ev.description || '',
        '', '', '', ev.category?.color || null, null,
      ));
    });
    tl.paint();
  }, []);

  const attachListeners = useCallback((tl: any, container: HTMLElement) => {
    const onResize = () => tl.layout();
    window.addEventListener('resize', onResize);
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const bandEl = target.closest('.timeline-band') as HTMLElement | null;
      if (!bandEl || !container.contains(target)) return;
      const band = tl.getBand(0);
      const x = e.clientX - bandEl.getBoundingClientRect().left;
      onDateClickRef.current(band.pixelOffsetToDate(band.getViewOffset() + x));
    };
    container.addEventListener('click', onClick);
    (container as any).__timelineCleanup = () => {
      window.removeEventListener('resize', onResize);
      container.removeEventListener('click', onClick);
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
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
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

      <div className="relative">
        <div
          ref={containerRef}
          className="timeline-container"
          style={{ width: '100%', height: '500px', border: '1px solid #ccc', background: '#fff' }}
        />
        {status === 'loading' && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-500">
            Loading timeline...
          </div>
        )}
      </div>
    </div>
  );
}
