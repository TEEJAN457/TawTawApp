export interface Category {
  id: string;
  icon: string;
  label: string;
  color: string;
  gradient: [string, string];
}

export const CATEGORIES: Category[] = [
  { id: 'hangout', icon: '\uD83C\uDF7B', label: 'Hangout', color: '#D4764E', gradient: ['#E09068', '#D4764E'] },
  { id: 'ride', icon: '\uD83D\uDE97', label: 'Ride', color: '#8C2F46', gradient: ['#A8415A', '#8C2F46'] },
  { id: 'tickets', icon: '\uD83C\uDF9F', label: 'Tickets', color: '#7B52AB', gradient: ['#9668C4', '#7B52AB'] },
  { id: 'event', icon: '\uD83C\uDF89', label: 'Event', color: '#C24B6E', gradient: ['#D46B88', '#C24B6E'] },
  { id: 'service', icon: '\uD83D\uDCBC', label: 'Service', color: '#2B8A7F', gradient: ['#3DA89C', '#2B8A7F'] },
  { id: 'activity', icon: '\uD83C\uDFAE', label: 'Activity', color: '#C8942A', gradient: ['#E0B44E', '#C8942A'] },
];

export const VISIBILITY_OPTIONS = [
  { label: '500m', value: 500 },
  { label: '1km', value: 1000 },
  { label: '3km', value: 3000 },
  { label: '5km', value: 5000 },
  { label: '10km', value: 10000 },
];

export const EXPIRATION_OPTIONS = [
  { label: '1 hour', value: 1 },
  { label: '3 hours', value: 3 },
  { label: '24 hours', value: 24 },
];
