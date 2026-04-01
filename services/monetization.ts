/**
 * TawTaw Monetization Engine
 *
 * Philosophy: No restrictions, only amplification.
 * Everything is accessible. Paying = louder, not exclusive.
 *
 * 1. TRANSACTION FEE   — 10% on paid stories (invisible, natural)
 * 2. BOOST SYSTEM      — Pay to amplify visibility (glow, priority, badge)
 * 3. SUBSCRIPTIONS     — TawTaw+ and TawTaw Pro (after traction)
 */

import { Storage } from '../utils/storage';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 1. TRANSACTION FEE — 10% on paid stories
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const TRANSACTION_FEE_RATE = 0.10; // 10%

export const TransactionService = {
  /** Calculate fee for a paid story */
  calculateFee(price: number): { userReceives: number; platformFee: number; totalCharged: number } {
    if (price <= 0) return { userReceives: 0, platformFee: 0, totalCharged: 0 };

    const platformFee = Math.round(price * TRANSACTION_FEE_RATE * 100) / 100;
    const userReceives = price - platformFee;

    return {
      userReceives: Math.round(userReceives * 100) / 100,
      platformFee: Math.round(platformFee * 100) / 100,
      totalCharged: price,
    };
  },

  /** Format price display with fee breakdown */
  formatPriceBreakdown(price: number): string {
    if (price <= 0) return 'Free';
    const { userReceives, platformFee } = this.calculateFee(price);
    return `${price} TND (you receive ${userReceives} TND)`;
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 2. BOOST SYSTEM — Amplify, don't restrict
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// Not pay-to-win. Pay to be LOUDER.
// Boosted stories get: glow effect, priority in feed, "Happening Now" badge.
// Non-boosted stories still appear normally.

export type BoostTier = 'light' | 'strong' | 'peak';

export interface BoostConfig {
  tier: BoostTier;
  price: number;        // TND
  durationHours: number;
  feedMultiplier: number;     // how much to boost feed score
  badge: string;
  glowColor: string;
  description: string;
}

export const BOOST_TIERS: Record<BoostTier, BoostConfig> = {
  light: {
    tier: 'light',
    price: 3,
    durationHours: 2,
    feedMultiplier: 1.5,
    badge: '⚡',
    glowColor: '#C8942A',
    description: 'Light boost — 1.5x visibility for 2 hours',
  },
  strong: {
    tier: 'strong',
    price: 6,
    durationHours: 4,
    feedMultiplier: 2.5,
    badge: '🔥',
    glowColor: '#D4764E',
    description: 'Strong boost — 2.5x visibility for 4 hours + glow effect',
  },
  peak: {
    tier: 'peak',
    price: 10,
    durationHours: 6,
    feedMultiplier: 4.0,
    badge: '💎',
    glowColor: '#7B52AB',
    description: 'Peak visibility — 4x boost for 6 hours + "Happening Now" badge',
  },
};

export interface ActiveBoost {
  storyId: string;
  tier: BoostTier;
  startedAt: string;
  expiresAt: string;
  feedMultiplier: number;
}

export const BoostService = {
  /** Apply a boost to a story */
  applyBoost(storyId: string, tier: BoostTier): ActiveBoost {
    const config = BOOST_TIERS[tier];
    const now = new Date();
    const expires = new Date(now.getTime() + config.durationHours * 60 * 60 * 1000);

    const boost: ActiveBoost = {
      storyId,
      tier,
      startedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      feedMultiplier: config.feedMultiplier,
    };

    // Store active boosts locally (in production, store in Supabase)
    const boosts = Storage.getObject<ActiveBoost[]>('active_boosts') || [];
    boosts.push(boost);
    Storage.setObject('active_boosts', boosts);

    return boost;
  },

  /** Check if a story is boosted */
  getActiveBoost(storyId: string): ActiveBoost | null {
    const boosts = Storage.getObject<ActiveBoost[]>('active_boosts') || [];
    const now = Date.now();
    const active = boosts.find(b => b.storyId === storyId && new Date(b.expiresAt).getTime() > now);
    return active || null;
  },

  /** Get boost multiplier for feed algorithm */
  getMultiplier(storyId: string): number {
    const boost = this.getActiveBoost(storyId);
    return boost ? boost.feedMultiplier : 1.0;
  },

  /** Get visual config for a boosted story */
  getVisuals(storyId: string): { badge: string; glowColor: string } | null {
    const boost = this.getActiveBoost(storyId);
    if (!boost) return null;
    const config = BOOST_TIERS[boost.tier];
    return { badge: config.badge, glowColor: config.glowColor };
  },

  /** Clean up expired boosts */
  cleanup() {
    const boosts = Storage.getObject<ActiveBoost[]>('active_boosts') || [];
    const now = Date.now();
    const active = boosts.filter(b => new Date(b.expiresAt).getTime() > now);
    Storage.setObject('active_boosts', active);
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 3. SUBSCRIPTION TIERS — After traction
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type SubscriptionTier = 'free' | 'plus' | 'pro';

export interface SubscriptionPlan {
  tier: SubscriptionTier;
  name: string;
  price: number;           // TND/month
  yearlyPrice: number;     // TND/year (discount)
  features: SubscriptionFeature[];
  badge: string;
  color: string;
}

export interface SubscriptionFeature {
  id: string;
  label: string;
  description: string;
  icon: string;
  tier: SubscriptionTier; // minimum tier needed
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    tier: 'free',
    name: 'Free',
    price: 0,
    yearlyPrice: 0,
    badge: '',
    color: '#97898B',
    features: [],
  },
  {
    tier: 'plus',
    name: 'TawTaw+',
    price: 15,
    yearlyPrice: 120, // 33% off
    badge: '✦',
    color: '#C8942A',
    features: [
      { id: 'advanced_filters', label: 'Advanced Filters', description: 'Filter by vibe, budget, group size, time', icon: 'options-outline', tier: 'plus' },
      { id: 'deep_compatibility', label: 'Deep Compatibility', description: 'See detailed match breakdown + shared interests', icon: 'heart-circle-outline', tier: 'plus' },
      { id: 'free_boost', label: '1 Free Boost/Week', description: 'One light boost every week, on us', icon: 'flash-outline', tier: 'plus' },
      { id: 'priority_feed', label: 'Priority in Feed', description: 'Your stories appear slightly higher (soft, not unfair)', icon: 'arrow-up-outline', tier: 'plus' },
      { id: 'read_receipts', label: 'Read Receipts', description: 'See when your messages are read', icon: 'checkmark-done-outline', tier: 'plus' },
      { id: 'extended_history', label: 'Extended History', description: 'See your full activity history, not just 30 days', icon: 'time-outline', tier: 'plus' },
    ],
  },
  {
    tier: 'pro',
    name: 'TawTaw Pro',
    price: 30,
    yearlyPrice: 240, // 33% off
    badge: '◆',
    color: '#7B52AB',
    features: [
      { id: 'host_analytics', label: 'Host Analytics', description: 'See conversion rates, best posting times, audience insights', icon: 'analytics-outline', tier: 'pro' },
      { id: 'smart_sorting', label: 'Smart Request Sorting', description: 'AI-ranked incoming requests by compatibility + trust', icon: 'funnel-outline', tier: 'pro' },
      { id: 'higher_discovery', label: 'Higher Discovery Weight', description: 'Your stories reach 2x more people', icon: 'eye-outline', tier: 'pro' },
      { id: 'unlimited_boosts', label: '3 Free Boosts/Week', description: 'Three light boosts every week', icon: 'rocket-outline', tier: 'pro' },
      { id: 'crew_insights', label: 'Crew Insights', description: 'Detailed analytics on your Crew activity', icon: 'people-outline', tier: 'pro' },
      { id: 'pro_badge', label: 'Pro Badge', description: 'Stand out with the Pro badge on your profile', icon: 'diamond-outline', tier: 'pro' },
    ],
  },
];

export const SubscriptionService = {
  /** Get current user's tier */
  getCurrentTier(): SubscriptionTier {
    return (Storage.getString('subscription_tier') as SubscriptionTier) || 'free';
  },

  /** Check if user has access to a feature */
  hasFeature(featureId: string): boolean {
    const tier = this.getCurrentTier();
    const tierIndex = ['free', 'plus', 'pro'].indexOf(tier);

    const feature = SUBSCRIPTION_PLANS
      .flatMap(p => p.features)
      .find(f => f.id === featureId);

    if (!feature) return true; // not gated
    const requiredIndex = ['free', 'plus', 'pro'].indexOf(feature.tier);
    return tierIndex >= requiredIndex;
  },

  /** Get plan details */
  getPlan(tier: SubscriptionTier): SubscriptionPlan {
    return SUBSCRIPTION_PLANS.find(p => p.tier === tier) || SUBSCRIPTION_PLANS[0];
  },

  /** Get all features user is missing (for upsell) */
  getMissingFeatures(): SubscriptionFeature[] {
    const tier = this.getCurrentTier();
    const tierIndex = ['free', 'plus', 'pro'].indexOf(tier);

    return SUBSCRIPTION_PLANS
      .flatMap(p => p.features)
      .filter(f => ['free', 'plus', 'pro'].indexOf(f.tier) > tierIndex);
  },

  /** Get contextual upsell message based on what user just tried to do */
  getUpsellMessage(featureId: string): { title: string; subtitle: string; plan: SubscriptionPlan } | null {
    if (this.hasFeature(featureId)) return null;

    const feature = SUBSCRIPTION_PLANS
      .flatMap(p => p.features)
      .find(f => f.id === featureId);

    if (!feature) return null;

    const plan = this.getPlan(feature.tier);
    return {
      title: `Unlock ${feature.label}`,
      subtitle: feature.description,
      plan,
    };
  },
};
