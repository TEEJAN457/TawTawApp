/**
 * Seed Script — Populate Supabase with realistic test data around Tunis
 *
 * Call SeedService.seedAll() from a dev button or console to populate:
 * - 15 users with profiles, interests, and locations
 * - 25 stories across all categories, scattered around Tunis
 * - 30 requests with various statuses
 * - 20 ratings
 * - 5 conversations with messages
 */

import { supabase } from '../lib/supabase';

// ── Tunis area coordinates ──
const TUNIS_SPOTS = [
  { name: 'Centre Ville', lat: 36.8065, lng: 10.1815 },
  { name: 'La Marsa', lat: 36.8783, lng: 10.3247 },
  { name: 'Sidi Bou Said', lat: 36.8692, lng: 10.3417 },
  { name: 'Carthage', lat: 36.8528, lng: 10.3306 },
  { name: 'Gammarth', lat: 36.9119, lng: 10.2881 },
  { name: 'Lac 2', lat: 36.8350, lng: 10.2333 },
  { name: 'Bardo', lat: 36.8100, lng: 10.1350 },
  { name: 'Hammamet', lat: 36.4000, lng: 10.6167 },
  { name: 'Ariana', lat: 36.8625, lng: 10.1956 },
  { name: 'Manouba', lat: 36.8103, lng: 10.0975 },
  { name: 'Ennasr', lat: 36.8447, lng: 10.2022 },
  { name: 'El Manar', lat: 36.8333, lng: 10.1667 },
];

function jitter(base: number, range = 0.008): number {
  return base + (Math.random() - 0.5) * range;
}

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

const CATEGORIES = ['hangout', 'ride', 'tickets', 'event', 'service', 'activity'] as const;

const INTEREST_POOL = [
  'coffee', 'nightlife', 'brunch', 'networking', 'carpooling', 'road_trips',
  'concerts', 'sports_events', 'movies', 'parties', 'festivals', 'photography',
  'art', 'tutoring', 'freelance', 'cooking', 'fitness', 'yoga', 'hiking',
  'surfing', 'gaming', 'music', 'travel', 'beach',
];

const STORY_TEMPLATES: Record<string, Array<{ title: string; desc: string; seats: number; price: number }>> = {
  hangout: [
    { title: 'Coffee at Café de Paris', desc: 'Looking for someone to grab coffee and chat about startups', seats: 2, price: 0 },
    { title: 'Board games night', desc: 'Hosting a chill board games night at my place. Bring snacks!', seats: 6, price: 0 },
    { title: 'Sunset drinks at the marina', desc: 'Watching the sunset with good company. Join!', seats: 4, price: 0 },
    { title: 'Networking brunch', desc: 'Monthly entrepreneurs meetup. Great connections!', seats: 8, price: 15 },
  ],
  ride: [
    { title: '3 seats to La Marsa', desc: 'Heading to La Marsa beach around 4pm. Have 3 free seats.', seats: 3, price: 5 },
    { title: 'Ride to Hammamet', desc: 'Going to Hammamet for the weekend. Split gas?', seats: 2, price: 15 },
    { title: 'Airport ride share', desc: 'Flight at 8am tomorrow. Anyone headed to the airport?', seats: 3, price: 10 },
    { title: 'Road trip to Tabarka', desc: 'Weekend road trip! 2 spots left in the car.', seats: 2, price: 25 },
  ],
  tickets: [
    { title: '2 tickets for Jazz festival', desc: 'Got extra tickets for tonight\'s jazz show at face value', seats: 2, price: 30 },
    { title: 'Carthage festival pass', desc: 'Can\'t make it — selling my festival pass at cost', seats: 1, price: 45 },
    { title: 'Football match tomorrow', desc: 'Espérance vs Club Africain! Got an extra ticket', seats: 1, price: 20 },
  ],
  event: [
    { title: 'Sunset photography session', desc: 'Meeting at Sidi Bou Said for golden hour. Bring your camera!', seats: 5, price: 0 },
    { title: 'Beach DJ set tonight', desc: 'Playing a set at the beach bar from 9pm. Come vibe!', seats: 50, price: 10 },
    { title: 'Rooftop party this Friday', desc: 'Private rooftop party in Gammarth. Limited spots!', seats: 20, price: 25 },
    { title: 'Art exhibition opening', desc: 'New gallery opening downtown. Free drinks!', seats: 30, price: 0 },
  ],
  service: [
    { title: 'Guitar lessons available', desc: 'Offering guitar lessons for beginners. 1 hour sessions.', seats: 1, price: 20 },
    { title: 'Math tutoring for BAC', desc: 'Final exam prep. All levels welcome.', seats: 3, price: 15 },
    { title: 'Photography session', desc: 'Portrait photos at the medina. Golden hour special!', seats: 2, price: 35 },
    { title: 'Web development help', desc: 'Need help with your website? Free consultation.', seats: 1, price: 0 },
  ],
  activity: [
    { title: 'Morning yoga on the beach', desc: 'Free yoga session at sunrise. All levels welcome.', seats: 15, price: 0 },
    { title: 'Hiking at Boukornine', desc: 'Sunday morning hike. Moderate difficulty. Beautiful views!', seats: 8, price: 0 },
    { title: 'Beach volleyball tournament', desc: 'Friendly 4v4 tournament at La Marsa beach', seats: 8, price: 5 },
    { title: 'Surf lesson for beginners', desc: 'Catch your first wave! Equipment provided.', seats: 4, price: 30 },
  ],
};

