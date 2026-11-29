// Custom event decorator for Simile Timeline - cubism style
// One-day events: red circle/bubble centered on the date
// Duration events: blue bar spanning from start to end

export function createEventDecorator() {
  class EventDecorator extends T.EventDecorator {
    renderOneDayEvent(canvas: HTMLCanvasElement, event: any) {
      const ctx = canvas.getContext('2d');
      if (!ctx || !event) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Calculate center and radius for bubble
      const centerY = canvas.height / 2;
      const bounds = event.getPixelBound(1).right - event.getPixelBound(0).left;
      const radius = Math.max(8, bounds / 2 + 4);

      // Draw shadow
      ctx.beginPath();
      ctx.arc(centerY + 2, centerY + 2, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fill();

      // Main bubble (red for one-day event)
      ctx.beginPath();
      ctx.arc(centerY, centerY, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#FF6B6B';
      ctx.fill();

      // White border
      ctx.beginPath();
      ctx.arc(centerY, centerY, radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Title text if space allows
      const title = event.getTitle() || '';
      if (radius > 12 && title) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const shortTitle = title.substring(0, 8);
        ctx.fillText(shortTitle, centerY, centerY);
      }

      // Mark for click detection
      canvas.setAttribute('data-event-id', event.getId());
    }

    renderDurationEvent(canvas: HTMLCanvasElement, event: any) {
      const ctx = canvas.getContext('2d');
      if (!ctx || !event) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Calculate bounds for duration bar
      const pixelBound0 = event.getPixelBound(0).left;
      const pixelBound1 = event.getPixelBound(1).right;
      const width = pixelBound1 - pixelBound0;
      const centerY = canvas.height / 2;
      const barHeight = Math.min(30, canvas.height * 0.6);

      // Draw shadow
      ctx.beginPath();
      ctx.roundRect(pixelBound0 + 2, centerY - barHeight / 2 + 2, width, barHeight, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fill();

      // Main bar (using event's category color or default blue)
      const color = event.getColor() || '#45B7D1';
      ctx.beginPath();
      ctx.roundRect(pixelBound0, centerY - barHeight / 2, width, barHeight, 4);
      ctx.fillStyle = color;
      ctx.fill();

      // White border
      ctx.beginPath();
      ctx.roundRect(pixelBound0, centerY - barHeight / 2, width, barHeight, 4);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Title text if space allows
      const title = event.getTitle() || '';
      if (width > 50 && title) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const shortTitle = title.substring(0, 12);
        ctx.fillText(shortTitle, pixelBound0 + width / 2, centerY);
      }

      // Mark for click detection
      canvas.setAttribute('data-event-id', event.getId());
    }

    decorate(canvas: HTMLCanvasElement, id: string, event: any) {
      if (!event || !canvas) return;

      const start = new Date(event.getStart());
      const end = new Date(event.getEnd());
      const isOneDayEvent = start.toDateString() === end.toDateString();

      // Choose rendering based on event duration type
      if (isOneDayEvent) {
        this.renderOneDayEvent(canvas, event);
      } else {
        this.renderDurationEvent(canvas, event);
      }
    }

    getLabelWidth(label: any) {
      // Override label width for better spacing
      return 0;
    }

    renderLabels(canvas: HTMLCanvasElement, event: any, time: any, visibleArea: any) {
      // Skip default labels - we use custom decoration
      return false;
    }

    getLabelHeight(event: any, pixelTop: number, scale: any) {
      // Use minimal label height
      return 0;
    }
  }

  return EventDecorator;
}
