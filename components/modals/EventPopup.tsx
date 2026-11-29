'use client';

import React from 'react';
import type { Event } from '@/types';

interface EventPopupProps {
  event: Event;
  onClose: () => void;
  onEdit: (event: Event) => void;
  onDelete: (event: Event) => void;
}

export function EventPopup({ event, onClose, onEdit, onDelete }: EventPopupProps) {
  return (
    <div className="fixed z-50 bg-white rounded-lg shadow-xl p-4 min-w-[300px]">
      <div className="flex justify-between items-start mb-2">
        <div>
          <h3 className="text-lg font-semibold">{event.title}</h3>
          {event.category && (
            <span
              className="inline-block px-2 py-1 text-xs rounded-full mt-1"
              style={{ backgroundColor: event.category.color, color: '#fff' }}
            >
              {event.category.name}
            </span>
          )}
        </div>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="space-y-2 text-sm text-gray-600">
        <p>
          <strong>Date:</strong>{' '}
          {new Date(event.startDate).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
          {' '}
          {new Date(event.startDate).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </p>

        {event.endDate && (
          <p>
            <strong>End:</strong>{' '}
            {new Date(event.endDate).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            })}
            {' '}
            {new Date(event.endDate).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        )}

        {event.description && (
          <p className="mt-2">
            <strong>Description:</strong>
            <p className="mt-1 whitespace-pre-wrap">{event.description}</p>
          </p>
        )}

        {event.location && (
          <p>
            <strong>Location:</strong> {event.location.name}
            {event.location.address && <p className="text-xs">{event.location.address}</p>}
          </p>
        )}
      </div>

      <div className="flex justify-end space-x-2 mt-4">
        <button
          onClick={() => onEdit(event)}
          className="px-3 py-1 border border-blue-600 text-blue-600 rounded hover:bg-blue-50"
        >
          Edit
        </button>
        <button
          onClick={() => onDelete(event)}
          className="px-3 py-1 border border-red-600 text-red-600 rounded hover:bg-red-50"
        >
          Delete
        </button>
      </div>
    </div>
  );
}