import { ChannelPreset } from '../types/content';

export const CHANNELS: Record<string, ChannelPreset> = {
  'instagram-india': {
    id: 'instagram-india',
    name: 'Instagram India',
    subtitle: 'Money, Business & Saving for Bharat',
    platform: 'Instagram Reels',
    country: 'India',
    flag: '🇮🇳',
    badge: 'IG REELS • 9:16',
    languageDesc: 'Authentic Conversational Hinglish',
    languageCode: 'hi-IN',
    currencySymbol: '₹',
    currencyName: 'Indian Rupee (INR)',
    primaryGradient: 'from-orange-500 via-pink-500 to-purple-600',
    accentColor: '#ec4899',
    badgeBg: 'bg-gradient-to-r from-orange-500/20 to-pink-500/20 text-orange-300 border-orange-500/30',
    optimalTime: '7:00 PM IST (Peak Engagement: 6:30 - 9:00 PM)',
    timezone: 'Asia/Kolkata (IST)',
    audienceBio: 'Young Indian Gen Z & salaried professionals seeking practical financial freedom, startup stories, and smart rupee hacks.',
    popularTopics: [
      {
        category: 'Indian Startup Case Studies',
        topics: [
          'Zerodha: Bootstrapped ₹8,000 Cr profit without VC money',
          'Zomato vs Swiggy: Real unit economics per food order',
          'Tata Group: The golden business rule that built a ₹25 Lakh Cr giant',
          'How Reliance Jio destroyed competitors and captured 450M users',
        ],
      },
      {
        category: 'Rupee Hacks & Personal Finance',
        topics: [
          '₹5,000/month SIP in Nifty 50 vs FD: The shocking 15-year gap',
          'Credit Card trap in India: What happens if you pay only "Minimum Due"',
          'The 50:30:20 budget rule customized for Indian salaried freshers',
          'Emergency fund in liquid mutual funds vs savings bank account',
        ],
      },
      {
        category: 'Street Smart Business Economics',
        topics: [
          'Why Kirana stores prefer UPI over card swipe machines (0% MDR secret)',
          'How Chai Point turned ₹10 tea into a ₹200 Cr brand',
          'The math behind Haldiram packaged snacks distribution network',
          'Sneaky pricing tricks Indian supermarkets use to make you spend ₹2,000 extra',
        ],
      },
    ],
  },
  'youtube-usa': {
    id: 'youtube-usa',
    name: 'YouTube Shorts USA',
    subtitle: 'Money, Big Business & Wealth Facts',
    platform: 'YouTube Shorts',
    country: 'United States',
    flag: '🇺🇸',
    badge: 'YT SHORTS • 9:16',
    languageDesc: 'Natural Punchy American English',
    languageCode: 'en-US',
    currencySymbol: '$',
    currencyName: 'US Dollar (USD)',
    primaryGradient: 'from-red-500 via-rose-600 to-amber-500',
    accentColor: '#ef4444',
    badgeBg: 'bg-gradient-to-r from-red-500/20 to-amber-500/20 text-red-300 border-red-500/30',
    optimalTime: '12:00 PM EST / 6:00 PM EST (Peak US Lunch & Commute)',
    timezone: 'America/New_York (EST)',
    audienceBio: 'American young professionals, investors, and side-hustlers hungry for high-retention company breakdowns and dollar wealth mechanics.',
    popularTopics: [
      {
        category: 'Legendary Company Unit Economics',
        topics: [
          'Costco: Why the CEO threatened murder over the $1.50 hot dog',
          'Costco $4.99 Rotisserie Chicken: The 50-million-bird loss leader trap',
          'How AWS quietly funds over 70% of Amazon’s total operating profit',
          'Nike’s Michael Jordan deal: How a 5% royalty minted $3 Billion',
        ],
      },
      {
        category: 'US Wealth & Investment Strategies',
        topics: [
          'The Roth IRA cheat code: How Peter Thiel turned $2,000 into $5 Billion',
          'S&P 500 compounding: What $500/month actually turns into by age 50',
          'The "3-Fund Portfolio" strategy that beats 90% of Wall Street hedge funds',
          'Why the middle class buys liabilities thinking they are assets',
        ],
      },
      {
        category: 'Silicon Valley & Founder Breakdowns',
        topics: [
          'How Nvidia CEO Jensen Huang bet the entire company on AI chips',
          'The Airbnb cereal box hustle that saved Brian Chesky from bankruptcy',
          'Vending machine side hustle: Real upfront costs and profit breakdown',
          'Why Rolex limits supply to make people wait 3 years for a watch',
        ],
      },
    ],
  },
};
