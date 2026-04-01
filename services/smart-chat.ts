/**
 * Smart Chat Engine
 *
 * Makes conversations feel effortless:
 *
 * 1. QUICK REPLIES     — contextual suggested responses
 * 2. ICE BREAKERS      — conversation starters based on shared interests
 * 3. MEETUP PROMPTS    — auto-suggest meeting details at the right time
 * 4. SAFETY SIGNALS    — flag suspicious patterns
 * 5. SENTIMENT TRACKER — gauge conversation mood
 */

import { supabase } from '../lib/supabase';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 1. QUICK REPLIES — Context-aware suggestions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

interface QuickReply {
  text: string;
  emoji?: string;
  type: 'greeting' | 'confirm' | 'question' | 'location' | 'time' | 'thanks' | 'casual';
}

// Pattern-based reply suggestions
const REPLY_PATTERNS: Array<{
  triggers: RegExp[];
  replies: QuickReply[];
}> = [
  {
    // Greetings
    triggers: [/^(hey|hi|hello|salut|salam)/i, /how are you/i, /what'?s up/i],
    replies: [
      { text: 'Hey! Excited to meet up 🙌', emoji: '👋', type: 'greeting' },
      { text: 'Hi there! Looking forward to it', emoji: '😊', type: 'greeting' },
      { text: 'Hey! Thanks for connecting', type: 'greeting' },
    ],
  },
  {
    // Time questions
    triggers: [/what time/i, /when (do|should|can)/i, /quelle heure/i],
    replies: [
      { text: 'How about 6pm?', emoji: '🕕', type: 'time' },
      { text: 'I\'m flexible, what works for you?', type: 'time' },
      { text: 'Anytime after 5pm works for me', type: 'time' },
    ],
  },
  {
    // Location questions
    triggers: [/where (do|should|can)/i, /meeting point/i, /which place/i, /address/i],
    replies: [
      { text: 'I\'ll share my location when I\'m close', emoji: '📍', type: 'location' },
      { text: 'Let\'s meet at the entrance', type: 'location' },
      { text: 'I can come to you, share your pin?', type: 'location' },
    ],
  },
  {
    // Confirmation
    triggers: [/see you/i, /on my way/i, /coming/i, /almost there/i, /i'?m here/i],
    replies: [
      { text: 'Perfect, see you soon! 🎉', emoji: '✅', type: 'confirm' },
      { text: 'Great, I\'m ready!', emoji: '👍', type: 'confirm' },
      { text: 'Awesome, can\'t wait!', type: 'confirm' },
    ],
  },
  {
    // Thanks
    triggers: [/thank/i, /merci/i, /appreciate/i, /that was (great|fun|amazing)/i],
    replies: [
      { text: 'Had a great time too! ⭐', emoji: '🙏', type: 'thanks' },
      { text: 'You\'re welcome! Let\'s do it again', type: 'thanks' },
      { text: 'Same here, it was awesome!', type: 'thanks' },
    ],
  },
  {
    // Questions about the story/event
    triggers: [/how many/i, /how much/i, /is it free/i, /cost/i, /price/i, /spots/i],
    replies: [
      { text: 'Check the story details for all the info 😊', type: 'question' },
      { text: 'I\'ll send you the details now', type: 'question' },
    ],
  },
  {
    // Running late
    triggers: [/running late/i, /be there in/i, /slight delay/i, /stuck in traffic/i],
    replies: [
      { text: 'No worries, take your time! 😊', emoji: '👌', type: 'casual' },
      { text: 'All good, I\'ll wait', type: 'casual' },
    ],
  },
  {
    // Cancellation signals
    triggers: [/can'?t make it/i, /sorry.*(cancel|can'?t)/i, /something came up/i, /rain check/i],
    replies: [
      { text: 'No problem, maybe next time!', emoji: '👋', type: 'casual' },
      { text: 'That\'s okay, hope everything is alright', type: 'casual' },
    ],
  },
];

export const SmartChat = {
  /**
   * Get contextual quick reply suggestions based on the last message.
   */
  getQuickReplies(lastMessage: string, messageCount: number): QuickReply[] {
    // First message? Show ice breakers
    if (messageCount === 0) {
      return [
        { text: 'Hey! Looking forward to this 🙌', emoji: '👋', type: 'greeting' },
        { text: 'Hi! When works best for you?', emoji: '📅', type: 'time' },
        { text: 'Hello! Should we plan the details?', emoji: '📋', type: 'question' },
      ];
    }

    // Match against patterns
    for (const pattern of REPLY_PATTERNS) {
      for (const trigger of pattern.triggers) {
        if (trigger.test(lastMessage)) {
          // Return 2-3 random replies from the matched pattern
          const shuffled = [...pattern.replies].sort(() => Math.random() - 0.5);
          return shuffled.slice(0, 3);
        }
      }
    }

    // Default casual replies
    return [
      { text: 'Sounds great!', emoji: '👍', type: 'casual' },
      { text: 'Perfect 👌', type: 'casual' },
      { text: 'Got it!', type: 'confirm' },
    ];
  },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 2. ICE BREAKERS — Based on shared interests + story context
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  async getIceBreakers(
    userId: string,
    otherUserId: string,
    storyCategory: string,
  ): Promise<string[]> {
    const [userRes, otherRes] = await Promise.all([
      (supabase.from('profiles') as any).select('interests, name').eq('id', userId).single(),
      (supabase.from('profiles') as any).select('interests, name, bio').eq('id', otherUserId).single(),
    ]);

    const user = userRes.data as any;
    const other = otherRes.data as any;
    const iceBreakers: string[] = [];

    if (!user || !other) {
      return [`Hey ${other?.name || 'there'}! Looking forward to this 😊`];
    }

    // Shared interest based
    const shared = (user.interests || []).filter((i: string) => (other.interests || []).includes(i));
    if (shared.length > 0) {
      const interest = shared[0];
      const interestQuestions: Record<string, string> = {
        coffee: `I see you're into coffee too! What's your go-to café?`,
        music: `Fellow music lover! What have you been listening to lately?`,
        photography: `Love that you're into photography! What do you shoot with?`,
        hiking: `Another hiker! Have you done Boukornine yet?`,
        travel: `Where's the best place you've traveled to?`,
        fitness: `What's your workout routine like?`,
        gaming: `What games are you playing right now?`,
        cooking: `What's your signature dish?`,
        surfing: `Best surf spot in Tunisia?`,
        yoga: `How long have you been practicing yoga?`,
      };
      if (interestQuestions[interest]) {
        iceBreakers.push(interestQuestions[interest]);
      }
    }

    // Category-specific
    const categoryOpeners: Record<string, string[]> = {
      hangout: [
        `${other.name}, what made you post this? Sounds fun!`,
        `Hey! Is this spot good for a first meetup?`,
      ],
      ride: [
        `What route are you taking?`,
        `I usually take Avenue Habib Bourguiba — same direction?`,
      ],
      event: [
        `Have you been to events like this before?`,
        `This looks amazing! How did you find out about it?`,
      ],
      tickets: [
        `Great seats? Where are we sitting?`,
        `I've been wanting to go to this! Thanks for sharing`,
      ],
      service: [
        `How long have you been doing this?`,
        `What should I bring or prepare?`,
      ],
      activity: [
        `What's the difficulty level?`,
        `Should I bring anything specific?`,
      ],
    };

    const catOpeners = categoryOpeners[storyCategory] || [];
    iceBreakers.push(...catOpeners);

    // Bio-based
    if (other.bio && other.bio.length > 10) {
      iceBreakers.push(`Your bio caught my eye — "${other.bio.slice(0, 40)}..." Tell me more!`);
    }

    // Generic warm opener
    iceBreakers.push(`Hey ${other.name}! Super excited about this 🎉`);

    return iceBreakers.slice(0, 4);
  },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 3. MEETUP PROMPTS — Auto-suggest meeting logistics
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  getMeetupPrompts(
    messageCount: number,
    storyCategory: string,
    storyTitle: string,
  ): string | null {
    // Only show prompts after 4+ messages (conversation has started)
    if (messageCount < 4) return null;

    // At ~5 messages, suggest planning
    if (messageCount >= 4 && messageCount <= 6) {
      const prompts: Record<string, string> = {
        ride: '📍 Ready to confirm pickup details? Tap to share your location.',
        hangout: '☕ Ready to set a time? Suggest when to meet up.',
        event: '🎫 Event is coming up! Confirm your meeting point.',
        tickets: '🎟️ Don\'t forget to exchange ticket details!',
        service: '📋 Ready to confirm the session details?',
        activity: '🏃 Time to plan! Confirm meeting time and what to bring.',
      };
      return prompts[storyCategory] || '📅 Ready to finalize the details?';
    }

    // At ~10 messages, nudge toward meeting
    if (messageCount >= 9 && messageCount <= 11) {
      return `💡 You've been chatting about "${storyTitle}" — ready to meet?`;
    }

    return null;
  },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 4. SENTIMENT TRACKER — Gauge conversation mood
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  analyzeSentiment(messages: Array<{ text: string; isMe: boolean }>): {
    mood: 'positive' | 'neutral' | 'cold' | 'excited';
    score: number; // -1 to 1
    tip: string | null;
  } {
    const positive = /great|awesome|amazing|perfect|love|excited|fun|can'?t wait|🎉|😊|🙌|👍|❤️|🔥/gi;
    const negative = /sorry|can'?t|busy|maybe|later|not sure|idk|nah|no|cancel/gi;
    const excited = /!!|🎉|🔥|omg|can'?t wait|so excited|let'?s go/gi;

    let score = 0;
    let excitedCount = 0;
    const recentMessages = messages.slice(-6); // last 6 messages

    for (const msg of recentMessages) {
      const posMatches = (msg.text.match(positive) || []).length;
      const negMatches = (msg.text.match(negative) || []).length;
      const exMatches = (msg.text.match(excited) || []).length;
      score += posMatches * 0.15 - negMatches * 0.2;
      excitedCount += exMatches;
    }

    score = Math.max(-1, Math.min(1, score));

    // Check for one-sided conversation
    const myMsgs = recentMessages.filter(m => m.isMe).length;
    const theirMsgs = recentMessages.filter(m => !m.isMe).length;
    const isOneSided = myMsgs > theirMsgs * 2.5 && myMsgs >= 4;

    let mood: 'positive' | 'neutral' | 'cold' | 'excited' = 'neutral';
    let tip: string | null = null;

    if (excitedCount >= 2) {
      mood = 'excited';
    } else if (score > 0.3) {
      mood = 'positive';
    } else if (score < -0.2 || isOneSided) {
      mood = 'cold';
      if (isOneSided) {
        tip = 'They seem quiet — give them time to respond before sending more';
      }
    }

    return { mood, score, tip };
  },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 5. POST-MEETUP PROMPTS — After the story expires
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  getPostMeetupActions(storyExpiresAt: string): Array<{
    label: string;
    action: 'rate' | 'thank' | 'rematch';
    emoji: string;
  }> | null {
    const expiresMs = new Date(storyExpiresAt).getTime();
    const now = Date.now();

    // Only show after story expired (meetup presumably happened)
    if (now < expiresMs) return null;

    // Within 24 hours after expiry — prompt for rating
    const hoursSinceExpiry = (now - expiresMs) / (60 * 60 * 1000);
    if (hoursSinceExpiry > 48) return null;

    return [
      { label: 'Rate your experience', action: 'rate', emoji: '⭐' },
      { label: 'Say thanks!', action: 'thank', emoji: '🙏' },
      { label: 'Do this again?', action: 'rematch', emoji: '🔄' },
    ];
  },
};
