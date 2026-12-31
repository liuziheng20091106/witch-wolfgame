#!/usr/bin/env node
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { PROMPT_LIMITS } from '../shared/gamePromptContract.js';
import { validateGamePrompt } from '../server/gameProtocol.mjs';

const root = resolve(import.meta.dirname, '..');
const server = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });

let addPrivateEvent;
let addPublicEvent;
let buildDecisionPrompt;
let createGame;
let getDayIgnitionDecision;
let getHealingDecision;
let getName;
let getRoleAssignment;
let reduceGame;
let selectObservation;
let withFactionStrategyGuidance;
try {
  ({ addPrivateEvent, addPublicEvent } = await server.ssrLoadModule('/src/domain/engine/events.ts'));
  ({ buildDecisionPrompt } = await server.ssrLoadModule('/src/ai/prompts.ts'));
  ({ createGame } = await server.ssrLoadModule('/src/domain/engine/createGame.ts'));
  ({ getDayIgnitionDecision, getHealingDecision } = await server.ssrLoadModule('/src/domain/skills/nightSkills.ts'));
  ({ getName, getRoleAssignment, selectObservation } = await server.ssrLoadModule('/src/domain/engine/selectors.ts'));
  ({ reduceGame } = await server.ssrLoadModule('/src/domain/engine/reducer.ts'));
  ({ withFactionStrategyGuidance } = await server.ssrLoadModule('/src/domain/skills/decisionGuidance.ts'));
} finally {
  await server.close();
}

function gameWithSkill(definitionId) {
  for (let seed = 1; seed <= 500; seed += 1) {
    const state = createGame({ mode: 'spectator', humanCharacterId: null, seed, playerCount: 6, selectedCharacterIds: [] });
    if (state.skillInstances.some((skill) => skill.definitionId === definitionId)) {
      return state;
    }
  }
  throw new Error(`无法构造包含技能 ${definitionId} 的测试对局`);
}

function promptForPending(state, pending) {
  const prepared = structuredClone(state);
  prepared.pendingDecision = pending;
  const observation = selectObservation(prepared, { kind: 'player', playerId: pending.actorId });
  return buildDecisionPrompt({ observation, pendingDecision: pending });
}

console.log('=== 白天发言防复读 ===');
{
  const state = createGame({ mode: 'spectator', humanCharacterId: null, seed: 17, playerCount: 6, selectedCharacterIds: [] });
  state.day = 1;
  state.phase = 'speeches';
  state.pendingDecision = null;
  for (const skill of state.skillInstances) {
    skill.status = 'exhausted';
  }
  const firstSpeakerId = state.speechOrder[0];
  assert.notEqual(firstSpeakerId, undefined);
  addPublicEvent(state, 'speech', '公开魔女技不能用于推断基础职业。', {
    actorPlayerId: firstSpeakerId,
    targetPlayerIds: [firstSpeakerId],
    displayAuthorPlayerId: firstSpeakerId,
    actualAuthorPlayerId: firstSpeakerId,
  });
  const next = reduceGame(state, { type: 'advance' });
  const pending = next.pendingDecision;
  assert.notEqual(pending, null);
  assert.equal(pending.kind, 'speech');
  assert.match(pending.description, /轮到你当众发言了/);
  assert.doesNotMatch(pending.description, /系统规则只作为内部决策边界|不得换一种说法重复已有共识|新的观察、质疑、矛盾、回应/);
  const messages = promptForPending(next, pending);
  const payload = JSON.parse(messages[1].content);
  assert.equal(payload.currentDaySpeeches.length, 1, '不得通过删除前序发言规避复读');
  assert.match(payload.currentDaySpeeches[0], /公开魔女技不能用于推断基础职业/);
  assert.deepEqual(validateGamePrompt(messages), { ok: true });
}

