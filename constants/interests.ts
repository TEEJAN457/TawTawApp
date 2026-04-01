// Interest topics for onboarding — user selects min 3
// Categories map to story categories for feed scoring

export interface InterestItem {
  id: string;
  label: string;
  icon: string; // Ionicons name
  category?: string; // maps to story category for scoring
}

export const INTEREST_TOPICS: InterestItem[] = [
  // Social
  { id: 'coffee', label: 'Coffee', icon: 'cafe-outline', category: 'hangout' },
  { id: 'nightlife', label: 'Nightlife', icon: 'moon-outline', category: 'hangout' },
  { id: 'brunch', label: 'Brunch', icon: 'restaurant-outline', category: 'hangout' },
  { id: 'networking', label: 'Networking', icon: 'people-outline', category: 'hangout' },

  // Transport
  { id: 'carpooling', label: 'Carpooling', icon: 'car-outline', category: 'ride' },
  { id: 'road_trips', label: 'Road Trips', icon: 'map-outline', category: 'ride' },

  // Entertainment
  { id: 'concerts', label: 'Concerts', icon: 'musical-notes-outline', category: 'tickets' },
  { id: 'sports_events', label: 'Sports Events', icon: 'football-outline', category: 'tickets' },
  { id: 'movies', label: 'Movies', icon: 'film-outline', category: 'tickets' },

  // Events
  { id: 'parties', label: 'Parties', icon: 'sparkles-outline', category: 'event' },
  { id: 'festivals', label: 'Festivals', icon: 'bonfire-outline', category: 'event' },
  { id: 'photography', label: 'Photography', icon: 'camera-outline', category: 'event' },
  { id: 'art', label: 'Art & Culture', icon: 'color-palette-outline', category: 'event' },

  // Services
  { id: 'tutoring', label: 'Tutoring', icon: 'school-outline', category: 'service' },
  { id: 'freelance', label: 'Freelance', icon: 'briefcase-outline', category: 'service' },
  { id: 'cooking', label: 'Cooking', icon: 'nutrition-outline', category: 'service' },

  // Activities
  { id: 'fitness', label: 'Fitness', icon: 'barbell-outline', category: 'activity' },
  { id: 'yoga', label: 'Yoga', icon: 'body-outline', category: 'activity' },
  { id: 'hiking', label: 'Hiking', icon: 'trail-sign-outline', category: 'activity' },
  { id: 'surfing', label: 'Surfing', icon: 'water-outline', category: 'activity' },
  { id: 'gaming', label: 'Gaming', icon: 'game-controller-outline', category: 'activity' },
  { id: 'music', label: 'Music', icon: 'headset-outline', category: 'activity' },
  { id: 'travel', label: 'Travel', icon: 'airplane-outline', category: 'activity' },
  { id: 'beach', label: 'Beach', icon: 'sunny-outline', category: 'activity' },
];

// Map interest categories → story categories for feed scoring
export function getInterestCategories(selectedIds: string[]): string[] {
  const categories = new Set<string>();
  for (const id of selectedIds) {
    const item = INTEREST_TOPICS.find(t => t.id === id);
    if (item?.category) categories.add(item.category);
  }
  return Array.from(categories);
}
