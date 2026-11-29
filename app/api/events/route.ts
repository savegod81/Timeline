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

    // Validate input
    if (!body.title || !body.startDate) {
      return NextResponse.json(
        { error: 'Title and start date are required' },
        { status: 400 }
      );
    }

    const result = db.prepare(
      `INSERT INTO Event (title, description, startDate, endDate, userId, categoryId, locationId)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      body.title,
      body.description || null,
      body.startDate.toISOString(),
      body.endDate ? body.endDate.toISOString() : null,
      CURRENT_USER_ID,
      body.categoryId || null,
      body.locationId || null
    );

    const eventId = result.lastInsertRowid as string;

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
      WHERE e.id = ?
    `).get(eventId) as any;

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