import { CREATURE_ID, PROMPT_LIMITS } from '../../../shared/gamePromptContract.js';
import type { GameState, PendingDecision, PlayerId } from '../model';
import { getName, getPlayerAlignment } from '../engine/selectors';

function knownWolfAttackTarget(state: GameState, actorId: PlayerId): PlayerId | null {
  const attack = state.privateEvents.findLast(
    (event) => event.day === state.day
      && event.data.actionKind === 'wolf-decision'
      && event.viewerPlayerIds.includes(actorId)
      && typeof event.data.targetPlayerId === 'number',
  );
  if (attack === undefined || typeof attack.data.targetPlayerId !== 'number') {
    return null;
  }
  return attack.data.targetPlayerId as PlayerId;
}

function appendGuidance(pending: PendingDecision, hints: readonly string[]): PendingDecision {
  if (hints.length === 0) {
    return pending;
  }
  const description = `${pending.description} 阵营策略提示：${hints.join('；')}。`;
  if (description.length > PROMPT_LIMITS.actionDescriptionMaxLength) {
    return pending;
  }
  return { ...pending, description };
}

/**
 * 为合法但通常损害己方的选择添加动态提醒，不移除候选目标，保留有意识的战术空间。
 * 只使用行动者明确知道的信息，避免通过提示词泄露隐藏行动。
 */
export function withFactionStrategyGuidance(state: GameState, pending: PendingDecision): PendingDecision {
  const hints: string[] = [];
  if (pending.kind === 'healing' && getPlayerAlignment(state, pending.actorId) === 'wolf') {
    const wolfProtectionTargetNames = pending.candidates
      .filter((targetPlayerId) => getPlayerAlignment(state, targetPlayerId) === 'wolf')
      .map((targetPlayerId) => getName(state, targetPlayerId));
    hints.push(`治愈只能挡住这一夜的死亡，留不住已经出局的人。你属于狼人阵营，场上的狼队友有：${wolfProtectionTargetNames.join('、')}；你今晚治愈谁，谁就少挨这一刀。`);
    const attackedPlayerId = knownWolfAttackTarget(state, pending.actorId);
    if (attackedPlayerId !== null && pending.candidates.includes(attackedPlayerId)) {
      hints.push(`今夜狼队决定袭击 ${getName(state, attackedPlayerId)}；你今晚治愈她，这一刀就会落空。`);
    }
  }
  if (pending.kind === 'witch-action' && pending.options.canPoison === true) {
    hints.push('你已确认的一些人和你同阵营；毒杀他们，会折损己方。');
    if (pending.actorId === CREATURE_ID) {
      const creature = state.creatures.find((entry) => entry.id === CREATURE_ID);
      if (creature !== undefined && pending.candidates.includes(creature.ownerPlayerId)) {
        hints.push(`你与主人 ${getName(state, creature.ownerPlayerId)} 共享同一基础职业和阵营；毒杀主人等同于伤害己方。`);
      }
    }
  }
  return appendGuidance(pending, hints);
}
