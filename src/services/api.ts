import { VideoItem, HookFormula, DailyIdea, ScheduleItem, ChannelId } from '../types/content';

export const SAMPLE_VIDEOS: VideoItem[] = [
  {
    id: 'sample-ig-india-1',
    channelId: 'instagram-india',
    title: 'Zerodha ka ₹8,000 Crore Secret: Zero VC Money! 🇮🇳🚀',
    hook: 'Ye startup ne bina 1 rupaye VC funding ke ₹8,000 Crore bana liye, aur kisi ko pata bhi nahi chala!',
    category: 'Indian Startup Case Studies',
    tone: 'High Energy & Storyteller',
    characterName: 'Kabir',
    scenes: [
      {
        sceneNumber: 1,
        startSec: 0,
        endSec: 6,
        characterPose: 'hook_shocked',
        characterEmotion: 'Shocked & Disbelief',
        metricCallout: '₹8,000 Cr Secret',
        backgroundScene: 'mumbai_tech_skyline',
        visualDescription: 'Kabir in modern indigo Nehru vest gasps with hands up as ₹8,000 Cr bootsrap empire headline appears with glowing rupee particles.',
        narration: 'Dosto, agar aapko lagta hai startup kholne ke liye hazaron crore ki funding chahiye, toh Nithin aur Nikhil Kamath ki kahani suno.',
        captionHighlight: '₹8,000 Cr Secret',
      },
      {
        sceneNumber: 2,
        startSec: 6,
        endSec: 13,
        characterPose: 'problem_concerned',
        characterEmotion: 'Concerned Analyst',
        metricCallout: '0.5% Commission Trap',
        backgroundScene: 'mumbai_tech_skyline',
        visualDescription: 'Kabir holds chin pensively pointing down at traditional brokers charging 0.5% commission on every trade.',
        narration: '2010 mein jab sabhi traditional brokers 0.5% commission le rahe the, traders ka aadha profit brokerage mein chala jata tha.',
        captionHighlight: '0.5% commission trap',
      },
      {
        sceneNumber: 3,
        startSec: 13,
        endSec: 20,
        characterPose: 'explaining_insight',
        characterEmotion: 'Illuminating Discovery',
        metricCallout: 'Flat ₹20 Revolution',
        backgroundScene: 'mumbai_tech_skyline',
        visualDescription: 'Kabir smiles confidently holding a golden ₹ rupee coin, explaining the flat ₹20 disruption.',
        narration: 'Zerodha ne game change kiya! Unhone seedha flat ₹20 per trade model nikala—chahe aap ₹1,000 ka trade karo ya ₹1 Crore ka.',
        captionHighlight: 'Flat ₹20 per trade',
      },
      {
        sceneNumber: 4,
        startSec: 20,
        endSec: 28,
        characterPose: 'chart_pointing',
        characterEmotion: 'Data Proof',
        metricCallout: '₹0 Ad Spend',
        backgroundScene: 'mumbai_tech_skyline',
        visualDescription: 'Kabir points right to a growing candlestick chart comparing zero marketing ad spend vs exponential organic word-of-mouth.',
        narration: 'Sabse crazy baat? Inhone marketing pe zero advertising spend kiya! Pura business pure word-of-mouth aur solid tech pe scale hua.',
        captionHighlight: 'Zero ad spend!',
      },
      {
        sceneNumber: 5,
        startSec: 28,
        endSec: 35,
        characterPose: 'celebrating_growth',
        characterEmotion: 'Triumphant Scale',
        metricCallout: '₹200 Cr Profit',
        backgroundScene: 'mumbai_tech_skyline',
        visualDescription: 'Kabir pumps his fist in victory with golden sparkle particles as profit compounding metric badge illuminates.',
        narration: 'Lesson clear hai: Agar aapka product customer ki pocket mein paise bacha raha hai, toh customer khud aapka marketer ban jata hai.',
        captionHighlight: 'Customer hi marketer',
      },
      {
        sceneNumber: 6,
        startSec: 35,
        endSec: 42,
        characterPose: 'cta_thumbsup',
        characterEmotion: 'Friendly Call to Action',
        metricCallout: 'Follow @vidpulse.india',
        backgroundScene: 'mumbai_tech_skyline',
        visualDescription: 'Kabir gives a cheerful double thumbs up pointing down to follow button with animated heart badges.',
        narration: 'Kya aap Zerodha use karte ho ya Groww? Comment mein batao aur follow karo roz ke smart Indian money hacks ke liye!',
        captionHighlight: 'Comment niche karo!',
      },
    ],
    description: `Bina VC funding ke ₹8,000 Cr ka bootstrapped empire kaise bana? 📈
Zerodha ne traditional brokers ki 0.5% commission loot ko sirf ₹20 flat brokerage se replace kar diya. 

Aap kis broker pe trade karte ho? Comment below! 👇
Follow @VidPulseIndia for daily smart Indian business and money secrets!`,
    hashtags: [
      '#IndianStartups',
      '#Zerodha',
      '#MoneyHacksIndia',
      '#FinTechIndia',
      '#PersonalFinanceHinglish',
      '#StockMarketIndia',
      '#BusinessCaseStudy',
      '#EntrepreneurshipIndia',
    ],
    keyTakeaway: 'Focus on solving a real pricing pain point; word of mouth beats vanity VC burning.',
    estimatedDurationSec: 42,
    publicationStatus: 'ready_to_export',
    mp4Url: '/exports/VidPulse_Zerodha_ka__8_000_Crore_Secret_1792861997312.mp4',
    mp4FileSize: '0.83 MB',
    mp4GeneratedAt: new Date(Date.now() - 3600000).toISOString(),
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
    scheduledFor: '2026-10-25',
    scheduledTime: '19:00',
  },
  {
    id: 'sample-yt-usa-1',
    channelId: 'youtube-usa',
    title: 'Why Costco’s CEO Threatened Murder Over a $1.50 Hot Dog 🌭🇺🇸',
    hook: 'If you ever wondered why Costco’s hot dog is still $1.50 since 1985, this CEO quote will blow your mind.',
    category: 'Legendary Company Unit Economics',
    tone: 'Curiosity Gap & High Retention',
    characterName: 'Alex',
    scenes: [
      {
        sceneNumber: 1,
        startSec: 0,
        endSec: 6,
        characterPose: 'hook_shocked',
        characterEmotion: 'Shocked Hook',
        metricCallout: '$1.50 Since 1985',
        backgroundScene: 'wallst_ny_skyline',
        visualDescription: 'Alex in modern blazer gestures in shock as iconic $1.50 hot dog combo sign and 1985 vs 2026 inflation graphic float by.',
        narration: 'Inflation skyrocketed by over 300% since 1985, but Costco still sells its jumbo hot dog and soda for exactly one dollar and fifty cents.',
        captionHighlight: '$1.50 since 1985',
      },
      {
        sceneNumber: 2,
        startSec: 6,
        endSec: 13,
        characterPose: 'problem_concerned',
        characterEmotion: 'Concerned Executive',
        metricCallout: 'Losing Millions',
        backgroundScene: 'wallst_ny_skyline',
        visualDescription: 'Alex rubs his chin thoughtfully as red warning banner displays millions lost on hot dog supplies.',
        narration: 'When the new CEO told founder Jim Sinegal that the food court was hemorrhaging cash, Jim gave an unforgettable warning.',
        captionHighlight: 'Losing millions',
      },
      {
        sceneNumber: 3,
        startSec: 13,
        endSec: 20,
        characterPose: 'explaining_insight',
        characterEmotion: 'Unbelievable Quote',
        metricCallout: 'Founder Threat',
        backgroundScene: 'wallst_ny_skyline',
        visualDescription: 'Alex points with an index finger holding a gold dollar coin as the famous CEO threat quote lights up in bold neon.',
        narration: 'Jim literally told him: "If you raise the effing hot dog, I will kill you. Figure it out."',
        captionHighlight: 'I will kill you',
      },
      {
        sceneNumber: 4,
        startSec: 20,
        endSec: 28,
        characterPose: 'chart_pointing',
        characterEmotion: 'Ingenious Strategy',
        metricCallout: 'Own Factory Plant',
        backgroundScene: 'wallst_ny_skyline',
        visualDescription: 'Alex points right to a 3D diagram of Costco building their own massive meat processing plant in California.',
        narration: 'Instead of raising prices, Costco literally built their own massive meat processing plant in California to slash supply costs in half.',
        captionHighlight: 'Built own factory',
      },
      {
        sceneNumber: 5,
        startSec: 28,
        endSec: 35,
        characterPose: 'celebrating_growth',
        characterEmotion: 'Loss Leader Masterclass',
        metricCallout: '$150 Avg Cart',
        backgroundScene: 'wallst_ny_skyline',
        visualDescription: 'Alex pumps fist in victory as customer diagram shows $1.50 hot dog driving $150 average checkout carts.',
        narration: 'Why? That $1.50 hot dog gets 130 million paying members into the store every year, where the average cart size hits over $150.',
        captionHighlight: '$150 cart size!',
      },
      {
        sceneNumber: 6,
        startSec: 35,
        endSec: 42,
        characterPose: 'cta_thumbsup',
        characterEmotion: 'Enthusiastic Call to Action',
        metricCallout: 'Subscribe @vidpulse.usa',
        backgroundScene: 'wallst_ny_skyline',
        visualDescription: 'Alex gives a double thumbs-up pointing down to the YouTube subscribe button with floating play icons.',
        narration: 'It’s the greatest loss leader in corporate history. Subscribe for daily 30-second business breakdowns you won’t learn in business school!',
        captionHighlight: 'Subscribe for daily!',
      },
    ],
    description: `Costco sells over 130 million hot dogs every single year at a staggering loss. Here is the unhinged business strategy behind the legendary $1.50 price tag.

Drop your favorite Costco item in the comments! 👇
Subscribe for daily short business breakdowns!`,
    hashtags: [
      '#Shorts',
      '#Costco',
      '#BusinessStory',
      '#Economics',
      '#MoneyTok',
      '#Entrepreneurship',
      '#RetailHacks',
      '#FinanceFacts',
    ],
    keyTakeaway: 'Loss leaders with fanatic loyalty generate 10x downstream revenue.',
    estimatedDurationSec: 42,
    publicationStatus: 'ready_to_export',
    mp4Url: '/exports/VidPulse_Why_Costcos_CEO_Threatened_Mur_1792862033417.mp4',
    mp4FileSize: '0.94 MB',
    mp4GeneratedAt: new Date(Date.now() - 1800000).toISOString(),
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
    scheduledFor: '2026-10-25',
    scheduledTime: '12:00',
  },
];

