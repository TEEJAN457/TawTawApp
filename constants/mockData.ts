export const CURRENT_USER = {
  id: 'current',
  name: 'You',
  bio: 'Exploring the city',
  photo: null as string | null,
  score: 4.7,
  meetups: 15,
  storiesPosted: 12,
  location: 'Tunis',
  phone: '+216 XX XXX XXX',
  email: 'user@tawtaw.app',
  plan: 'free' as const,
  interests: ['Coffee', 'Travel', 'Music', 'Tech'],
  age: 25,
};

export const MOCK_USERS = [
  { id: '1', name: 'Ahmed', bio: 'Love exploring the city at night', photo: null as string | null, score: 4.8, meetups: 24, storiesPosted: 17, location: 'Tunis', age: 26, interests: ['Coffee', 'Football', 'Music'], lookingFor: 'Hangouts and events', joinedDate: 'Jan 2025', replyTime: '< 5 min' },
  { id: '2', name: 'Sara', bio: 'Always up for spontaneous plans', photo: null as string | null, score: 4.6, meetups: 12, storiesPosted: 8, location: 'La Marsa', age: 24, interests: ['Art', 'Travel', 'Food'], lookingFor: 'Cultural events', joinedDate: 'Mar 2025', replyTime: '< 15 min' },
  { id: '3', name: 'Youssef', bio: 'Photographer & night owl', photo: null as string | null, score: 4.9, meetups: 38, storiesPosted: 45, location: 'Sidi Bou Said', age: 28, interests: ['Photography', 'Hiking', 'Tech'], lookingFor: 'Creative meetups', joinedDate: 'Dec 2024', replyTime: '< 2 min' },
  { id: '4', name: 'Amira', bio: 'Foodie and event organizer', photo: null as string | null, score: 4.5, meetups: 19, storiesPosted: 22, location: 'Carthage', age: 25, interests: ['Cooking', 'Events', 'Sports'], lookingFor: 'Food events and sports', joinedDate: 'Feb 2025', replyTime: '< 10 min' },
  { id: '5', name: 'Khalil', bio: 'DJ & music lover', photo: null as string | null, score: 4.7, meetups: 31, storiesPosted: 28, location: 'Gammarth', age: 30, interests: ['Music', 'Nightlife', 'Surfing'], lookingFor: 'Music events', joinedDate: 'Nov 2024', replyTime: '< 3 min' },
  { id: '6', name: 'Nour', bio: 'Yoga instructor & beach lover', photo: null as string | null, score: 4.9, meetups: 42, storiesPosted: 35, location: 'Hammamet', age: 27, interests: ['Yoga', 'Beach', 'Wellness'], lookingFor: 'Wellness meetups', joinedDate: 'Oct 2024', replyTime: '< 5 min' },
  { id: '7', name: 'Rami', bio: 'Startup founder & coffee addict', photo: null as string | null, score: 4.6, meetups: 16, storiesPosted: 11, location: 'Lac 2', age: 29, interests: ['Tech', 'Coffee', 'Running'], lookingFor: 'Networking', joinedDate: 'Apr 2025', replyTime: '< 8 min' },
];

