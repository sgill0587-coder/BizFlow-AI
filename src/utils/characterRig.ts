/**
 * Character Rigging and Story Visuals Engine for VidPulse 9:16 Studio
 * Client-compatible exports for Canvas player and preview rendering.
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

export { renderCharacterSvg, renderStoryEnvironmentSvg } from '../../server/characterRig';