export async function fetchVideos(): Promise<VideoItem[]> {
  try {
    const res = await fetch('/api/videos');
    if (!res.ok) throw new Error('Failed to fetch videos from server');
    const data = await res.json();
    if (!Array.isArray(data?.videos)) {
      throw new Error('Invalid videos response from server');
    }
    // An empty server list is valid; do not resurrect sample records.
    return data.videos;
  } catch (err) {
    console.warn('Backend fetch failed, falling back to local store', err);
    try {
      const local = localStorage.getItem('vidpulse_videos');
      if (!local) return SAMPLE_VIDEOS;
      const parsed: unknown = JSON.parse(local);
      return Array.isArray(parsed) ? (parsed as VideoItem[]) : SAMPLE_VIDEOS;
    } catch (storageError) {
      console.warn('Local video cache is unavailable or invalid', storageError);
      return SAMPLE_VIDEOS;
    }
  }
}

export async function saveVideo(video: VideoItem): Promise<VideoItem> {
  let response: Response;
  try {
    response = await fetch('/api/videos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(video),
    });
  } catch (networkError) {
    // Only a network failure enables offline mode. HTTP/API errors must remain visible.
    console.warn('Backend unavailable, saving video to local cache', networkError);
    try {
      const cached = localStorage.getItem('vidpulse_videos');
      const parsed: unknown = cached ? JSON.parse(cached) : [];
      if (!Array.isArray(parsed)) {
        throw new Error('Local video cache has an invalid format.');
      }
      const localVideos = parsed as VideoItem[];
      const idx = localVideos.findIndex((item) => item.id === video.id);
      if (idx >= 0) localVideos[idx] = video;
      else localVideos.unshift(video);
      localStorage.setItem('vidpulse_videos', JSON.stringify(localVideos));
      return video;
    } catch (storageError) {
      console.error('Unable to save video to local storage', storageError);
      throw new Error('The server is unavailable and the local video cache could not be saved.');
    }
  }

  if (!response.ok) {
    throw new Error(`Failed to save video on server (HTTP ${response.status}).`);
  }

  let data: { video?: VideoItem };
  try {
    data = await response.json();
  } catch {
    throw new Error('The server returned an invalid save response.');
  }
  if (!data?.video) {
    throw new Error('The server returned an invalid save response.');
  }
  return data.video;
}