console.log('=== 场景面板：跨天票型台账与日期标注 ===');
{
  const state = createGame({ mode: 'spectator', humanCharacterId: null, seed: 23, playerCount: 6, selectedCharacterIds: [] });
  state.day = 1;
  state.phase = 'voting';
  state.pendingDecision = null;
  addPublicEvent(state, 'speech', '第一天的一句公开发言。', {
    actorPlayerId: 1, targetPlayerIds: [], displayAuthorPlayerId: 1, actualAuthorPlayerId: 1,
  });
  addPublicEvent(state, 'vote', '第 1 轮完整提交票型（点火前）', {
    targetPlayerIds: [1],
    data: {
      revealedVoteRound: 1,
      voteRecords: [
        { voterPlayerId: 0, targetPlayerId: 1, round: 1 },
        { voterPlayerId: 1, targetPlayerId: null, round: 1 },
      ],
    },
  });
  state.day = 2;
  state.phase = 'speeches';
  addPublicEvent(state, 'vote', '第 2 轮完整提交票型（点火前）', {
    targetPlayerIds: [0],
    data: {
      revealedVoteRound: 2,
      voteRecords: [
        { voterPlayerId: 2, targetPlayerId: 0, round: 2 },
        { voterPlayerId: 3, targetPlayerId: 0, round: 2 },
      ],
    },
  });
  const pending = {
    id: 'scene-panel-vote', kind: 'vote', schemaKey: 'target', actorId: 0, title: '秘密投票',
    description: '轮到你投票了。', candidates: [1, 2, 3, 4, 5], allowAbstain: true, skillInstanceId: null, options: {},
  };
  const messages = promptForPending(state, pending);
  const payload = JSON.parse(messages[1].content);
  assert.equal(payload.voteLedger.length, 2, '跨天已揭晓票型全部进入台账');
  assert.match(payload.voteLedger[0], /^第 1 天 · 第 1 轮：/);
  assert.match(payload.voteLedger[0], /→弃权/);
  assert.match(payload.voteLedger[0], /得票：.*×1/);
  assert.match(payload.voteLedger[1], /^第 2 天 · 第 2 轮：/);
  assert.match(payload.historicalSpeeches[0], /^第 1 天｜/);
  assert.match(payload.recentPublic.join('\n'), /第 1 天｜/);
  assert.deepEqual(validateGamePrompt(messages), { ok: true });
}

console.log('=== 狼人治愈本队狼刀 ===');
{
  const state = gameWithSkill('healing');
  state.day = 1;
  state.phase = 'night-protection';
  state.pendingDecision = null;
  const skill = state.skillInstances.find((entry) => entry.definitionId === 'healing');
  assert.notEqual(skill, undefined);
  skill.status = 'ready';
  delete skill.data.lastOfferedKey;
  const ownerId = skill.ownerPlayerId;
  getRoleAssignment(state, ownerId).roleId = 'wolf';
  const targetId = state.players.find((player) => player.alive && player.id !== ownerId)?.id;
  assert.notEqual(targetId, undefined);
  getRoleAssignment(state, targetId).roleId = 'villager';
  addPrivateEvent(state, [ownerId], 'wolf-attack', `狼队决定袭击 ${getName(state, targetId)}。`, {
    targetPlayerIds: [targetId],
    data: { actionKind: 'wolf-decision', intentSource: 'wolf', preventable: true, targetPlayerId: targetId },
  });
  const pending = getHealingDecision(state);
  assert.notEqual(pending, null);
  assert.ok(pending.candidates.includes(targetId), '策略提示不得硬性排除狼刀目标');
  assert.match(pending.description, /治愈只能挡住这一夜的死亡，留不住已经出局的人/);
  assert.match(pending.description, new RegExp(`场上的狼队友有：[^。]*${getName(state, ownerId)}`));
  assert.match(pending.description, new RegExp(`今夜狼队决定袭击 ${getName(state, targetId)}`));
  assert.match(pending.description, /你今晚治愈她，这一刀就会落空/);
  const messages = promptForPending(state, pending);
  assert.deepEqual(validateGamePrompt(messages), { ok: true });

  const fullBudgetPending = {
    ...pending,
    description: '长'.repeat(PROMPT_LIMITS.actionDescriptionMaxLength),
  };
  const safelyDegraded = withFactionStrategyGuidance(state, fullBudgetPending);
  assert.equal(safelyDegraded.description, fullBudgetPending.description, '策略提示超限时必须保留原始决策');
  const oversizedPending = { ...pending, description: '投'.repeat(PROMPT_LIMITS.actionDescriptionMaxLength + 32) };
  const oversizedMessages = promptForPending(state, oversizedPending);
  const oversizedPayload = JSON.parse(oversizedMessages[1].content);
  assert.equal(oversizedPayload.action.description.length, PROMPT_LIMITS.actionDescriptionMaxLength);
  assert.deepEqual(validateGamePrompt(oversizedMessages), { ok: true }, '超长行动说明必须在发送前截断');
  const ignitionState = createGame({ mode: 'spectator', humanCharacterId: null, seed: 419384535, playerCount: 12, selectedCharacterIds: [] });
  ignitionState.day = 1;
  ignitionState.phase = 'voting';
  const ignitionSkill = ignitionState.skillInstances.find((entry) => entry.definitionId === 'ignition');
  assert.notEqual(ignitionSkill, undefined);
  ignitionSkill.status = 'ready';
  delete ignitionSkill.data.lastOfferedKey;
  ignitionState.currentVotes = ignitionState.players.slice(0, 11).map((player, index) => ({ round: 1, voterPlayerId: player.id, targetPlayerId: ignitionState.players[(index + 1) % 12].id }));
  const ignitionPending = getDayIgnitionDecision(ignitionState);
  assert.notEqual(ignitionPending, null);
  assert.ok(ignitionPending.description.length > PROMPT_LIMITS.actionDescriptionMaxLength, '回归样例必须覆盖超长点火说明');
  assert.deepEqual(validateGamePrompt(promptForPending(ignitionState, ignitionPending)), { ok: true }, '长票型点火提示必须通过 Node 校验');
  const goodState = structuredClone(state);
  getRoleAssignment(goodState, ownerId).roleId = 'villager';
  for (const event of goodState.privateEvents) {
    event.viewerPlayerIds = event.viewerPlayerIds.filter((playerId) => playerId !== ownerId);
  }
  const goodPending = getHealingDecision(goodState);
  assert.notEqual(goodPending, null);
  assert.doesNotMatch(goodPending.description, /今夜狼队决定袭击/, '好人治愈者不得收到隐藏狼刀提示');
  assert.doesNotMatch(goodPending.description, /场上的狼队友有/, '好人治愈者不得收到狼方队友名单');
}