export const MOCK_STORIES = [
  { id: 's1', userId: '1', userName: 'Ahmed', category: 'ride', title: '3 seats to Tunis tonight', description: 'Heading to downtown Tunis around 8pm. Have 3 free seats.', distance: '2.3 km', time: '25 min ago', seats: 3, price: 5, latitude: 36.8065, longitude: 10.1815, expiresIn: '2h left', mediaType: 'text' as const },
  { id: 's2', userId: '2', userName: 'Sara', category: 'hangout', title: 'Coffee at Cafe de Paris', description: 'Looking for someone to grab coffee with. Great vibes here!', distance: '1.1 km', time: '10 min ago', seats: 2, price: 0, latitude: 36.8002, longitude: 10.1700, expiresIn: '55 min left', mediaType: 'photo' as const },
  { id: 's3', userId: '3', userName: 'Youssef', category: 'event', title: 'Sunset photography session', description: 'Meeting at the cliff for golden hour shots. Bring your camera!', distance: '3.5 km', time: '1h ago', seats: 5, price: 0, latitude: 36.8700, longitude: 10.3200, expiresIn: '22h left', mediaType: 'photo' as const },
  { id: 's4', userId: '4', userName: 'Amira', category: 'tickets', title: '2 tickets for Jazz festival', description: 'Got 2 extra tickets for tonight\'s jazz show at face value.', distance: '0.8 km', time: '5 min ago', seats: 2, price: 30, latitude: 36.7955, longitude: 10.1850, expiresIn: '5h left', mediaType: 'text' as const },
  { id: 's5', userId: '5', userName: 'Khalil', category: 'event', title: 'Beach DJ set tonight', description: 'Playing a set at the beach bar from 9pm. Come vibe!', distance: '5.2 km', time: '2h ago', seats: 50, price: 10, latitude: 36.9200, longitude: 10.2800, expiresIn: '8h left', mediaType: 'video' as const },
  { id: 's6', userId: '6', userName: 'Nour', category: 'activity', title: 'Morning yoga on the beach', description: 'Free yoga session tomorrow at sunrise. All levels welcome.', distance: '4.0 km', time: '30 min ago', seats: 15, price: 0, latitude: 36.7800, longitude: 10.6100, expiresIn: '18h left', mediaType: 'photo' as const },
  { id: 's7', userId: '1', userName: 'Ahmed', category: 'service', title: 'Guitar lessons available', description: 'Offering guitar lessons for beginners. 1 hour sessions.', distance: '2.3 km', time: '3h ago', seats: 1, price: 20, latitude: 36.8100, longitude: 10.1750, expiresIn: '21h left', mediaType: 'text' as const },
  { id: 's8', userId: '3', userName: 'Youssef', category: 'hangout', title: 'Board games night', description: 'Hosting a board games night at my place. Bring snacks!', distance: '3.0 km', time: '45 min ago', seats: 6, price: 0, latitude: 36.8650, longitude: 10.3100, expiresIn: '4h left', mediaType: 'text' as const },
];

export const MOCK_REQUESTS = {
  incoming: [
    { id: 'r1', storyId: 's1', userId: '2', userName: 'Sara', userScore: 4.6, message: 'Hey! Can I join the ride?', time: '5 min ago', status: 'pending' as const, storyTitle: '3 seats to Tunis tonight' },
    { id: 'r2', storyId: 's1', userId: '4', userName: 'Amira', userScore: 4.5, message: 'I need a ride too! Is there still room?', time: '12 min ago', status: 'pending' as const, storyTitle: '3 seats to Tunis tonight' },
    { id: 'r3', storyId: 's7', userId: '6', userName: 'Nour', userScore: 4.9, message: 'I\'d love to learn guitar!', time: '1h ago', status: 'pending' as const, storyTitle: 'Guitar lessons available' },
  ],
  sent: [
    { id: 'r4', storyId: 's3', userId: '3', userName: 'Youssef', userScore: 4.9, message: 'Count me in for the photo session!', time: '30 min ago', status: 'accepted' as const, storyTitle: 'Sunset photography session' },
    { id: 'r5', storyId: 's5', userId: '5', userName: 'Khalil', userScore: 4.7, message: 'Sounds amazing, can I come?', time: '1h ago', status: 'pending' as const, storyTitle: 'Beach DJ set tonight' },
    { id: 'r6', storyId: 's6', userId: '6', userName: 'Nour', userScore: 4.9, message: 'Would love to join the yoga!', time: '2h ago', status: 'declined' as const, storyTitle: 'Morning yoga on the beach' },
  ],
};

export const MOCK_CHATS = [
  { id: 'c1', userId: '3', userName: 'Youssef', lastMessage: 'Great! See you at 5pm at the cliff', time: '10 min ago', unread: 2, storyTitle: 'Sunset photography session' },
  { id: 'c2', userId: '2', userName: 'Sara', lastMessage: 'Thanks for the ride!', time: '2h ago', unread: 0, storyTitle: '3 seats to Tunis tonight' },
];