export async function deleteVideo(id: string): Promise<boolean> {
  let response: Response;
  try {
    response = await fetch(`/api/videos/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch (err) {
    // Offline mode: update the local cache only when the server cannot be reached.
    console.warn('Backend delete unavailable, removing from local cache', err);
    try {
      const localVideos: VideoItem[] = JSON.parse(localStorage.getItem('vidpulse_videos') || '[]');
      localStorage.setItem(
        'vidpulse_videos',
        JSON.stringify(localVideos.filter((video) => video.id !== id))
      );
      return true;
    } catch (storageError) {
      console.error('Unable to delete video from local storage', storageError);
      return false;
    }
  }

  // A server-side failure must not be reported as a successful deletion.
  if (!response.ok) {
    console.error('Backend rejected video deletion:', response.status);
    return false;
  }
  return true;
}

export interface ApiError extends Error {
  isTemporary?: boolean;
  status?: number;
  originalMessage?: string;
}

/**
 * Safely parses fetch responses to handle both JSON payloads and upstream HTML error
 * pages (e.g. 502/503/504 gateway timeouts or Cloud Run proxy HTML responses).
 * Guarantees that SyntaxError: Unexpected token '<' will never escape to user-facing UI.
 */
async function safeParseApiResponse<T>(res: Response, defaultErrorMessage: string): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.toLowerCase().includes('application/json');

  let data: any = null;
  let rawText = '';

  if (isJson) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  } else {
    try {
      rawText = await res.text();
    } catch {
      rawText = '';
    }
  }

  if (!res.ok) {
    const isHtml =
      !isJson &&
      (rawText.toLowerCase().includes('<!doctype') ||
        rawText.toLowerCase().includes('<html') ||
        rawText.toLowerCase().includes('<head') ||
        rawText.toLowerCase().includes('<body'));

    let friendlyMessage = defaultErrorMessage;
    let originalMsg = '';

    if (data && data.error) {
      friendlyMessage = data.error;
      originalMsg = data.originalMessage || data.error;
    } else if (res.status === 503 || res.status === 502 || res.status === 504) {
      friendlyMessage =
        'The Gemini AI model is currently experiencing high demand upstream (HTTP ' +
        res.status +
        '). Google’s service is temporarily busy. Your topic and settings are preserved below—please tap Retry in a few moments.';
      originalMsg = isHtml
        ? `Upstream Gateway HTML (${res.status} ${res.statusText})`
        : rawText.slice(0, 300) || `${res.status} ${res.statusText}`;
    } else if (res.status === 429) {
      friendlyMessage =
        'AI rate limit temporarily reached. We retried automatically, but the quota is currently full. Please wait a few moments and tap Retry.';
      originalMsg = isHtml ? `Rate Limit Gateway HTML (${res.status})` : rawText.slice(0, 300);
    } else if (res.status === 404) {
      friendlyMessage = `API endpoint was not found (HTTP 404).`;
      originalMsg = isHtml ? 'API 404 HTML Route Error' : rawText.slice(0, 300);
    } else if (isHtml) {
      friendlyMessage = `The server returned an unexpected web page response (HTTP ${res.status}). Please try again.`;
      originalMsg = `Server Gateway returned HTML instead of JSON (${res.status})`;
    } else if (rawText) {
      friendlyMessage = rawText.slice(0, 200);
      originalMsg = rawText;
    }

    const error: ApiError = new Error(friendlyMessage);
    error.status = res.status;
    error.isTemporary =
      data && data.isTemporary !== undefined
        ? Boolean(data.isTemporary)
        : res.status === 503 || res.status === 429 || res.status === 502 || res.status === 504 || res.status >= 500;
    error.originalMessage = originalMsg || friendlyMessage;
    throw error;
  }

  // If res.ok is true, but content is HTML (e.g. Vite SPA wildcard route fallback)
  if (!isJson) {
    const error: ApiError = new Error(
      `Received non-JSON response from server (HTTP ${res.status}). Please try again.`
    );
    error.status = res.status;
    error.isTemporary = true;
    error.originalMessage = rawText.slice(0, 200) || 'Expected application/json response';
    throw error;
  }

  return data as T;
}

export async function generateContentAI(params: {
  channelId: ChannelId;
  topic: string;
  category?: string;
  tone?: string;
  targetDurationSec?: number;
}): Promise<Partial<VideoItem>> {
  const res = await fetch('/api/generate-content', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const result = await safeParseApiResponse<{ success: boolean; data: Partial<VideoItem> }>(
    res,
    'The AI service is currently unavailable. Please try again.'
  );
  return result.data;
}

export async function generateHooksAI(params: {
  channelId: ChannelId;
  topic: string;
  contextScript?: string;
}): Promise<HookFormula[]> {
  const res = await fetch('/api/generate-hooks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const result = await safeParseApiResponse<{ success: boolean; hooks: HookFormula[] }>(
    res,
    'Failed to generate hooks due to AI service unavailability.'
  );
  return result.hooks || [];
}

export async function generateDailyIdeasAI(params: {
  channelId: ChannelId;
  niche?: string;
  count?: number;
}): Promise<DailyIdea[]> {
  try {
    const res = await fetch('/api/generate-ideas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    const result = await safeParseApiResponse<{ success: boolean; ideas: DailyIdea[] }>(
      res,
      'Failed to brainstorm ideas due to AI service unavailability.'
    );
    return result.ideas || [];
  } catch (error: any) {
    // Keep blank-topic creation automatic even when the API gateway or Gemini is
    // temporarily unavailable. Never hide authentication or validation failures.
    const isTemporary =
      error?.isTemporary === true ||
      [429, 500, 502, 503, 504].includes(Number(error?.status)) ||
      error?.name === 'TypeError';
    if (!isTemporary) throw error;

    const indiaIdeas: DailyIdea[] = [
      { id: 'local-in-1', title: 'Why India’s UPI QR Code Changed Small Businesses Forever', category: 'Indian Business', angle: 'How small merchants adopted digital payments at scale', targetAudience: 'Indian students, salaried viewers and small-business owners', hookSample: 'Aaj chhote dukaan wale bhi digital payment se business kaise badha rahe hain?', estimatedViewsTier: 'High Reach (500K)' },
      { id: 'local-in-2', title: 'The Hidden Business Model Behind India’s 10-Minute Delivery Race', category: 'Startup & Founder Stories', angle: 'Convenience, delivery costs and unit economics', targetAudience: 'Indian startup and business-curious viewers', hookSample: '10 minute delivery companies actually paisa kaise banati hain?', estimatedViewsTier: 'Viral (1M+)' },
      { id: 'local-in-3', title: 'SIP vs Keeping Cash: What Compounding Can Change Over 10 Years', category: 'Money & Wealth Hacks', angle: 'Explain compounding with a simple rupee example without promising returns', targetAudience: 'Indian first-time investors and young earners', hookSample: 'Har mahine thoda invest karne se 10 saal mein kya farak pad sakta hai?', estimatedViewsTier: 'High Reach (500K)' },
      { id: 'local-in-4', title: 'How Zerodha Built a Brokerage Business Without Traditional Branches', category: 'Company Unit Economics', angle: 'Technology, low costs and customer-led growth', targetAudience: 'Indian finance and startup viewers', hookSample: 'Zerodha ne traditional brokerage ka game kaise badla?', estimatedViewsTier: 'Viral (1M+)' },
      { id: 'local-in-5', title: 'Why Your Salary Disappears Before Month-End: The 3-Bucket Budget', category: 'Saving & Compounding', angle: 'A practical needs, savings and wants budgeting framework', targetAudience: 'Indian salaried professionals and young adults', hookSample: 'Salary aate hi khatam ho jaati hai? Ye 3-bucket rule samjho.', estimatedViewsTier: 'High Reach (500K)' },
      { id: 'local-in-6', title: 'How a Small Indian D2C Brand Builds Trust Without Huge Ads', category: 'Startup & Founder Stories', angle: 'Community, repeat customers and smart distribution', targetAudience: 'Indian founders and aspiring entrepreneurs', hookSample: 'Bina crore ke ads ke ek chhota brand trust kaise banata hai?', estimatedViewsTier: 'Steady Compounder (100K)' },
    ];
    const usaIdeas: DailyIdea[] = [
      { id: 'local-us-1', title: 'The $1.50 Costco Hot Dog: A Masterclass in Loss-Leader Pricing', category: 'Company Unit Economics', angle: 'How a low-price item can strengthen customer loyalty and store traffic', targetAudience: 'US business, retail and personal-finance viewers', hookSample: 'Why has Costco refused to raise its hot dog price for decades?', estimatedViewsTier: 'Viral (1M+)' },
      { id: 'local-us-2', title: 'How Dollar Stores Make Money on Tiny Margins', category: 'Company Unit Economics', angle: 'Product mix, inventory turns and neighborhood convenience', targetAudience: 'American business-curious viewers', hookSample: 'How does a store make money selling so many things for just a few dollars?', estimatedViewsTier: 'High Reach (500K)' },
      { id: 'local-us-3', title: 'Roth IRA vs Regular Savings: Understanding Long-Term Compounding', category: 'Money & Wealth Hacks', angle: 'Explain tax treatment and compounding without guaranteeing returns', targetAudience: 'US young professionals and beginner investors', hookSample: 'What makes a Roth IRA different from simply leaving money in a bank account?', estimatedViewsTier: 'High Reach (500K)' },
      { id: 'local-us-4', title: 'Why Trader Joe’s Keeps Its Stores Small', category: 'Startup & Founder Stories', angle: 'Private labels, focused assortment and customer experience', targetAudience: 'US retail and entrepreneurship viewers', hookSample: 'Why does Trader Joe’s avoid looking like a giant supermarket?', estimatedViewsTier: 'High Reach (500K)' },
      { id: 'local-us-5', title: 'The Subscription Trap: How Free Trials Turn Into Recurring Revenue', category: 'Saving & Compounding', angle: 'Recurring billing, retention and consumer awareness', targetAudience: 'American consumers and business viewers', hookSample: 'That free trial may be worth more to the company than you think.', estimatedViewsTier: 'Steady Compounder (100K)' },
      { id: 'local-us-6', title: 'How Costco’s Membership Model Creates Predictable Revenue', category: 'Company Unit Economics', angle: 'Membership fees, renewal behavior and retail economics', targetAudience: 'US startup and business-curious viewers', hookSample: 'What if a retailer made money before you even bought anything?', estimatedViewsTier: 'Viral (1M+)' },
    ];
    const pool = params.channelId === 'instagram-india' ? indiaIdeas : usaIdeas;
    const count = Math.max(1, Math.min(params.count || 1, pool.length));
    const offset = Math.floor(Date.now() / 1000) % pool.length;
    const ideas = Array.from({ length: count }, (_, index) => {
      const idea = pool[(offset + index) % pool.length];
      return { ...idea, id: `${idea.id}-${Date.now()}-${index}` };
    });
    console.warn('[generateDailyIdeasAI] Using channel-specific local fallback topics after temporary AI/API failure.');
    return ideas;
  }
}

export async function uploadYoutubeVideo(params: {
  mp4Url: string;
  title: string;
  description: string;
}): Promise<{ videoId: string; url: string; privacyStatus: 'private' }> {
  let fileName = '';
  try {
    const parsedUrl = new URL(params.mp4Url, window.location.origin);
    if (parsedUrl.origin !== window.location.origin || !parsedUrl.pathname.startsWith('/exports/')) {
      throw new Error('The video must be a generated MP4 stored in VidPulse exports.');
    }
    fileName = decodeURIComponent(parsedUrl.pathname.split('/').pop() || '');
  } catch (error) {
    if (error instanceof Error && error.message.includes('generated MP4')) throw error;
    throw new Error('The generated MP4 link is invalid. Please render the video again.');
  }
  const res = await fetch('/api/youtube/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName, title: params.title, description: params.description })
  });
  const result = await safeParseApiResponse<{
    success: boolean;
    videoId: string;
    url: string;
    privacyStatus: 'private';
  }>(res, 'YouTube upload failed. Please try again.');
  return { videoId: result.videoId, url: result.url, privacyStatus: result.privacyStatus };
}

export async function verifyPublishUrl(params: {
  platform: 'instagram' | 'youtube';
  liveUrl: string;
  videoId?: string;
}): Promise<{
  success: boolean;
  verified: boolean;
  platform: string;
  postId: string;
  liveUrl: string;
  message: string;
}> {
  const res = await fetch('/api/verify-publish-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  return safeParseApiResponse(res, 'Failed to verify publication URL.');
}

export async function fetchPlatformStatus(): Promise<any> {
  const res = await fetch('/api/platform-status');
  return safeParseApiResponse(res, 'Failed to fetch platform status.');
}

export async function requestServerTTS(text: string, channelId: ChannelId): Promise<string | null> {
  try {
    const res = await fetch('/api/generate-tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, channelId }),
    });
    const data = await safeParseApiResponse<any>(res, 'Failed to generate TTS audio.');
    if (data && data.success && data.audioUrl) {
      return data.audioUrl;
    }
  } catch (err) {
    console.warn('Server TTS unavailable, client fallback will be used:', err);
  }
  return null;
}

export async function generateMp4VideoAI(params: {
  video: VideoItem;
  voicePreference?: string;
  bgmStyle?: string;
  bgmVolume?: number;
}): Promise<{
  success: boolean;
  mp4Url: string;
  fileName: string;
  fileSizeMb: string;
  durationSec: number;
  voiceUsed: string;
  hasVoiceover: boolean;
}> {
  const controller = new AbortController();
  const renderTimeout = setTimeout(() => controller.abort(), 9 * 60 * 1000);

  try {
    const res = await fetch('/api/generate-mp4-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal,
    });

    return await safeParseApiResponse(res, 'Failed to render MP4 video.');
  } catch (error: any) {
    if (error?.name === 'AbortError') {
      throw new Error('MP4 rendering took longer than 9 minutes. The request was stopped. Please check the Render server logs before retrying.');
    }
    throw error;
  } finally {
    clearTimeout(renderTimeout);
  }
}

export async function convertWebmToMp4AI(params: {
  videoBase64: string;
  title: string;
}): Promise<{
  success: boolean;
  mp4Url: string;
  fileName: string;
  fileSizeMb: string;
}> {
  const res = await fetch('/api/convert-to-mp4', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  return safeParseApiResponse(res, 'Failed to convert video to MP4.');
}
