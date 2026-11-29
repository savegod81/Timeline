import { NextResponse } from 'next/server';
import db from '@/lib/db';
import type { Location } from '@/types';

// No auth — use a fixed userId.
const CURRENT_USER_ID = 'user-000000000001';

// GET /api/locations
export async function GET(request: Request) {
  try {
    const locations = db.prepare(
      'SELECT * FROM Location WHERE userId = ? ORDER BY name ASC'
    ).all(CURRENT_USER_ID) as Location[];

    return NextResponse.json({ locations });
  } catch (error) {
    console.error('Get locations error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}