import type { Scene, Episode } from '../parser/types.js';

export type ImpactLevel = 'low' | 'medium' | 'high';

export interface AgentSuggestion {
  field: string;
  original?: string;
  improved: string;
  reason: string;
  confidence: number; // 0-1
  impact: ImpactLevel;
}

export interface AgentResult {
  agentId: string;
  agentName: string;
  episodeId: number;
  sceneId?: number;
  suggestions: AgentSuggestion[];
  overallScore: number; // 0-100
  summary: string;
  processedAt: string;
}

export interface IAgent {
  readonly id: string;
  readonly name: string;
  analyzeScene(scene: Scene, episode: Episode): AgentResult;
  analyzeEpisode(episode: Episode): AgentResult;
}

export interface AgentsReport {
  generatedAt: string;
  episodeId: number;
  agentResults: AgentResult[];
  totalSuggestions: number;
  avgScore: number;
  topIssues: AgentSuggestion[];
}

export interface ImprovedScene {
  episodeId: number;
  sceneId: number;
  original: Partial<Scene>;
  improved: Partial<Scene>;
  appliedSuggestions: number;
  agentIds: string[];
}
