import { NextResponse } from 'next/server';
import db from '@/lib/db';
import type { Category } from '@/types';

// No auth — use a fixed userId.
const CURRENT_USER_ID = 'user-000000000001';

// GET /api/categories
export async function GET(request: Request) {
  try {
    const categories = db.prepare(
      'SELECT * FROM Category WHERE userId = ? ORDER BY name ASC'
    ).all(CURRENT_USER_ID) as Category[];

    return NextResponse.json({ categories });
  } catch (error) {
    console.error('Get categories error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}