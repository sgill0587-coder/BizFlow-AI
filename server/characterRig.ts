/**
 * Character Rigging and Story Visuals Engine for VidPulse 9:16 Studio
 * Provides high-appeal 2D/3D cartoon character animations with:
 * - Expressive facial features (eyes, blinking cycle, brows, speech mouth visemes)
 * - Channel-specific character personas:
 *   - "Kabir" (India): Charismatic Indian fintech creator with Nehru vest and rupee motifs
 *   - "Alex" (USA): Dynamic American business entrepreneur with modern blazer and dollar motifs
 * - Pose-based body gestures matching each scene's narrative beat
 * - Fluid floating breathing and idle bobbing animation
 */

export type CharacterId = 'kabir-india' | 'alex-usa';

export type CharacterPose =
  | 'hook_shocked'
  | 'problem_concerned'
  | 'explaining_insight'
  | 'chart_pointing'
  | 'celebrating_growth'
  | 'thinking_rule'
  | 'cta_thumbsup';

export interface CharacterRenderState {
  characterId: CharacterId;
  pose: CharacterPose;
  frame: number;
  fps: number;
  isSpeaking: boolean;
  scale?: number;
  cx?: number;
  cy?: number;
}

export interface StorySceneData {
  sceneNumber: number;
  totalScenes: number;
  title: string;
  visualDescription: string;
  narration: string;
  captionHighlight: string;
  metricCallout?: string;
  channelId: 'instagram-india' | 'youtube-usa';
}

/**
 * Generates an animated SVG character for the current frame
 */