export const MOCK_MESSAGES = [
  { id: 'm1', senderId: '3', text: 'Hey! Looking forward to the photo session', time: '2:30 PM', isMe: false },
  { id: 'm2', senderId: 'current', text: 'Me too! What camera are you bringing?', time: '2:32 PM', isMe: true },
  { id: 'm3', senderId: '3', text: 'My Sony A7III. You?', time: '2:33 PM', isMe: false },
  { id: 'm4', senderId: 'current', text: 'Just my phone haha. Will that work?', time: '2:35 PM', isMe: true },
  { id: 'm5', senderId: '3', text: 'Of course! The light does most of the work', time: '2:36 PM', isMe: false },
  { id: 'm6', senderId: '3', text: 'Great! See you at 5pm at the cliff', time: '2:38 PM', isMe: false },
];

// Activity history — past stories with status, who matched, and their rating
export interface ActivityHistory {
  id: string;
  storyId: string;
  title: string;
  category: string;
  date: string;
  status: 'completed' | 'cancelled' | 'active';
  matchedUser: { id: string; name: string } | null;
  rating: number | null; // rating the matched person gave (1-5)
  review: string | null;
  price: number;
}

// Map userId → their past activity history
export const MOCK_ACTIVITY_HISTORY: Record<string, ActivityHistory[]> = {
  '1': [
    { id: 'ah1', storyId: 's1', title: '3 seats to Tunis tonight', category: 'ride', date: 'Mar 7', status: 'active', matchedUser: null, rating: null, review: null, price: 5 },
    { id: 'ah2', storyId: 'past1', title: 'Ride to La Marsa beach', category: 'ride', date: 'Mar 3', status: 'completed', matchedUser: { id: '2', name: 'Sara' }, rating: 5, review: 'Super smooth ride, great conversation!', price: 5 },
    { id: 'ah3', storyId: 'past2', title: 'Guitar lesson session', category: 'service', date: 'Feb 28', status: 'completed', matchedUser: { id: '6', name: 'Nour' }, rating: 4.5, review: 'Patient teacher, learned a lot', price: 20 },
    { id: 'ah4', storyId: 'past3', title: 'Ride to Carthage ruins', category: 'ride', date: 'Feb 20', status: 'cancelled', matchedUser: null, rating: null, review: null, price: 8 },
    { id: 'ah5', storyId: 'past4', title: 'Coffee meetup downtown', category: 'hangout', date: 'Feb 15', status: 'completed', matchedUser: { id: '4', name: 'Amira' }, rating: 4, review: 'Fun hangout, would do again', price: 0 },
  ],
  '2': [
    { id: 'ah6', storyId: 's2', title: 'Coffee at Cafe de Paris', category: 'hangout', date: 'Mar 7', status: 'active', matchedUser: null, rating: null, review: null, price: 0 },
    { id: 'ah7', storyId: 'past5', title: 'Art gallery visit', category: 'activity', date: 'Mar 1', status: 'completed', matchedUser: { id: '3', name: 'Youssef' }, rating: 5, review: 'Amazing experience!', price: 15 },
    { id: 'ah8', storyId: 'past6', title: 'Brunch at Sidi Bou', category: 'hangout', date: 'Feb 22', status: 'completed', matchedUser: { id: '1', name: 'Ahmed' }, rating: 4, review: 'Great food and company', price: 0 },
  ],
  '3': [
    { id: 'ah9', storyId: 's3', title: 'Sunset photography session', category: 'event', date: 'Mar 7', status: 'active', matchedUser: null, rating: null, review: null, price: 0 },
    { id: 'ah10', storyId: 's8', title: 'Board games night', category: 'hangout', date: 'Mar 7', status: 'active', matchedUser: null, rating: null, review: null, price: 0 },
    { id: 'ah11', storyId: 'past7', title: 'Rooftop photo walk', category: 'event', date: 'Mar 2', status: 'completed', matchedUser: { id: '2', name: 'Sara' }, rating: 5, review: 'Best photographer on TawTaw!', price: 0 },
    { id: 'ah12', storyId: 'past8', title: 'Night photography tour', category: 'event', date: 'Feb 18', status: 'completed', matchedUser: { id: '5', name: 'Khalil' }, rating: 5, review: 'Incredible shots, super creative', price: 10 },
    { id: 'ah13', storyId: 'past9', title: 'Photo editing workshop', category: 'service', date: 'Feb 10', status: 'completed', matchedUser: { id: '4', name: 'Amira' }, rating: 4.5, review: 'Learned new techniques', price: 25 },
  ],
  '4': [
    { id: 'ah14', storyId: 's4', title: '2 tickets for Jazz festival', category: 'tickets', date: 'Mar 7', status: 'active', matchedUser: null, rating: null, review: null, price: 30 },
    { id: 'ah15', storyId: 'past10', title: 'Cooking class Italian', category: 'service', date: 'Mar 1', status: 'completed', matchedUser: { id: '2', name: 'Sara' }, rating: 5, review: 'Best pasta ever!', price: 15 },
    { id: 'ah16', storyId: 'past11', title: 'Football match tickets', category: 'tickets', date: 'Feb 24', status: 'completed', matchedUser: { id: '1', name: 'Ahmed' }, rating: 4, review: 'Good seats, fair price', price: 25 },
  ],
  '5': [
    { id: 'ah17', storyId: 's5', title: 'Beach DJ set tonight', category: 'event', date: 'Mar 7', status: 'active', matchedUser: null, rating: null, review: null, price: 10 },
    { id: 'ah18', storyId: 'past12', title: 'Sunset DJ session', category: 'event', date: 'Mar 4', status: 'completed', matchedUser: { id: '6', name: 'Nour' }, rating: 5, review: 'Unreal vibes, best DJ in Gammarth!', price: 10 },
    { id: 'ah19', storyId: 'past13', title: 'Surf & chill morning', category: 'activity', date: 'Feb 27', status: 'completed', matchedUser: { id: '3', name: 'Youssef' }, rating: 4.5, review: 'Great waves, cool dude', price: 0 },
    { id: 'ah20', storyId: 'past14', title: 'Music production tips', category: 'service', date: 'Feb 14', status: 'completed', matchedUser: { id: '1', name: 'Ahmed' }, rating: 5, review: 'Khalil is a genius producer', price: 30 },
    { id: 'ah21', storyId: 'past15', title: 'Beach bonfire night', category: 'hangout', date: 'Feb 5', status: 'cancelled', matchedUser: null, rating: null, review: null, price: 0 },
    { id: 'ah22', storyId: 'past16', title: 'Private DJ set party', category: 'event', date: 'Jan 28', status: 'completed', matchedUser: { id: '4', name: 'Amira' }, rating: 4, review: 'Great energy all night', price: 15 },
  ],
  '6': [
    { id: 'ah23', storyId: 's6', title: 'Morning yoga on the beach', category: 'activity', date: 'Mar 7', status: 'active', matchedUser: null, rating: null, review: null, price: 0 },
    { id: 'ah24', storyId: 'past17', title: 'Sunset yoga session', category: 'activity', date: 'Mar 3', status: 'completed', matchedUser: { id: '2', name: 'Sara' }, rating: 5, review: 'Most peaceful experience ever', price: 0 },
    { id: 'ah25', storyId: 'past18', title: 'Meditation workshop', category: 'service', date: 'Feb 25', status: 'completed', matchedUser: { id: '5', name: 'Khalil' }, rating: 5, review: 'Nour is an amazing instructor', price: 10 },
    { id: 'ah26', storyId: 'past19', title: 'Beach wellness day', category: 'activity', date: 'Feb 12', status: 'completed', matchedUser: { id: '1', name: 'Ahmed' }, rating: 4.5, review: 'Refreshing and rejuvenating', price: 0 },
  ],
};

export function getUserById(id: string) {
  return MOCK_USERS.find(u => u.id === id) || null;
}

export function getStoryById(id: string) {
  return MOCK_STORIES.find(s => s.id === id) || null;
}

export function getActivityHistory(userId: string): ActivityHistory[] {
  return MOCK_ACTIVITY_HISTORY[userId] || [];
}
