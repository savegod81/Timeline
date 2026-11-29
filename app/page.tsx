'use client';

import React, { useState, useEffect } from 'react';
import { CreateEventModal } from '@/components/modals/CreateEventModal';
import { EditEventModal } from '@/components/modals/EditEventModal';
import { TimelineWrapper } from '@/components/Timeline/TimelineWrapper';
import { EventFilters } from '@/components/filters/EventFilters';
import type { Event } from '@/types';

// No auth — use a fixed userId for all data.
const CURRENT_USER_ID = 'user-000000000001';

export default function TimelinePage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [filters, setFilters] = useState<{
    searchTerm?: string;
    categoryId?: string;
  }>({});

  const loadEvents = async () => {
    setEventsLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.searchTerm) params.append('search', filters.searchTerm);
      if (filters.categoryId) params.append('categoryId', filters.categoryId);

      const response = await fetch(`/api/events?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setEvents(data.events);
      }
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setEventsLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [filters]);

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setCreateModalOpen(true);
  };

  const handleEventClick = (event: Event) => {
    setSelectedEvent(event);
    setCreateModalOpen(false);
  };

  const handleCreateEvent = async (eventData: any) => {
    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData),
      });

      if (response.ok) {
        const data = await response.json();
        loadEvents();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to create event');
      }
    } catch (error) {
      console.error('Error creating event:', error);
      alert('Failed to create event');
    }
  };

  const handleUpdateEvent = async (eventData: any) => {
    if (!selectedEvent) return;

    try {
      const response = await fetch(`/api/events/${selectedEvent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData),
      });

      if (response.ok) {
        const data = await response.json();
        loadEvents();
        setEditModalOpen(false);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to update event');
      }
    } catch (error) {
      console.error('Error updating event:', error);
      alert('Failed to update event');
    }
  };

  const handleDeleteEvent = async (event: Event) => {
    if (!confirm('Are you sure you want to delete this event?')) return;

    try {
      const response = await fetch(`/api/events/${event.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        loadEvents();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to delete event');
      }
    } catch (error) {
      console.error('Error deleting event:', error);
      alert('Failed to delete event');
    }
  };

  const handleFilterChange = (newFilters: { searchTerm?: string; categoryId?: string }) => {
    setFilters(newFilters);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-semibold">Timeline Event Manager</h1>
          <button
            onClick={() => { setEvents([]); loadEvents(); }}
            className="px-4 py-2 border border-blue-600 text-blue-600 rounded hover:bg-blue-50"
          >
            Refresh Data
          </button>
        </div>
      </div>

      <div className="flex-1 p-4">
        <div className="w-full">
          <EventFilters onFilterChange={handleFilterChange} />

          <TimelineWrapper
            events={events}
            onDateClick={handleDateClick}
            onEventClick={handleEventClick}
            onEventCreate={handleCreateEvent}
            onEventUpdate={handleUpdateEvent}
            onEventDelete={handleDeleteEvent}
          />
        </div>
      </div>

      {createModalOpen && (
        <CreateEventModal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onSave={handleCreateEvent}
          defaultDate={selectedDate}
        />
      )}

      {editModalOpen && selectedEvent && (
        <EditEventModal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          onSave={handleUpdateEvent}
          event={selectedEvent}
        />
      )}
    </div>
  );
}