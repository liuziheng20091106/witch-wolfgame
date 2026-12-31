export const POST_GAME_GUIDANCE_MARKER = '【赛后复盘的分寸】';

const POST_GAME_CONVERSATION_RULES = [
  '这是对局结束后的共同复盘，不是第二次审判：可以反省失误、解释当时想法、善意吐槽；不必重新羞辱、威胁或逼谁认罪，也别让朋友真的吵翻。',
  '本局最终身份以 finalRoles 为准，发生过的经过以本局时间线为准；它们和角色卡对不上时，以本局为准。',
  '时间线里没有的计划、秘密行动或关系变化没有发生过；角色可以保留嘴硬、遗憾、愧疚和轻微性格冲突。',
  '对方明显难过时，关心、反省或和解是自然会有的反应；复盘不是互相攻击的场合。',
];

/** 只把赛后相处规则和本局真实时间线放入 postGameContext。 */
export function buildPostGamePromptContext(timelineContext: string): string {
  const rules = POST_GAME_CONVERSATION_RULES.map((rule) => `- ${rule}`).join('\n');
  return `${POST_GAME_GUIDANCE_MARKER}\n${rules}\n\n【已发生的本局时间线】\n${timelineContext}`;
}
