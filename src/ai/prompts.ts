import {
  CHAT_COMPLETIONS_MAX_BODY_BYTES,
  CREATURE_ID,
  POTION_CHOICE_CATALOG,
  PROMPT_LIMITS,
  buildFreeClientPayload,
  buildGameSystemPrompt,
  formatPublicSkill,
  isAllowedDecisionPair,
} from '../../shared/gamePromptContract.js';
import { characterById } from '../domain/catalog/characters';
import { roleDescriptions, roleNames } from '../domain/catalog/roles';
import { defaultSkillByCharacterId, skillUsageHints, witchSkillDefinitions } from '../domain/catalog/witchSkills';
import { buildPostGameContext } from '../domain/skills/postGame';
import { APP_VERSION } from '../config/version';
import { buildRoleplayPersonality, buildRoleplaySpeechStyle } from './roleplayLore';
import { buildPostGamePromptContext } from './postGameLore';
import type { CharacterId, GameObservation, PendingDecision } from '../domain/model';
import type { AiDecisionRequest, AiProviderKind } from './types';

export interface PromptMessage {
  role: 'system' | 'user';
  content: string;
}

const CREATURE_PERSONALITY = '你是诺亚用魔法创造、与当前主人绑定的造物。你明确知道自己与当前主人始终共享同一基础职业和阵营，但不拥有她的魔女技。你的投票跟随当前主人，其他行动可以独立决定。';
const POST_GAME_TRUNCATION_MARKER = '\n【赛后复盘上下文过长，已保留开头和结尾；省略部分不代表没有发生】\n';
// 中文上下文按 UTF-8 计量时，32 KiB 通常落在约 5k～10k 模型 token 的目标区间。
const PROMPT_TARGET_BODY_BYTES = 32 * 1024;
const UTF8_ENCODER = new TextEncoder();
const ACTION_DESCRIPTION_TRUNCATION_MARKER = '…';

function boundedActionDescription(description: string): string {
  const maxLength = PROMPT_LIMITS.actionDescriptionMaxLength;
  if (description.length <= maxLength) return description;
  const contentLength = maxLength - ACTION_DESCRIPTION_TRUNCATION_MARKER.length;
  const headLength = Math.ceil(contentLength / 2);
  const tailLength = contentLength - headLength;
  return `${description.slice(0, headLength)}${ACTION_DESCRIPTION_TRUNCATION_MARKER}${description.slice(-tailLength)}`;
}


function promptBodyByteLength(
  systemContent: string,
  userContent: string,
  provider: AiProviderKind,
): number {
  const messages: PromptMessage[] = [
    { role: 'system', content: systemContent },
    { role: 'user', content: userContent },
  ];
  let body: string;
  if (provider === 'free') {
    body = JSON.stringify(buildFreeClientPayload(APP_VERSION, messages));
  } else {
    body = JSON.stringify({ messages });
  }
  return UTF8_ENCODER.encode(body).byteLength;
}

/**
 * 在保留复盘开头、结尾的前提下做确定性截断。
 * maxLength 是最终字符串长度预算，不包含任何额外包装。
 */
function truncatePostGameContext(context: string, maxLength: number): string {
  if (context.length <= maxLength) return context;
  if (maxLength <= 0) return '';
  if (maxLength <= POST_GAME_TRUNCATION_MARKER.length) {
    return POST_GAME_TRUNCATION_MARKER.slice(0, maxLength);
  }
  const contentLength = maxLength - POST_GAME_TRUNCATION_MARKER.length;
  const headLength = Math.ceil(contentLength / 2);
  const tailLength = contentLength - headLength;
  let tail = '';
  if (tailLength > 0) {
    tail = context.slice(-tailLength);
  }
  return `${context.slice(0, headLength)}${POST_GAME_TRUNCATION_MARKER}${tail}`;
}

/**
 * 将赛后上下文放入完整 user JSON 后再计算长度；免费服务还会计算客户端实际发送的完整 UTF-8 body。
 */
