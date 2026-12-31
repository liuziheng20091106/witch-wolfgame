import { CHARACTER_CATALOG, WITCH_SKILL_CATALOG } from '../../../shared/gamePromptContract.js';
import type { CharacterId, SkillTiming, WitchSkillDefinition, WitchSkillId } from '../model';

export const witchSkillDefinitions = Object.fromEntries(
 WITCH_SKILL_CATALOG.map((definition) => [definition.id, {
  ...definition,
  timings: [...definition.timings] as SkillTiming[],
 }]),
) as Record<WitchSkillId, WitchSkillDefinition>;

export const defaultSkillByCharacterId = Object.fromEntries(
 CHARACTER_CATALOG.map((character) => [character.id, character.defaultSkillId]),
) as Record<CharacterId, WitchSkillId>;

/**
 * 技能事实补充（可选）：拼接进 AI 提示词的 actor.skill 字段，只陈述机制，不替模型决定怎么用。
 * 不影响 PUBLIC_SKILLS 白名单与 UI 展示（技能描述本体保持不变）。
 * 注意：技能名 + 描述 + 本条建议总长须 ≤ 240 字（后端 actor.skill 校验上限）。
 */
export const skillUsageHints: Partial<Record<WitchSkillId, string>> = {
 'soul-exchange': '交换后，你和对方的基础职业与技能资源互换；你们各自会知道自己现在的新身份。',
 'death-rewind': '你拥有死亡回溯前的记忆（只有你感觉得到）；旧时间线会在赛后完整记录里揭晓。',
 brainwash: '洗脑那天的公开发言里要有【】包住的 1~6 个字，才会生效；整局一次。',
 'gaze-guidance': '先选被诱导者，再选她今天必须提及的对象；对象可以是你，也可以是别的合法目标。',
 'mind-reading': '每天一次，触碰一名存活者，概率看到她夜间行动的轨迹（25% 失败、50% 看到昨夜、25% 看到所有夜）；看过的人不能再选。',
 ignition: '夜间：90% 烧掉目标一瓶药，10% 烧掉她全部魔女技。白天：90% 烧掉她当日投票，10% 烧掉全部魔女技；目标 99 号造物必定烧投票。',
 levitation: '发动后直到次日白天结束，你的行动不留痕迹：查验、幻视、千里眼看不到你，女巫药、灵魂交换对你无效；发动时不播报。',
 'liquid-control': '造物与你共享同一基础职业和阵营，它可独立查验或用药，投票跟随当前主人。',
 clairvoyance: '直播对所有人公开；选择观看的人，其当前职业只被你一个人知道，观看名单也只有你知道。',
 'witch-killer': '被精准击杀的人无法靠解药或治愈救回。',
 'speech-restrain': '被怪力按住的人当天不能公开发言，别人会看到她被禁言。',
 healing: '治愈是私下进行的：目标被治愈挡下了死亡，也不会自动知道自己被保护过。',
 'voice-mimic': '选一名尚未发言的人，伪造片段会署她的名字混进她当天的公开发言。',
 'witch-factor-recovery': '只能从已死亡、魔女技尚未耗尽的人身上回收一项技能。',
};