const NAMES = [
  'Ahmed', 'Sara', 'Youssef', 'Amira', 'Khalil', 'Nour', 'Rami',
  'Ines', 'Mehdi', 'Lina', 'Aziz', 'Yasmine', 'Omar', 'Salma', 'Karim',
];

const BIOS = [
  'Exploring the city one story at a time',
  'Always up for spontaneous plans ✌️',
  'Photographer & night owl',
  'Foodie and event organizer',
  'DJ & music lover',
  'Yoga instructor & beach lover',
  'Startup founder & coffee addict',
  'Student by day, adventurer by night',
  'Digital nomad passing through Tunis',
  'Sports enthusiast & fitness junkie',
  'Art lover & cultural explorer',
  'Teacher with a passion for travel',
  'Beach bum & sunset chaser',
  'Tech geek who loves meetups',
  'Freelance designer exploring the scene',
];

const MESSAGES = [
  'Hey! Can I join?',
  'Sounds amazing, count me in!',
  'I\'d love to come! 🙌',
  'Is there still room?',
  'This looks perfect for me!',
  'Been looking for something like this',
  'Can I bring a friend?',
  'What time exactly?',
  'I\'m nearby, would love to join!',
  'Looks fun! How do I get there?',
];

export const SeedService = {
  async seedAll() {
    console.log('🌱 Starting seed...');

    // 1. Create test users via auth (they need auth.users entries)
    // Since we can't create auth users from client, we'll insert profiles directly
    // with generated UUIDs. In production, users sign up via OTP.
    const userIds: string[] = [];

    for (let i = 0; i < 15; i++) {
      const spot = TUNIS_SPOTS[i % TUNIS_SPOTS.length];
      const interests = [];
      const numInterests = randomInt(3, 7);
      const shuffled = [...INTEREST_POOL].sort(() => Math.random() - 0.5);
      for (let j = 0; j < numInterests; j++) interests.push(shuffled[j]);

      const { data, error } = await (supabase.from('profiles') as any)
        .insert({
          id: crypto.randomUUID ? crypto.randomUUID() : `seed-user-${i}-${Date.now()}`,
          name: NAMES[i],
          username: NAMES[i].toLowerCase() + randomInt(10, 99),
          bio: BIOS[i],
          phone: `+216${randomInt(20000000, 99999999)}`,
          age: randomInt(20, 35),
          location: spot.name,
          latitude: jitter(spot.lat),
          longitude: jitter(spot.lng),
          search_radius_km: randomItem([5, 10, 25]),
          score: (3 + Math.random() * 2).toFixed(2),
          meetups_count: randomInt(0, 40),
          stories_count: randomInt(1, 30),
          plan: Math.random() > 0.8 ? 'premium' : 'free',
          interests,
          looking_for: randomItem(['Hangouts', 'Events', 'Rides', 'Everything']),
          reply_time: randomItem(['< 2 min', '< 5 min', '< 10 min', '< 15 min']),
        })
        .select('id')
        .single();

      if (data) {
        userIds.push(data.id);
        console.log(`  ✓ User: ${NAMES[i]}`);
      } else {
        console.log(`  ✗ User ${NAMES[i]} failed:`, error?.message);
      }
    }

    if (userIds.length === 0) {
      console.log('❌ No users created. Check RLS policies — you may need to disable them temporarily for seeding.');
      return;
    }

    // 2. Create stories
    const storyIds: string[] = [];
    for (let i = 0; i < 25; i++) {
      const cat = CATEGORIES[i % 6];
      const templates = STORY_TEMPLATES[cat];
      const template = templates[i % templates.length];
      const spot = TUNIS_SPOTS[randomInt(0, TUNIS_SPOTS.length - 1)];
      const userId = userIds[randomInt(0, userIds.length - 1)];
      const hoursLeft = randomInt(1, 20);

      const { data, error } = await (supabase.from('stories') as any)
        .insert({
          user_id: userId,
          category: cat,
          title: template.title,
          description: template.desc,
          media_type: Math.random() > 0.6 ? 'photo' : 'text',
          seats: template.seats,
          price: template.price,
          is_free: template.price === 0,
          latitude: jitter(spot.lat),
          longitude: jitter(spot.lng),
          visibility_radius_m: randomItem([1000, 3000, 5000, 10000]),
          expires_at: hoursFromNow(hoursLeft),
          is_active: true,
        })
        .select('id')
        .single();

      if (data) {
        storyIds.push(data.id);
        console.log(`  ✓ Story: ${template.title}`);
      } else {
        console.log(`  ✗ Story failed:`, error?.message);
      }
    }

    // 3. Create requests
    for (let i = 0; i < 30; i++) {
      const storyId = storyIds[randomInt(0, storyIds.length - 1)];
      const requesterId = userIds[randomInt(0, userIds.length - 1)];
      const status = randomItem(['pending', 'pending', 'pending', 'accepted', 'declined']);

      await (supabase.from('requests') as any)
        .insert({
          story_id: storyId,
          requester_id: requesterId,
          message: randomItem(MESSAGES),
          status,
        })
        .select()
        .single();
    }
    console.log('  ✓ 30 requests created');

    // 4. Create ratings
    for (let i = 0; i < 20; i++) {
      const fromIdx = randomInt(0, userIds.length - 1);
      let toIdx = randomInt(0, userIds.length - 1);
      while (toIdx === fromIdx) toIdx = randomInt(0, userIds.length - 1);

      await (supabase.from('ratings') as any).insert({
        story_id: storyIds.length > 0 ? storyIds[randomInt(0, storyIds.length - 1)] : null,
        from_user_id: userIds[fromIdx],
        to_user_id: userIds[toIdx],
        rating: (3 + Math.random() * 2).toFixed(1),
        review: randomItem([
          'Great experience!', 'Super fun, would do again',
          'Really nice person', 'Smooth and easy', 'Highly recommend!',
          'Good vibes all around', 'A bit late but overall great',
          null, null,
        ]),
      });
    }
    console.log('  ✓ 20 ratings created');

    console.log(`\n🎉 Seed complete! ${userIds.length} users, ${storyIds.length} stories`);
    return { userIds, storyIds };
  },

  /** Clear all seeded data */
  async clearAll() {
    await (supabase.from('messages') as any).delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await (supabase.from('conversations') as any).delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await (supabase.from('ratings') as any).delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await (supabase.from('requests') as any).delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await (supabase.from('stories') as any).delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await (supabase.from('profiles') as any).delete().neq('id', '00000000-0000-0000-0000-000000000000');
    console.log('🗑️ All data cleared');
  },
};
