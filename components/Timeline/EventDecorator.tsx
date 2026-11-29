'use client';

// Custom event decorator for Simile Timeline
// One-day events: red circle/bubble
// Duration events: blue bar

export function createEventDecorator() {
  return class EventDecorator extends T.EventDecorator {
    private _canvas!: HTMLCanvasElement;

    decorate(canvas: HTMLCanvasElement, id: string, event: any) {
      this._canvas = canvas;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Get event bounds
      const left = event.getPixelBound(0).left;
      const right = event.getPixelBound(1).right;
      const width = right - left;
      const height = this._canvas.height || 50;

      // Check if it's a one-day event (start and end are same day)
      const startDate = new Date(event.getStart());
      const endDate = new Date(event.getEnd());
      const isOneDayEvent = startDate.toDateString() === endDate.toDateString();

      // Clear canvas
      ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);

      if (isOneDayEvent) {
        // One-day event: render as a red bubble/circle
        const centerY = height / 2;
        const radius = Math.max(8, width / 2);

        // Shadow
        ctx.beginPath();
        ctx.arc(centerY + 2, centerY + 2, radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fill();

        // Main bubble (red)
        ctx.beginPath();
        ctx.arc(centerY, centerY, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#FF6B6B';
        ctx.fill();

        // Border
        ctx.beginPath();
        ctx.arc(centerY, centerY, radius, 0, Math.PI * 2);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

      } else {
        // Duration event: render as a blue bar spanning from start to end
        const centerY = height / 2;
        const barHeight = Math.min(20, height * 0.6);

        // Shadow
        ctx.beginPath();
        ctx.roundRect(left + 2, centerY - barHeight / 2 + 2, width, barHeight, 4);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fill();

        // Main bar (blue with category color accent)
        const eventColor = event.getColor() || '#45B7D1';
        ctx.beginPath();
        ctx.roundRect(left, centerY - barHeight / 2, width, barHeight, 4);
        ctx.fillStyle = eventColor;
        ctx.fill();

        // Border
        ctx.beginPath();
        ctx.roundRect(left, centerY - barHeight / 2, width, barHeight, 4);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Add title text if enough space
      const title = event.getTitle();
      if (title && width > 60) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(title.substring(0, 20), left + width / 2, centerY + 4);
      }

      // Mark this event as clickable
      const dataEventIdAttr = `data-event-id-${id}`;
      if (this._canvas.getAttribute) {
        this._canvas.setAttribute(dataEventIdAttr, id);
      }
    }
  };
}