function fitPostGameContext(
  promptPayload: Record<string, unknown>,
  timelineContext: string,
  provider: AiProviderKind,
  systemContent: string,
): string {
  const serializeUserContent = (candidateTimeline: string): string => JSON.stringify({
    ...promptPayload,
    postGameContext: buildPostGamePromptContext(candidateTimeline),
  });
  const fitsCandidate = (candidateTimeline: string): boolean => {
    const userContent = serializeUserContent(candidateTimeline);
    if (userContent.length > PROMPT_LIMITS.userContentMaxLength) return false;
    const bodyBytes = promptBodyByteLength(systemContent, userContent, provider);
    if (bodyBytes > PROMPT_TARGET_BODY_BYTES) return false;
    if (provider === 'free' && bodyBytes > CHAT_COMPLETIONS_MAX_BODY_BYTES) return false;
    return true;
  };
  if (fitsCandidate(timelineContext)) return buildPostGamePromptContext(timelineContext);
  if (!fitsCandidate('')) {
    throw new Error('赛后复盘提示词的基础内容已超过提供方限制');
  }

  // 二分查找可放入完整请求的最大上下文长度，结果与事件顺序完全确定。
  let low = 0;
  let high = timelineContext.length;
  let best = '';
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const candidate = truncatePostGameContext(timelineContext, middle);
    if (fitsCandidate(candidate)) {
      best = candidate;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  if (best.length === 0 && timelineContext.length > 0) {
    throw new Error('赛后复盘上下文无法压缩到提供方限制内');
  }
  return buildPostGamePromptContext(best);
}

function historicalSpeechLimit(pendingDecision: PendingDecision, playerCount: number): number {
  const isSocialDecision = pendingDecision.kind === 'speech'
    || pendingDecision.kind === 'vote'
    || pendingDecision.kind === 'runoff'
    || pendingDecision.kind === 'tie-break'
    || pendingDecision.kind === 'wolf-suggestion'
    || pendingDecision.kind === 'wolf-decision';
  if (isSocialDecision) return Math.min(playerCount * 2, PROMPT_LIMITS.historicalSpeechesMaxItems);
  return Math.min(playerCount, 6);
}

function fitRuntimeContext(
  promptPayload: Record<string, unknown>,
  provider: AiProviderKind,
  systemContent: string,
): void {
  const historicalSpeeches = promptPayload.historicalSpeeches as string[];
  const ownSpeeches = promptPayload.ownSpeeches as string[];
  const voteLedger = promptPayload.voteLedger as string[];
  const recentPublic = promptPayload.recentPublic as string[];
  const privateEvents = promptPayload.privateEvents as string[];
  const fits = (): boolean => {
    const userContent = JSON.stringify(promptPayload);
    if (userContent.length > PROMPT_LIMITS.userContentMaxLength) {
      return false;
    }
    return promptBodyByteLength(systemContent, userContent, provider) <= PROMPT_TARGET_BODY_BYTES;
  };
  while (!fits()) {
    if (historicalSpeeches.length > 0) {
      historicalSpeeches.shift();
      continue;
    }
    if (recentPublic.length > 0) {
      recentPublic.shift();
      continue;
    }
    if (ownSpeeches.length > 0) {
      ownSpeeches.shift();
      continue;
    }
    if (voteLedger.length > 0) {
      voteLedger.shift();
      continue;
    }
    if (privateEvents.length > 0) {
      privateEvents.shift();
      continue;
    }
    break;
  }
  const userContent = JSON.stringify(promptPayload);
  if (userContent.length > PROMPT_LIMITS.userContentMaxLength) {
    throw new Error('AI 提示词的必要上下文已超过长度限制');
  }
  const bodyBytes = promptBodyByteLength(systemContent, userContent, provider);
  if (bodyBytes > PROMPT_TARGET_BODY_BYTES) {
    throw new Error('AI 提示词的必要上下文超过 32 KiB 目标预算，无法继续压缩');
  }
  if (provider === 'free' && bodyBytes > CHAT_COMPLETIONS_MAX_BODY_BYTES) {
    throw new Error('免费提供方请求体的必要上下文已超过长度限制');
  }
}

/** 组装 actor 负载：造物（id=99）使用专属提示词，其余角色使用紧凑静态卡。 */
function buildActorPayload(
  actor: { id: number; name: string },
  character: { id: CharacterId; decisionTraits: { conservative: number; trusting: number; aggressive: number } },
  visibleRole: string,
  visibleSkill: string,
  observation: GameObservation,
  pendingDecision: PendingDecision,
) {
  if (actor.id === CREATURE_ID) {
    return {
      playerId: actor.id,
      name: actor.name,
      personality: CREATURE_PERSONALITY,
      speechStyle: '你不说话，只默默行动。',
      decisionTraits: { conservative: 0.4, trusting: 0.3, aggressive: 0.5 },
      role: visibleRole,
      skill: '无可见技能',
    };
  }
  // 诺亚（操控液体持有者）作为预言家时：提示她拥有自己与造物的双重查验结果
  let personality = buildRoleplayPersonality(character.id, observation, pendingDecision);
  if (visibleRole.includes('预言家') && visibleSkill.includes('操控液体')) {
    personality = `${personality}作为预言家，你拥有自己和造物的查验结果。`;
  }
  return {
    playerId: actor.id,
    name: actor.name,
    personality,
    speechStyle: buildRoleplaySpeechStyle(character.id),
    decisionTraits: character.decisionTraits,
    role: visibleRole,
    skill: visibleSkill,
  };
}


export function buildDecisionPrompt(request: AiDecisionRequest, provider: AiProviderKind = 'custom'): PromptMessage[] {
  const { observation, pendingDecision } = request;
  if (!isAllowedDecisionPair(pendingDecision.kind, pendingDecision.schemaKey)) {
    throw new Error('当前决策不属于受支持的提示词契约');
  }
  const actor = observation.players.find((player) => player.id === pendingDecision.actorId);
  if (!actor) {
    throw new Error('观察视图缺少当前行动者');
  }
  const character = characterById[actor.characterId];
  // 发言来源映射：每条发言必须标注"是谁说的"，否则 AI 只能靠内容猜发言者（曾导致把甲的发言安到乙头上）。
  const nameById = new Map<number, string>(observation.players.map((player) => [player.id, player.name]));
  const entityRoster = observation.entityRoster ?? observation.players.map((player) => ({ id: player.id, name: player.name }));
  for (const entity of entityRoster) {
    if (!nameById.has(entity.id)) {
      nameById.set(entity.id, entity.name);
    }
  }
  const entityLabel = (entityId: number): string => {
    const known = nameById.get(entityId);
    if (known !== undefined) return known;
    if (entityId === CREATURE_ID) return '99号造物';
    return `${entityId + 1}号`;
  };
  const speechWithAuthor = (event: { displayAuthorPlayerId: number | null; actorPlayerId: number | null; text: string }): string => {
    const authorId = event.displayAuthorPlayerId ?? event.actorPlayerId;
    let authorName = '未知';
    if (authorId !== null && authorId !== undefined) {
      const known = nameById.get(authorId);
      if (known !== undefined) {
        authorName = known;
      } else {
        authorName = `${authorId + 1}号`;
      }
    }
    return `${authorName}：${event.text}`;
  };
  const isPostGame = pendingDecision.options.postGame === true;
  const isOwnSpeech = (event: GameObservation['publicEvents'][number]): boolean => {
    const authorId = event.displayAuthorPlayerId ?? event.actorPlayerId;
    return authorId === pendingDecision.actorId;
  };
  const ownSpeechLine = (event: GameObservation['publicEvents'][number]): string => `第 ${event.day} 天｜${event.text}`;
  const historicalSpeechLine = (event: GameObservation['publicEvents'][number]): string => `第 ${event.day} 天｜${speechWithAuthor(event)}`;
  let currentDaySpeeches: string[] = [];
  let ownSpeeches: string[] = [];
  if (!isPostGame) {
    currentDaySpeeches = observation.publicEvents
      .filter((event) => event.kind === 'speech' && event.day === observation.day && !isOwnSpeech(event))
      .map(speechWithAuthor);
  }
  let historicalSpeeches: string[] = [];
  if (!isPostGame) {
    const historyLimit = historicalSpeechLimit(pendingDecision, observation.players.filter((player) => player.id !== CREATURE_ID).length);
    historicalSpeeches = observation.publicEvents
      .filter((event) => event.kind === 'speech' && event.day < observation.day && !isOwnSpeech(event))
      .slice(-historyLimit)
      .map(historicalSpeechLine);
    ownSpeeches = observation.publicEvents
      .filter((event) => event.kind === 'speech' && event.day <= observation.day && isOwnSpeech(event))
      .slice(-PROMPT_LIMITS.ownSpeechesMaxItems)
      .map(ownSpeechLine);
  }
  let recentPublic = observation.publicEvents
    .filter((event) => event.kind !== 'speech')
    .slice(-16)
    .map((event) => `第 ${event.day} 天｜${event.text}`);
  if (isPostGame) {
    recentPublic = [];
  }
  const voteLedger: string[] = [];
  if (!isPostGame) {
    for (const event of observation.publicEvents) {
      if (event.kind !== 'vote') continue;
      const records = event.data.voteRecords;
      if (!Array.isArray(records)) continue;
      const entries: string[] = [];
      const tally = new Map<number, number>();
      let abstentions = 0;
      for (const record of records) {
        if (record === null || typeof record !== 'object' || Array.isArray(record)) continue;
        const recordObject = record as Record<string, unknown>;
        const voterId = recordObject.voterPlayerId;
        if (typeof voterId !== 'number') continue;
        const targetId = recordObject.targetPlayerId;
        if (typeof targetId === 'number') {
          entries.push(`${entityLabel(voterId)}→${entityLabel(targetId)}`);
          tally.set(targetId, (tally.get(targetId) ?? 0) + 1);
        } else {
          entries.push(`${entityLabel(voterId)}→弃权`);
          abstentions += 1;
        }
      }
      if (entries.length === 0) continue;
      let roundLabel = '第 1 轮';
      if (event.data.revealedVoteRound === 2) roundLabel = '第 2 轮';
      const tallyParts = [...tally.entries()].map(([targetId, count]) => `${entityLabel(targetId)}×${count}`);
      if (abstentions > 0) tallyParts.push(`弃权×${abstentions}`);
      let tallyText = tallyParts.join('、');
      if (tallyText.length === 0) tallyText = '无人得票';
      voteLedger.push(`第 ${event.day} 天 · ${roundLabel}：${entries.join('；')} ｜ 得票：${tallyText}`);
    }
  }
  const boundedVoteLedger = voteLedger.slice(-PROMPT_LIMITS.voteLedgerMaxItems);
  const audienceLabel = (viewerPlayerIds: number[]): string => {
    const audience = viewerPlayerIds.map((playerId) => {
      const name = nameById.get(playerId);
      if (playerId === CREATURE_ID) return name ? `99号造物（${name}）` : '99号造物';
      return name ? `${playerId + 1}号（${name}）` : `${playerId + 1}号`;
    });
    return audience.length > 0 ? audience.join('、') : '未列明';
  };
  const formatPrivateEvent = (event: GameObservation['privateEvents'][number]): string => {
    const audience = audienceLabel(event.viewerPlayerIds);
    if (event.viewerPlayerIds.length === 1 && event.viewerPlayerIds[0] === pendingDecision.actorId) {
      return `【仅当前行动者可见；受众：${audience}】${event.text}`;
    }
    if (event.data.actionKind === 'wolf-suggestion' || event.data.actionKind === 'wolf-decision') {
      return `【狼队共享记录；受众：${audience}】${event.text}`;
    }
    return `【相关角色共享；受众：${audience}】${event.text}`;
  };
  let privateEvents = observation.privateEvents
    .filter((event) => event.day !== observation.day || event.data.actionKind !== 'wolf-suggestion')
    .slice(-8)
    .map(formatPrivateEvent);
  if (isPostGame) {
    privateEvents = [];
  }
  const privateKnowledge = observation.knowledge
    .filter((fact) => fact.kind === 'role' || fact.kind === 'alignment')
    .map((fact) => ({
      subjectPlayerId: fact.subjectPlayerId,
      kind: fact.kind,
      value: fact.value,
      observedDay: fact.observedDay,
    }));
  // 公开技能按角色默认技生成，与开局公开播报一致；技能转移仍通过公开事件表达。
  const publicSkills = observation.players
    .filter((player) => player.id !== CREATURE_ID)
    .map((player) => ({
      playerId: player.id,
      name: player.name,
      skill: formatPublicSkill(defaultSkillByCharacterId[player.characterId]),
    }));
  let visibleRole = '未公开';
  if (actor.roleId !== null) {
    visibleRole = `${roleNames[actor.roleId]}：${roleDescriptions[actor.roleId]}`;
  }
  let visibleSkill = '无可见技能';
  if (actor.skillId !== null) {
    visibleSkill = `${witchSkillDefinitions[actor.skillId].name}：${witchSkillDefinitions[actor.skillId].description}${skillUsageHints[actor.skillId] ?? ''}`;
  }
  const legalCandidates = pendingDecision.candidates.map((playerId) => {
    if (pendingDecision.options.potionChoice === true) {
      const potion = POTION_CHOICE_CATALOG.find((choice) => choice.playerId === playerId);
      if (!potion) throw new Error(`未知药水候选：${playerId}`);
      return { playerId, name: potion.name };
    }
    const player = entityRoster.find((entry) => entry.id === playerId);
    const name = player?.name ?? `${playerId + 1}号`;
    return { playerId, name };
  });
  const publicVotes = observation.currentVotes.map(({ round, voterPlayerId, targetPlayerId }) => ({
    round,
    voterPlayerId,
    targetPlayerId,
  }));
  const systemContent = buildGameSystemPrompt(pendingDecision.schemaKey);

  const promptPayload: Record<string, unknown> = {
    action: { kind: pendingDecision.kind, title: pendingDecision.title, description: boundedActionDescription(pendingDecision.description), schema: pendingDecision.schemaKey },
    actor: buildActorPayload(
      actor,
      character,
      visibleRole,
      visibleSkill,
      observation,
      pendingDecision,
    ),
    phase: observation.phase,
    day: observation.day,
    board: observation.board,
    alivePlayers: observation.players.filter((player) => player.alive).map((player) => ({ playerId: player.id, name: player.name })),
    entityRoster: entityRoster.map((entity) => ({ playerId: entity.id, name: entity.name })),
    legalCandidates,
    allowAbstain: pendingDecision.allowAbstain,
    options: pendingDecision.options,
    publicVotes,
    voteLedger: boundedVoteLedger,
    privateKnowledge,
    publicSkills,
    ownSpeeches,
    historicalSpeeches,
    recentPublic,
    privateEvents,
    currentDaySpeeches,
  };
  if (isPostGame) {
    promptPayload.finalRoles = observation.players.map((player) => {
      if (player.roleId === null) throw new Error('赛后全知观察缺少最终职业');
      return { playerId: player.id, name: player.name, roleId: player.roleId, roleName: roleNames[player.roleId] };
    });
    // 赛后只保留一份全知时间线；超出目标请求预算时确定性保留首尾。
    promptPayload.postGameContext = fitPostGameContext(promptPayload, buildPostGameContext(observation), provider, systemContent);
  } else {
    fitRuntimeContext(promptPayload, provider, systemContent);
  }

  return [
    {
      role: 'system',
      content: systemContent,
    },
    {
      role: 'user',
      content: JSON.stringify(promptPayload),
    },
  ];
}
