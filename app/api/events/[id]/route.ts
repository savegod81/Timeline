import { NextResponse } from 'next/server';
import db from '@/lib/db';
import type { Event, EventFormData, UpdateEventFormData } from '@/types';

// No auth — use a fixed userId.
const CURRENT_USER_ID = 'user-000000000001';

function getEvent(userId: string, eventId: string) {
  return db.prepare(`
    SELECT
      e.*,
      c.name as category_name,
      c.color as category_color,
      l.name as location_name,
      l.address as location_address
    FROM Event e
    LEFT JOIN Category c ON e.categoryId = c.id
    LEFT JOIN Location l ON e.locationId = l.id
    WHERE e.id = ? AND e.userId = ?
  `).get(eventId, userId) as any;
}

// GET /api/events/[id]
export async function GET(
  request: Request,
  { params }: { params: { id: string; date?: string } }
) {
  try {
    // Handle /api/events/[date] route
    if (params.id && (params.id.match(/^\d{4}-\d{2}-\d{2}$/) || params.id.includes('-'))) {
      const date = new Date(params.id);

      if (isNaN(date.getTime())) {
        return NextResponse.json(
          { error: 'Invalid date format' },
          { status: 400 }
        );
      }

      // Get events that fall on this date (start date matches)
      const events = db.prepare(`
        SELECT
          e.*,
          c.name as category_name,
          c.color as category_color,
          l.name as location_name,
          l.address as location_address
        FROM Event e
        LEFT JOIN Category c ON e.categoryId = c.id
        LEFT JOIN Location l ON e.locationId = l.id
        WHERE e.userId = ? AND e.startDate >= ? AND e.endDate <= ?
        ORDER BY e.startDate ASC
      `).all(
        CURRENT_USER_ID,
        date.toISOString().split('T')[0] + 'T00:00:00Z',
        date.toISOString().split('T')[0] + 'T23:59:59Z'
      ) as any[];

      const formattedEvents = events.map(event => ({
        ...event,
        startDate: new Date(event.startDate),
        endDate: event.endDate ? new Date(event.endDate) : null,
        createdAt: new Date(event.createdAt),
        category: event.category_name
          ? { id: event.category_id, name: event.category_name, color: event.category_color }
          : undefined,
        location: event.location_name
          ? { id: event.location_id, name: event.location_name, address: event.location_address }
          : undefined,
      }));

      return NextResponse.json({ events: formattedEvents });
    }

    // Handle /api/events/[id] route (individual event operations)
    const event = getEvent(CURRENT_USER_ID, params.id);

    if (!event) {
      return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 }
      );
    }

    const formattedEvent = {
      ...event,
      startDate: new Date(event.startDate),
      endDate: event.endDate ? new Date(event.endDate) : null,
      createdAt: new Date(event.createdAt),
      category: event.category_name
        ? { id: event.category_id, name: event.category_name, color: event.category_color }
        : undefined,
      location: event.location_name
        ? { id: event.location_id, name: event.location_name, address: event.location_address }
        : undefined,
    };

    return NextResponse.json({ event: formattedEvent });
  } catch (error) {
    console.error('Get event error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/events
export async function POST(request: Request) {
  try {
    console.log('[POST /api/events via [id]/route] STARTED');
    const body = await request.json() as EventFormData;
    console.log('[POST /api/events via [id]/route] Body:', JSON.stringify(body));

    // Validate input
    if (!body.title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      );
    }

    // Parse date strings from client (always strings after JSON serialization)
    const startDate = new Date(body.startDate);
    console.log('[POST /api/events via [id]/route] Parsed startDate:', startDate, 'isValid:', !isNaN(startDate.getTime()));
    if (isNaN(startDate.getTime())) {
      return NextResponse.json({ error: 'Invalid start date' }, { status: 400 });
    }

    let endDate: Date | null = null;
    if (body.endDate && body.endDate !== '' && body.endDate !== 'null') {
      endDate = new Date(body.endDate);
      console.log('[POST /api/events via [id]/route] Parsed endDate:', endDate, 'isValid:', !isNaN(endDate.getTime()));
      if (isNaN(endDate.getTime())) {
        return NextResponse.json({ error: 'Invalid end date' }, { status: 400 });
      }
    }

    const insert = db.prepare(`
      INSERT INTO Event (id, title, description, startDate, endDate, userId, categoryId, locationId, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);

    console.log('[POST /api/events via [id]/route] About to run INSERT...');
    try {
      const res = insert.run(
        'evt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),  // Generate unique id
        body.title,
        body.description || null,
        startDate.toISOString(),
        endDate?.toISOString() || null,
        CURRENT_USER_ID,
        body.categoryId || null,
        body.locationId || null,
        new Date().toISOString()
      );
      console.log('[POST /api/events via [id]/route] INSERT result:', res);
    } catch (dbErr) {
      console.error('[POST /api/events via [id]/route] DB error:', dbErr);
      return NextResponse.json({ error: `Database error: ${dbErr.message}` }, { status: 500 });
    }

    console.log('[POST /api/events via [id]/route] INSERT completed');

    // Fetch the created event with details
    const event = db.prepare(`
      SELECT
        e.*,
        c.name as category_name,
        c.color as category_color,
        l.name as location_name,
        l.address as location_address
      FROM Event e
      LEFT JOIN Category c ON e.categoryId = c.id
      LEFT JOIN Location l ON e.locationId = l.id
      WHERE e.title = ? AND e.startDate = ?
    `).get(body.title, startDate.toISOString()) as any;

    if (!event) {
      console.error('[POST /api/events via [id]/route] Could not fetch created event');
      return NextResponse.json({ error: 'Event created but could not retrieve' }, { status: 500 });
    }

    const formattedEvent = {
      ...event,
      startDate: new Date(event.startDate),
      endDate: event.endDate ? new Date(event.endDate) : null,
      createdAt: new Date(event.createdAt),
      category: event.category_name
        ? { id: event.category_id, name: event.category_name, color: event.category_color }
        : undefined,
      location: event.location_name
        ? { id: event.location_id, name: event.location_name, address: event.location_address }
        : undefined,
    };

    return NextResponse.json(
      { message: 'Event created successfully', event: formattedEvent },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create event error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT /api/events/[id]
export async function PUT(
  request: Request,
  { params }: { params: { id: string; date?: string } }
) {
  try {
    const body = await request.json() as Partial<UpdateEventFormData>;

    // Validate input
    if (body.title !== undefined && !body.title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      );
    }

    const event = getEvent(CURRENT_USER_ID, params.id);

    if (!event) {
      return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 }
      );
    }

    const updateFields: string[] = [];
    const values: any[] = [];

    // Handle date parsing for both Date objects and ISO strings
    if (body.startDate !== undefined) {
      const startDate = body.startDate instanceof Date
        ? body.startDate
        : new Date(body.startDate);
      if (isNaN(startDate.getTime())) {
        return NextResponse.json({ error: 'Invalid start date' }, { status: 400 });
      }
      updateFields.push('startDate = ?');
      values.push(startDate.toISOString());
    }
    if (body.description !== undefined) {
      updateFields.push('description = ?');
      values.push(body.description);
    }
    if (body.endDate !== undefined && body.endDate !== null) {
      const endDate = body.endDate instanceof Date
        ? body.endDate
        : new Date(body.endDate);
      if (isNaN(endDate.getTime())) {
        return NextResponse.json({ error: 'Invalid end date' }, { status: 400 });
      }
      updateFields.push('endDate = ?');
      values.push(endDate.toISOString());
    } else if (body.endDate === null) {
      updateFields.push('endDate = ?');
      values.push(null);
    }
    if (body.categoryId !== undefined) {
      updateFields.push('categoryId = ?');
      values.push(body.categoryId);
    }
    if (body.locationId !== undefined) {
      updateFields.push('locationId = ?');
      values.push(body.locationId);
    }

    if (updateFields.length === 0) {
      return NextResponse.json(
        { error: 'No fields to update' },
        { status: 400 }
      );
    }

    values.push(params.id);

    db.prepare(
      `UPDATE Event SET ${updateFields.join(', ')} WHERE id = ?`
    ).run(...values);

    // Fetch updated event
    const updatedEvent = db.prepare(`
      SELECT
        e.*,
        c.name as category_name,
        c.color as category_color,
        l.name as location_name,
        l.address as location_address
      FROM Event e
      LEFT JOIN Category c ON e.categoryId = c.id
      LEFT JOIN Location l ON e.locationId = l.id
      WHERE e.id = ?
    `).get(params.id) as any;

    const formattedEvent = {
      ...updatedEvent,
      startDate: new Date(updatedEvent.startDate),
      endDate: updatedEvent.endDate ? new Date(updatedEvent.endDate) : null,
      createdAt: new Date(updatedEvent.createdAt),
      category: updatedEvent.category_name
        ? { id: updatedEvent.category_id, name: updatedEvent.category_name, color: updatedEvent.category_color }
        : undefined,
      location: updatedEvent.location_name
        ? { id: updatedEvent.location_id, name: updatedEvent.location_name, address: updatedEvent.location_address }
        : undefined,
    };

    return NextResponse.json(
      { message: 'Event updated successfully', event: formattedEvent }
    );
  } catch (error) {
    console.error('Update event error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/events/[id]
export async function DELETE(
  request: Request,
  { params }: { params: { id: string; date?: string } }
) {
  try {
    const event = getEvent(CURRENT_USER_ID, params.id);

    if (!event) {
      return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 }
      );
    }

    db.prepare('DELETE FROM Event WHERE id = ?').run(params.id);

    return NextResponse.json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Delete event error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}