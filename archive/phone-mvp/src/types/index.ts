export type ScenarioId = 'dashboard' | 'social-post' | 'gmb-post' | 'campaign' | 'reviews';

export type Platform = 'Instagram' | 'Facebook' | 'TikTok';

export interface Scenario {
  id: ScenarioId;
  icon: string;
  title: string;
  description: string;
  bgColor: string;
}

export interface KPICard {
  label: string;
  value: string | number;
  change?: string;
  isPositive?: boolean;
}

export interface Suggestion {
  icon: string;
  title: string;
  description: string;
}

export interface Review {
  id: string;
  reviewerName: string;
  reviewerInitials: string;
  date: string;
  rating: number;
  text: string;
  aiResponse: string;
  published?: boolean;
}
