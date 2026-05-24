import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { Episode } from '../parser/types.js';
import type { IAgent, AgentResult, AgentsReport, ImprovedScene } from './types.js';
import { DirectorAgent } from './director.js';
import { ScriptDoctorAgent } from './scriptDoctor.js';
import { ContinuityAgent } from './continuity.js';
import { SoundDesignerAgent } from './soundDesigner.js';
import { EditorAgent } from './editor.js';
import { SocialMediaAgent } from './social.js';

export type { IAgent, AgentResult, AgentsReport, ImprovedScene };

const AGENTS_DIR = 'data/agents';

export const AGENT_REGISTRY: IAgent[] = [
  new DirectorAgent(),
  new ScriptDoctorAgent(),
  new ContinuityAgent(),
  new SoundDesignerAgent(),
  new EditorAgent(),
  new SocialMediaAgent(),
];

export function getAgent(id: string): IAgent | undefined {
  return AGENT_REGISTRY.find(a => a.id === id);
}

export function runAllAgents(episode: Episode): AgentsReport {
  const agentResults: AgentResult[] = [];

  for (const agent of AGENT_REGISTRY) {
    // Episode-level analysis
    agentResults.push(agent.analyzeEpisode(episode));
    // Scene-level analysis
    for (const scene of episode.scenes) {
      agentResults.push(agent.analyzeScene(scene, episode));
    }
  }

  const totalSuggestions = agentResults.reduce((s, r) => s + r.suggestions.length, 0);
  const avgScore = Math.round(agentResults.reduce((s, r) => s + r.overallScore, 0) / Math.max(agentResults.length, 1));

  const allSuggestions = agentResults.flatMap(r => r.suggestions);
  const topIssues = allSuggestions
    .filter(s => s.impact === 'high')
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5);

  return {
    generatedAt: new Date().toISOString(),
    episodeId: episode.id,
    agentResults,
    totalSuggestions,
    avgScore,
    topIssues,
  };
}

export function buildImprovedScenes(episode: Episode): ImprovedScene[] {
  const improved: ImprovedScene[] = [];

  for (const scene of episode.scenes) {
    const sceneResults = AGENT_REGISTRY.map(a => a.analyzeScene(scene, episode));
    const allSuggestions = sceneResults.flatMap(r => r.suggestions);
    const appliedFields: Partial<typeof scene> = {};

    for (const sug of allSuggestions) {
      if (sug.impact === 'high' && sug.confidence >= 0.8 && sug.improved) {
        if (sug.field === 'promptImage') (appliedFields as Record<string, string>)['promptImage'] = sug.improved;
        if (sug.field === 'promptVideo') (appliedFields as Record<string, string>)['promptVideo'] = sug.improved;
        if (sug.field === 'narration') (appliedFields as Record<string, string>)['narration'] = sug.improved;
      }
    }

    improved.push({
      episodeId: episode.id,
      sceneId: scene.id,
      original: { promptImage: scene.promptImage, promptVideo: scene.promptVideo, narration: scene.narration },
      improved: appliedFields,
      appliedSuggestions: Object.keys(appliedFields).length,
      agentIds: sceneResults.filter(r => r.suggestions.length > 0).map(r => r.agentId),
    });
  }

  return improved;
}

export function saveAgentsReport(report: AgentsReport): string {
  mkdirSync(AGENTS_DIR, { recursive: true });
  const path = join(AGENTS_DIR, `agents-report-ep${String(report.episodeId).padStart(2, '0')}.json`);
  writeFileSync(path, JSON.stringify(report, null, 2), 'utf-8');
  return path;
}

export function saveImprovedScenes(scenes: ImprovedScene[], episodeId: number): string {
  mkdirSync(AGENTS_DIR, { recursive: true });
  const path = join(AGENTS_DIR, `improved-scenes-ep${String(episodeId).padStart(2, '0')}.json`);
  writeFileSync(path, JSON.stringify(scenes, null, 2), 'utf-8');
  return path;
}
