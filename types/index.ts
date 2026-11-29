export interface User {
  id: string;
  username: string;
  email: string;
  createdAt: Date;
}

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface Location {
  id: string;
  name: string;
  address?: string;
}

export interface Event {
  id: string;
  title: string;
  description?: string;
  startDate: Date;
  endDate?: Date;
  userId: string;
  categoryId?: string;
  locationId?: string;
  createdAt: Date;
  category?: Category;
  location?: Location;
}

export type EventFormData = Omit<Event, 'id' | 'userId' | 'createdAt' | 'category' | 'location'>;

export type CreateEventFormData = EventFormData;

export type UpdateEventFormData = Partial<EventFormData>;