console.log('=== 用药同阵营伤害提示 ===');
{
  const state = createGame({ mode: 'spectator', humanCharacterId: null, seed: 29, playerCount: 6, selectedCharacterIds: [] });
  state.day = 1;
  state.phase = 'witch-action';
  state.pendingDecision = null;
  const witchPlayer = state.players.find((player) => getRoleAssignment(state, player.id).roleId === 'witch');
  assert.notEqual(witchPlayer, undefined);
  const witchAssignment = getRoleAssignment(state, witchPlayer.id);
  witchAssignment.resources = { antidote: 0, poison: 1 };
  const next = reduceGame(state, { type: 'advance' });
  assert.notEqual(next.pendingDecision, null);
  assert.equal(next.pendingDecision.kind, 'witch-action');
  assert.match(next.pendingDecision.description, /毒杀他们，会折损己方/);
  assert.deepEqual(validateGamePrompt(promptForPending(next, next.pendingDecision)), { ok: true });

  const creatureState = structuredClone(state);
  creatureState.roleAssignments.push({
    id: 'creature-role-guidance',
    ownerPlayerId: 99,
    roleId: 'witch',
    resources: { antidote: 0, poison: 1 },
  });
  creatureState.creatures.push({
    id: 99,
    ownerPlayerId: witchPlayer.id,
    characterId: witchPlayer.characterId,
    roleAssignmentId: 'creature-role-guidance',
    alive: true,
    resources: { poison: 1 },
  });
  addPrivateEvent(creatureState, [witchPlayer.id], 'witch-action', `${getName(creatureState, witchPlayer.id)} 已完成女巫行动。`, {
    actorPlayerId: witchPlayer.id,
    data: { actionKind: 'witch-action' },
  });
  const creatureNext = reduceGame(creatureState, { type: 'advance' });
  assert.notEqual(creatureNext.pendingDecision, null);
  assert.equal(creatureNext.pendingDecision.actorId, 99);
  assert.ok(creatureNext.pendingDecision.candidates.includes(witchPlayer.id), '造物主人仍须保留为合法战术目标');
  assert.match(creatureNext.pendingDecision.description, /共享同一基础职业和阵营/);
  assert.match(creatureNext.pendingDecision.description, /毒杀主人等同于伤害己方/);
  assert.deepEqual(validateGamePrompt(promptForPending(creatureNext, creatureNext.pendingDecision)), { ok: true });
}

console.log('PASS AI 决策质量提示验证全部通过');