export function renderCharacterSvg(state: CharacterRenderState): string {
  const { characterId, pose, frame, fps, isSpeaking } = state;
  const isIndia = characterId === 'kabir-india';

  const timeSec = frame / fps;
  // Natural floating breathing oscillation
  const breathY = Math.sin(timeSec * 3.5) * 6;
  const breathScaleX = 1 + Math.sin(timeSec * 3.5) * 0.015;
  const headBobAngle = Math.sin(timeSec * 2.5) * 2.5;

  // Eye blinking cycle: blinks for 0.2s every 3.2s
  const blinkCycle = timeSec % 3.2;
  const isBlinking = blinkCycle < 0.2;

  // Speech mouth viseme animation (cycles between 4 mouth shapes while speaking)
  let mouthViseme = 0; // 0: closed smile, 1: small open, 2: wide open, 3: round vowel
  if (isSpeaking) {
    mouthViseme = Math.floor(frame / 2) % 4;
  }

  // Skin tones & styling
  const skinColor = isIndia ? '#d49c6a' : '#f8ceb0';
  const skinShadow = isIndia ? '#b87c4b' : '#dfa989';
  const blushColor = isIndia ? 'rgba(239, 68, 68, 0.15)' : 'rgba(244, 63, 94, 0.2)';
  const hairColor = isIndia ? '#1e1b2e' : '#2d1e18';
  const hairHighlight = isIndia ? '#3b3355' : '#4a3328';
  const clothingColor = isIndia ? '#1e1b4b' : '#0f172a'; // Navy Nehru vest or Tech blazer
  const innerShirt = '#f8fafc';
  const accentTrim = isIndia ? '#f59e0b' : '#3b82f6'; // Gold Nehru trim or Blue accent

  // Eye expression by pose
  let eyeScaleY = isBlinking ? 0.08 : 1.0;
  let pupilOffsetY = 0;
  let browAngle = 0;
  let browOffsetY = 0;

  if (pose === 'hook_shocked') {
    eyeScaleY = isBlinking ? 0.08 : 1.25;
    browOffsetY = -8;
    browAngle = isIndia ? -6 : -5;
  } else if (pose === 'problem_concerned') {
    eyeScaleY = isBlinking ? 0.08 : 0.85;
    browOffsetY = 4;
    browAngle = 8;
    pupilOffsetY = 3;
  } else if (pose === 'explaining_insight') {
    browOffsetY = -4;
    browAngle = -4;
  } else if (pose === 'celebrating_growth') {
    eyeScaleY = isBlinking ? 0.08 : 1.1;
    browOffsetY = -6;
  } else if (pose === 'thinking_rule') {
    pupilOffsetY = -4;
    browOffsetY = -2;
    browAngle = 4;
  }

  // Mouth SVG paths based on viseme and emotion
  let mouthSvg = '';
  if (mouthViseme === 0 || !isSpeaking) {
    if (pose === 'problem_concerned') {
      // Concerned wavy closed mouth
      mouthSvg = `<path d="M -16 28 Q 0 24 16 27" stroke="#7c2d12" stroke-width="3" fill="none" stroke-linecap="round" />`;
    } else {
      // Warm confident smile
      mouthSvg = `
        <path d="M -18 24 Q 0 34 18 24" stroke="#7c2d12" stroke-width="3.5" fill="none" stroke-linecap="round" />
        <path d="M -14 25 Q 0 32 14 25" fill="#ffffff" opacity="0.9" />
      `;
    }
  } else if (mouthViseme === 1) {
    // Talking small open
    mouthSvg = `
      <ellipse cx="0" cy="28" rx="14" ry="8" fill="#581c1c" stroke="#7c2d12" stroke-width="2.5" />
      <path d="M -10 24 Q 0 26 10 24" stroke="#ffffff" stroke-width="3" fill="none" />
      <ellipse cx="0" cy="31" rx="8" ry="4" fill="#ef4444" opacity="0.8" />
    `;
  } else if (mouthViseme === 2) {
    // Talking wide open
    mouthSvg = `
      <ellipse cx="0" cy="30" rx="18" ry="12" fill="#450a0a" stroke="#7c2d12" stroke-width="3" />
      <path d="M -14 24 Q 0 26 14 24" stroke="#ffffff" stroke-width="3.5" fill="none" />
      <ellipse cx="0" cy="34" rx="10" ry="6" fill="#f87171" opacity="0.9" />
    `;
  } else {
    // Round vowel 'O'
    mouthSvg = `
      <ellipse cx="0" cy="29" rx="11" ry="13" fill="#450a0a" stroke="#7c2d12" stroke-width="3" />
      <ellipse cx="0" cy="34" rx="6" ry="5" fill="#f87171" opacity="0.8" />
    `;
  }

  // Arm & Hand gestures based on pose
  let armsSvg = '';
  const handBob = Math.sin(timeSec * 4) * 5;

  if (pose === 'hook_shocked') {
    // Both hands raised in surprise/excitement
    armsSvg = `
      <!-- Left Arm Raised -->
      <path d="M -70 120 Q -110 80 -100 40" stroke="${clothingColor}" stroke-width="26" stroke-linecap="round" fill="none" />
      <circle cx="-100" cy="32" r="15" fill="${skinColor}" />
      <circle cx="-105" cy="22" r="5" fill="${skinColor}" />
      <circle cx="-98" cy="20" r="5" fill="${skinColor}" />
      <!-- Right Arm Pointing Up -->
      <path d="M 70 120 Q 110 80 100 40" stroke="${clothingColor}" stroke-width="26" stroke-linecap="round" fill="none" />
      <circle cx="100" cy="32" r="15" fill="${skinColor}" />
      <circle cx="105" cy="22" r="5" fill="${skinColor}" />
      <circle cx="98" cy="20" r="5" fill="${skinColor}" />
    `;
  } else if (pose === 'problem_concerned') {
    // Left hand on chin, right hand on hip
    armsSvg = `
      <!-- Right Hand On Hip -->
      <path d="M 70 125 Q 105 150 95 180" stroke="${clothingColor}" stroke-width="24" stroke-linecap="round" fill="none" />
      <circle cx="95" cy="182" r="14" fill="${skinColor}" />
      <!-- Left Arm Thinking to Chin -->
      <path d="M -70 125 Q -95 90 -40 50" stroke="${clothingColor}" stroke-width="24" stroke-linecap="round" fill="none" />
      <circle cx="-38" cy="46" r="14" fill="${skinColor}" />
    `;
  } else if (pose === 'chart_pointing') {
    // Right arm extended pointing to chart
    armsSvg = `
      <!-- Left Arm Relaxed Gesture -->
      <path d="M -70 125 Q -95 160 -80 190" stroke="${clothingColor}" stroke-width="24" stroke-linecap="round" fill="none" />
      <circle cx="-80" cy="192" r="14" fill="${skinColor}" />
      <!-- Right Arm Extended Pointing Right -->
      <path d="M 70 120 Q 115 110 145 95" stroke="${clothingColor}" stroke-width="24" stroke-linecap="round" fill="none" />
      <!-- Hand with Pointing Index Finger -->
      <circle cx="152" cy="92" r="13" fill="${skinColor}" />
      <rect x="156" y="86" width="18" height="8" rx="4" fill="${skinColor}" transform="rotate(-15 156 86)" />
    `;
  } else if (pose === 'celebrating_growth') {
    // Right fist pumped high in victory, left hand cheering
    armsSvg = `
      <!-- Left Hand Cheering -->
      <path d="M -70 120 Q -105 90 -90 60" stroke="${clothingColor}" stroke-width="26" stroke-linecap="round" fill="none" />
      <circle cx="-90" cy="55" r="15" fill="${skinColor}" />
      <!-- Right Fist Pumped High -->
      <path d="M 70 120 Q 100 60 90 10" stroke="${clothingColor}" stroke-width="26" stroke-linecap="round" fill="none" />
      <circle cx="90" cy="5" r="16" fill="${skinColor}" />
      <!-- Fist Knuckles -->
      <rect x="80" y="-3" width="18" height="12" rx="4" fill="${skinShadow}" />
      <!-- Victory Sparkles -->
      <path d="M 115 -10 L 125 -10 M 120 -15 L 120 -5" stroke="#facc15" stroke-width="3" stroke-linecap="round" />
      <path d="M 70 -25 L 75 -20" stroke="#facc15" stroke-width="3" stroke-linecap="round" />
    `;
  } else if (pose === 'cta_thumbsup') {
    // Big double thumbs up
    armsSvg = `
      <!-- Left Arm Thumbs Up -->
      <path d="M -70 125 Q -100 110 -80 75" stroke="${clothingColor}" stroke-width="24" stroke-linecap="round" fill="none" />
      <circle cx="-80" cy="72" r="14" fill="${skinColor}" />
      <rect x="-85" y="55" width="8" height="18" rx="4" fill="${skinColor}" transform="rotate(-10 -85 55)" />
      <!-- Right Arm Thumbs Up -->
      <path d="M 70 125 Q 100 110 80 75" stroke="${clothingColor}" stroke-width="24" stroke-linecap="round" fill="none" />
      <circle cx="80" cy="72" r="14" fill="${skinColor}" />
      <rect x="77" y="55" width="8" height="18" rx="4" fill="${skinColor}" transform="rotate(10 77 55)" />
    `;
  } else {
    // explaining_insight or thinking_rule: Open hand holding prop/explaining
    armsSvg = `
      <!-- Left Arm Holding Device / Open Palm -->
      <path d="M -70 125 Q -100 120 -85 90" stroke="${clothingColor}" stroke-width="24" stroke-linecap="round" fill="none" />
      <circle cx="-85" cy="85" r="14" fill="${skinColor}" />
      ${
        isIndia
          ? `<!-- Floating Gold Rupee Coin above hand -->
             <circle cx="-85" cy="${60 + handBob}" r="16" fill="#facc15" stroke="#d97706" stroke-width="2" />
             <text x="-85" y="${66 + handBob}" font-family="sans-serif" font-weight="900" font-size="16" fill="#78350f" text-anchor="middle">₹</text>`
          : `<!-- Floating Gold Dollar Coin above hand -->
             <circle cx="-85" cy="${60 + handBob}" r="16" fill="#22c55e" stroke="#15803d" stroke-width="2" />
             <text x="-85" y="${66 + handBob}" font-family="sans-serif" font-weight="900" font-size="16" fill="#ffffff" text-anchor="middle">$</text>`
      }
      <!-- Right Arm Gesturing Explaining -->
      <path d="M 70 125 Q 100 135 110 110" stroke="${clothingColor}" stroke-width="24" stroke-linecap="round" fill="none" />
      <circle cx="112" cy="105" r="14" fill="${skinColor}" />
    `;
  }

  // Hair style specifics
  let hairSvg = '';
  if (isIndia) {
    // Kabir: Stylish Indian textured modern pompadour/quiff with fade
    hairSvg = `
      <!-- Hair Base -->
      <path d="M -54 -30 C -55 -75 -10 -90 0 -90 C 20 -90 55 -75 54 -30 C 54 -15 50 0 46 8 C 42 -20 30 -60 0 -62 C -30 -60 -42 -20 -46 8 C -50 0 -54 -15 -54 -30 Z" fill="${hairColor}" />
      <!-- Modern Voluminous Top Waves -->
      <path d="M -48 -55 C -35 -92 10 -98 35 -75 C 50 -60 52 -45 52 -35 C 42 -62 10 -72 -20 -60 C -38 -52 -44 -40 -48 -55 Z" fill="${hairHighlight}" />
      <path d="M -25 -70 C 5 -100 45 -85 45 -60" stroke="${hairHighlight}" stroke-width="4" stroke-linecap="round" fill="none" />
      <!-- Side Fade Burns -->
      <rect x="-53" y="-20" width="7" height="24" rx="3.5" fill="${hairColor}" opacity="0.9" />
      <rect x="46" y="-20" width="7" height="24" rx="3.5" fill="${hairColor}" opacity="0.9" />
    `;
  } else {
    // Alex: American stylish textured parted hair
    hairSvg = `
      <!-- Hair Base -->
      <path d="M -52 -32 C -55 -80 -15 -88 5 -88 C 30 -88 55 -72 52 -32 C 52 -18 48 5 44 10 C 40 -15 28 -55 5 -55 C -25 -55 -38 -15 -44 10 C -48 5 -52 -18 -52 -32 Z" fill="${hairColor}" />
      <!-- Swept Part Highlights -->
      <path d="M -40 -50 C -20 -82 25 -82 45 -55 C 30 -68 5 -68 -15 -55" stroke="${hairHighlight}" stroke-width="5" stroke-linecap="round" fill="none" />
      <rect x="-51" y="-18" width="6" height="22" rx="3" fill="${hairColor}" />
      <rect x="45" y="-18" width="6" height="22" rx="3" fill="${hairColor}" />
    `;
  }

  // Torso Clothing specifics
  let clothingSvg = '';
  if (isIndia) {
    // Kabir: Modern Indian Mandarin collar / Nehru jacket with gold buttons
    clothingSvg = `
      <!-- White Banded Collar Shirt Base -->
      <path d="M -65 110 L 65 110 L 80 230 L -80 230 Z" fill="${innerShirt}" />
      <!-- Royal Indigo / Teal Nehru Vest -->
      <path d="M -65 115 C -40 110 40 110 65 115 L 75 230 L -75 230 Z" fill="${clothingColor}" />
      <!-- Mandarin Collar Stand -->
      <rect x="-32" y="88" width="64" height="22" rx="6" fill="${clothingColor}" stroke="${accentTrim}" stroke-width="2" />
      <!-- Center Gold Button Placket -->
      <line x1="0" y1="110" x2="0" y2="230" stroke="${accentTrim}" stroke-width="3" />
      <circle cx="0" cy="125" r="4" fill="${accentTrim}" />
      <circle cx="0" cy="150" r="4" fill="${accentTrim}" />
      <circle cx="0" cy="175" r="4" fill="${accentTrim}" />
      <circle cx="0" cy="200" r="4" fill="${accentTrim}" />
      <!-- Pocket Square with Saffron Accent -->
      <rect x="-52" y="145" width="22" height="6" rx="2" fill="#334155" />
      <polygon points="-46,145 -41,135 -36,145" fill="#f97316" />
    `;
  } else {
    // Alex: Modern Navy Blazer over Charcoal Tee
    clothingSvg = `
      <!-- Charcoal Inner Crew Tee -->
      <path d="M -60 110 L 60 110 L 75 230 L -75 230 Z" fill="#334155" />
      <!-- Blazer Left & Right Lapels -->
      <path d="M -75 115 L -22 170 L -75 230 Z" fill="${clothingColor}" />
      <path d="M 75 115 L 22 170 L 75 230 Z" fill="${clothingColor}" />
      <!-- Blazer Lapel Borders -->
      <path d="M -65 110 L -20 170 L -20 230" stroke="#1e293b" stroke-width="3" fill="none" />
      <path d="M 65 110 L 20 170 L 20 230" stroke="#1e293b" stroke-width="3" fill="none" />
      <!-- Tech Badge Pin -->
      <circle cx="-45" cy="140" r="5" fill="${accentTrim}" />
    `;
  }

  return `
  <!-- Animated Character Rig: ${isIndia ? 'Kabir (India)' : 'Alex (USA)'} -->
  <g transform="translate(0, ${breathY}) scale(${breathScaleX}, 1)">
    <!-- Character Shadow Base -->
    <ellipse cx="0" cy="235" rx="85" ry="16" fill="#000000" opacity="0.35" filter="blur(4px)" />

    <!-- Torso and Clothing -->
    ${clothingSvg}

    <!-- Dynamic Gesturing Arms -->
    ${armsSvg}

    <!-- Head and Neck with Head Bob Angle -->
    <g transform="rotate(${headBobAngle} 0 40)">
      <!-- Neck -->
      <rect x="-18" y="55" width="36" height="42" rx="8" fill="${skinShadow}" />
      <rect x="-16" y="58" width="32" height="36" rx="6" fill="${skinColor}" />

      <!-- Head Base -->
      <ellipse cx="0" cy="0" rx="50" ry="58" fill="${skinColor}" />
      <!-- Jaw Shading for 3D Depth -->
      <path d="M -42 20 C -25 55 25 55 42 20 C 35 48 -35 48 -42 20 Z" fill="${skinShadow}" opacity="0.5" />

      <!-- Ears with Ear Detail -->
      <circle cx="-50" cy="5" r="13" fill="${skinColor}" />
      <circle cx="-50" cy="5" r="8" fill="${skinShadow}" opacity="0.5" />
      <circle cx="50" cy="5" r="13" fill="${skinColor}" />
      <circle cx="50" cy="5" r="8" fill="${skinShadow}" opacity="0.5" />

      <!-- Cute Cheek Blushes -->
      <ellipse cx="-30" cy="18" rx="10" ry="5" fill="${blushColor}" />
      <ellipse cx="30" cy="18" rx="10" ry="5" fill="${blushColor}" />

      <!-- Expressive Eyebrows -->
      <g transform="translate(0, ${browOffsetY})">
        <!-- Left Brow -->
        <rect x="-38" y="-26" width="22" height="5.5" rx="2.5" fill="${hairColor}" transform="rotate(${browAngle} -27 -24)" />
        <!-- Right Brow -->
        <rect x="16" y="-26" width="22" height="5.5" rx="2.5" fill="${hairColor}" transform="rotate(${-browAngle} 27 -24)" />
      </g>

      <!-- Eyes and Pupils with Blinking & Looking Scale -->
      <g transform="translate(0, 0)">
        <!-- Left Eye -->
        <g transform="translate(-25, -6) scale(1, ${eyeScaleY})">
          <ellipse cx="0" cy="0" rx="13" ry="15" fill="#ffffff" stroke="#334155" stroke-width="1.5" />
          <ellipse cx="${pose === 'chart_pointing' ? 3 : 0}" cy="${pupilOffsetY}" rx="8" ry="9" fill="${isIndia ? '#3b2518' : '#1e3a8a'}" />
          <circle cx="${pose === 'chart_pointing' ? 4 : 1}" cy="${pupilOffsetY}" r="4.5" fill="#020617" />
          <!-- Specular Highlights -->
          <circle cx="${pose === 'chart_pointing' ? 6 : 3}" cy="${pupilOffsetY - 3}" r="3" fill="#ffffff" />
          <circle cx="${pose === 'chart_pointing' ? 2 : -2}" cy="${pupilOffsetY + 3}" r="1.5" fill="#ffffff" />
        </g>

        <!-- Right Eye -->
        <g transform="translate(25, -6) scale(1, ${eyeScaleY})">
          <ellipse cx="0" cy="0" rx="13" ry="15" fill="#ffffff" stroke="#334155" stroke-width="1.5" />
          <ellipse cx="${pose === 'chart_pointing' ? 5 : 0}" cy="${pupilOffsetY}" rx="8" ry="9" fill="${isIndia ? '#3b2518' : '#1e3a8a'}" />
          <circle cx="${pose === 'chart_pointing' ? 6 : 1}" cy="${pupilOffsetY}" r="4.5" fill="#020617" />
          <!-- Specular Highlights -->
          <circle cx="${pose === 'chart_pointing' ? 8 : 3}" cy="${pupilOffsetY - 3}" r="3" fill="#ffffff" />
          <circle cx="${pose === 'chart_pointing' ? 4 : -2}" cy="${pupilOffsetY + 3}" r="1.5" fill="#ffffff" />
        </g>
      </g>

      <!-- Nose with 3D bridge -->
      <path d="M 0 -2 Q 2 10 5 12 Q 0 14 -5 12" stroke="${skinShadow}" stroke-width="2.5" fill="none" stroke-linecap="round" />

      <!-- Animated Talking Mouth -->
      <g transform="translate(0, 0)">
        ${mouthSvg}
      </g>

      <!-- Signature Hair Style -->
      ${hairSvg}
    </g>
  </g>
  `;
}

