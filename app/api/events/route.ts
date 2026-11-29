import { NextResponse } from 'next/server';
import db from '@/lib/db';
import type { Event, EventFormData } from '@/types';

// No auth — use a fixed userId.
const CURRENT_USER_ID = 'user-000000000001';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('categoryId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    let query = `
      SELECT
        e.*,
        c.name as category_name,
        c.color as category_color,
        l.name as location_name,
        l.address as location_address
      FROM Event e
      LEFT JOIN Category c ON e.categoryId = c.id
      LEFT JOIN Location l ON e.locationId = l.id
      WHERE e.userId = ?
    `;
    const params: any[] = [CURRENT_USER_ID];

    if (categoryId) {
      query += ' AND e.categoryId = ?';
      params.push(categoryId);
    }

    if (startDate) {
      query += ' AND e.startDate >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND e.endDate <= ?';
      params.push(endDate);
    }

    query += ' ORDER BY e.startDate ASC';

    const events = db.prepare(query).all(...params) as any[];

    // Format dates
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
  } catch (error) {
    console.error('Get events error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/events
export async function POST(request: Request) {
  try {
    const body = await request.json() as EventFormData;

    console.log('[POST /api/events] Received body:', JSON.stringify(body));

    // Validate input
    if (!body.title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      );
    }

    // Parse date strings from client (always strings after JSON serialization)
    const startDate = new Date(body.startDate);
    console.log('[POST /api/events] Parsed startDate:', startDate, 'isValid:', !isNaN(startDate.getTime()));
    if (isNaN(startDate.getTime())) {
      return NextResponse.json({ error: 'Invalid start date' }, { status: 400 });
    }

    let endDate: Date | null = null;
    if (body.endDate && body.endDate !== '' && body.endDate !== 'null') {
      endDate = new Date(body.endDate);
      console.log('[POST /api/events] Parsed endDate:', endDate, 'isValid:', !isNaN(endDate.getTime()));
      if (isNaN(endDate.getTime())) {
        return NextResponse.json({ error: 'Invalid end date' }, { status: 400 });
      }
    }

    const insert = db.prepare(`
      INSERT INTO Event (id, title, description, startDate, endDate, userId, categoryId, locationId, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);

    insert.run(
      'evt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),  // Generate unique id
      body.title,
      body.description || null,
      startDate.toISOString(),
      endDate?.toISOString() || null,
      CURRENT_USER_ID,
      body.categoryId || null,
      body.locationId || null,
      new Date().toISOString()  // Add createdAt timestamp
    );

    // Fetch the created event with details by matching title and date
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