/**
 * Generates rich story visuals and environment matching the scene's narration
 */
export function renderStoryEnvironmentSvg(data: StorySceneData, frame: number, fps: number): string {
  const isIndia = data.channelId === 'instagram-india';
  const timeSec = frame / fps;
  const pulseScale = 1 + Math.sin(timeSec * 5) * 0.04;
  const floatY = Math.sin(timeSec * 3) * 8;

  // City Skyline Silhouettes
  let skylineSvg = '';
  if (isIndia) {
    // Mumbai & Bengaluru tech skyline silhouette with glowing gateway arch & tech towers
    skylineSvg = `
      <g opacity="0.22" fill="#38bdf8">
        <!-- Gateway Arch silhouette -->
        <path d="M 40 480 L 40 410 C 40 380 90 380 90 410 L 90 480 Z" />
        <rect x="55" y="420" width="20" height="60" rx="4" fill="#0f172a" />
        <!-- Tech towers -->
        <rect x="110" y="340" width="45" height="140" rx="4" />
        <rect x="170" y="310" width="60" height="170" rx="4" />
        <rect x="245" y="360" width="40" height="120" rx="4" />
        <!-- Bandra Worli Sea Link pylon -->
        <polygon points="340,480 360,280 380,480" />
        <line x1="360" y1="300" x2="300" y2="480" stroke="#38bdf8" stroke-width="1.5" />
        <line x1="360" y1="300" x2="420" y2="480" stroke="#38bdf8" stroke-width="1.5" />
        <rect x="440" y="320" width="55" height="160" rx="4" />
        <rect x="510" y="350" width="70" height="130" rx="4" />
        <rect x="600" y="330" width="50" height="150" rx="4" />
      </g>
      <!-- Floating Rupee Neon Particles -->
      <g transform="translate(0, ${floatY})">
        <text x="80" y="240" font-family="'DejaVu Sans', sans-serif" font-size="28" font-weight="900" fill="#facc15" opacity="0.4">₹</text>
        <text x="610" y="280" font-family="'DejaVu Sans', sans-serif" font-size="34" font-weight="900" fill="#facc15" opacity="0.45">₹</text>
        <text x="560" y="430" font-family="'DejaVu Sans', sans-serif" font-size="24" font-weight="900" fill="#f59e0b" opacity="0.35">₹</text>
      </g>
    `;
  } else {
    // New York / Wall Street skyline with Empire State & Chrysler spires
    skylineSvg = `
      <g opacity="0.22" fill="#22c55e">
        <rect x="50" y="350" width="55" height="130" rx="4" />
        <rect x="120" y="310" width="50" height="170" rx="4" />
        <!-- Empire State Building silhouette -->
        <rect x="190" y="280" width="70" height="200" rx="4" />
        <rect x="215" y="230" width="20" height="50" rx="2" />
        <line x1="225" y1="230" x2="225" y2="190" stroke="#22c55e" stroke-width="3" />
        <!-- Wall St towers -->
        <rect x="280" y="330" width="50" height="150" rx="4" />
        <rect x="345" y="300" width="65" height="180" rx="4" />
        <!-- Chrysler Spire -->
        <polygon points="440,480 460,260 480,480" />
        <line x1="460" y1="260" x2="460" y2="220" stroke="#22c55e" stroke-width="3" />
        <rect x="500" y="340" width="60" height="140" rx="4" />
        <rect x="580" y="360" width="60" height="120" rx="4" />
      </g>
      <!-- Floating Dollar Neon Particles -->
      <g transform="translate(0, ${floatY})">
        <text x="80" y="240" font-family="'DejaVu Sans', sans-serif" font-size="32" font-weight="900" fill="#4ade80" opacity="0.4">$</text>
        <text x="610" y="270" font-family="'DejaVu Sans', sans-serif" font-size="36" font-weight="900" fill="#22c55e" opacity="0.45">$</text>
        <text x="560" y="440" font-family="'DejaVu Sans', sans-serif" font-size="26" font-weight="900" fill="#4ade80" opacity="0.35">$</text>
      </g>
    `;
  }

  // Scene-specific interactive graphic cards
  const descLower = (data.visualDescription + ' ' + data.narration).toLowerCase();
  let storyCardSvg = '';

  if (descLower.includes('chart') || descLower.includes('growth') || descLower.includes('profit') || descLower.includes('scale')) {
    // Animated growing candlestick / growth curve
    const bar1Height = 40 + Math.min(60, timeSec * 15);
    const bar2Height = 60 + Math.min(90, timeSec * 22);
    const bar3Height = 85 + Math.min(130, timeSec * 32);

    storyCardSvg = `
      <g transform="translate(430, 210) scale(${pulseScale})">
        <rect x="-10" y="-10" width="220" height="180" rx="20" fill="#0f172a" fill-opacity="0.9" stroke="${isIndia ? '#f59e0b' : '#22c55e'}" stroke-width="2" />
        <text x="100" y="22" font-family="'DejaVu Sans', sans-serif" font-size="12" font-weight="800" fill="#cbd5e1" text-anchor="middle" letter-spacing="1">GROWTH METRICS</text>
        
        <!-- Animated Growth Bars -->
        <rect x="20" y="${140 - bar1Height}" width="32" height="${bar1Height}" rx="6" fill="#3b82f6" />
        <rect x="75" y="${140 - bar2Height}" width="32" height="${bar2Height}" rx="6" fill="#8b5cf6" />
        <rect x="130" y="${140 - bar3Height}" width="36" height="${bar3Height}" rx="6" fill="${isIndia ? '#f59e0b' : '#22c55e'}" />

        <!-- Green Rocket / Arrow -->
        <path d="M 30 110 Q 90 70 150 20" stroke="#4ade80" stroke-width="3" stroke-dasharray="4" fill="none" />
        <polygon points="152,18 140,24 148,32" fill="#4ade80" />
      </g>
    `;
  } else if (descLower.includes('money') || descLower.includes('rupee') || descLower.includes('crore') || descLower.includes('dollar') || descLower.includes('cost')) {
    // 3D Wealth Metric Badge
    const metricText = data.metricCallout || (isIndia ? '₹8,000 CR' : '$1.50 DEAL');
    storyCardSvg = `
      <g transform="translate(430, 220) scale(${pulseScale})">
        <rect x="-10" y="-10" width="220" height="160" rx="20" fill="#0f172a" fill-opacity="0.9" stroke="${isIndia ? '#f59e0b' : '#22c55e'}" stroke-width="2" />
        <circle cx="100" cy="40" r="28" fill="${isIndia ? '#f59e0b' : '#22c55e'}" opacity="0.2" />
        <text x="100" y="48" font-size="30" text-anchor="middle">${isIndia ? '💰' : '💵'}</text>
        <text x="100" y="95" font-family="'DejaVu Sans', sans-serif" font-size="20" font-weight="900" fill="#ffffff" text-anchor="middle">${metricText}</text>
        <rect x="25" y="112" width="150" height="24" rx="6" fill="#1e293b" />
        <text x="100" y="128" font-family="'DejaVu Sans', sans-serif" font-size="11" font-weight="800" fill="${isIndia ? '#fbbf24' : '#4ade80'}" text-anchor="middle" letter-spacing="1">UNIT ECONOMICS</text>
      </g>
    `;
  } else if (descLower.includes('kill') || descLower.includes('threat') || descLower.includes('warning') || descLower.includes('problem')) {
    // Threat / Shock Warning Badge
    storyCardSvg = `
      <g transform="translate(430, 220) scale(${pulseScale})">
        <rect x="-10" y="-10" width="220" height="160" rx="20" fill="#450a0a" fill-opacity="0.9" stroke="#ef4444" stroke-width="2" />
        <circle cx="100" cy="45" r="26" fill="#ef4444" opacity="0.25" />
        <text x="100" y="54" font-size="32" text-anchor="middle">⚠️</text>
        <text x="100" y="100" font-family="sans-serif" font-size="16" font-weight="900" fill="#fca5a5" text-anchor="middle">CRITICAL RULE</text>
        <text x="100" y="125" font-size="12" font-weight="700" fill="#fecaca" text-anchor="middle">DO NOT BREAK</text>
      </g>
    `;
  } else {
    // Strategy / Core Takeaway Card
    storyCardSvg = `
      <g transform="translate(430, 220) scale(${pulseScale})">
        <rect x="-10" y="-10" width="220" height="160" rx="20" fill="#0f172a" fill-opacity="0.9" stroke="#38bdf8" stroke-width="2" />
        <circle cx="100" cy="45" r="26" fill="#0284c7" opacity="0.2" />
        <text x="100" y="54" font-size="30" text-anchor="middle">💡</text>
        <text x="100" y="98" font-family="sans-serif" font-size="16" font-weight="900" fill="#38bdf8" text-anchor="middle">KEY INSIGHT</text>
        <text x="100" y="125" font-size="11" font-weight="700" fill="#94a3b8" text-anchor="middle">VIRAL STRATEGY</text>
      </g>
    `;
  }

  return `
    <!-- Background Story Atmosphere -->
    ${skylineSvg}

    <!-- Dynamic Storyboard Card -->
    ${storyCardSvg}
  `;
}
