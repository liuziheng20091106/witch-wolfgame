const freeze = Object.freeze;

export const MIN_PLAYERS = 6;
export const MAX_PLAYERS = 14;
export const PLAYER_IDS = freeze(/** @type {const} */([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]));

export const CREATURE_ID = 99;
export const GAME_ENTITY_IDS = freeze([...PLAYER_IDS, CREATURE_ID]);
export const SPEECH_PROMPT_MAX_LENGTH = 80;
export const SPEECH_MAX_LENGTH = 160;
export const VOICE_MIMIC_PROMPT_MAX_LENGTH = 80;
export const VOICE_MIMIC_MAX_LENGTH = 160;
export const WOLF_COUNCIL_PROMPT_MAX_LENGTH = 80;
export const WOLF_COUNCIL_MESSAGE_MAX_LENGTH = 160;
export const COMBINED_SPEECH_MAX_LENGTH = SPEECH_MAX_LENGTH + VOICE_MIMIC_MAX_LENGTH + 1;

export const POTION_CHOICE_CATALOG = freeze([
 freeze(/** @type {const} */({ playerId: 0, name: '解药' })),
 freeze(/** @type {const} */({ playerId: 1, name: '毒药' })),
]);

/** @param {string} ownerName */
export function formatCreatureName(ownerName) {
 return `${ownerName}的造物`;
}

export const ROLE_CATALOG = freeze([
 freeze(/** @type {const} */({ id: 'wolf', name: '狼人', description: '与狼队协作，每夜选择一名好人袭击。狼人达到好人人数时获胜。', alignment: 'wolf' })),
 freeze(/** @type {const} */({ id: 'seer', name: '预言家', description: '每夜查验一名其他存活者的当前职业。', alignment: 'good' })),
 freeze(/** @type {const} */({ id: 'witch', name: '女巫', description: '拥有一瓶解药与一瓶毒药，每种整局只能使用一次。', alignment: 'good' })),
 freeze(/** @type {const} */({ id: 'villager', name: '村民', description: '依靠公开发言、投票与魔女技找出狼人。', alignment: 'good' })),
 freeze(/** @type {const} */({ id: 'guard', name: '守卫', description: '每夜守护一名其他存活者，被守护者当夜免疫狼人袭击；不能连续两夜守护同一人。', alignment: 'good' })),
 freeze(/** @type {const} */({ id: 'hunter', name: '猎人', description: '被狼人袭击死亡或被放逐时，可开枪带走一名其他存活者；被毒药、魔女杀手或其他技能致死时不能开枪。', alignment: 'good' })),
 freeze(/** @type {const} */({ id: 'wolf-king', name: '白狼王', description: '狼队头领。被放逐时，可带走一名其他存活者。', alignment: 'wolf' })),
 freeze(/** @type {const} */({ id: 'hidden-wolf', name: '隐狼', description: '隐匿于好人中的狼。被查验职业时，对方看到的结果是村民；夜里与狼队一同行动。', alignment: 'wolf' })),
 freeze(/** @type {const} */({ id: 'dodo', name: '呆头鹅', description: '中立的迷途者。若她在白天被放逐，将立即独自获胜；被狼人袭击或其他方式死亡、或活到终局，则她失败。', alignment: 'neutral' })),
 freeze(/** @type {const} */({ id: 'mortician', name: '守墓人', description: '每夜可查验一名已死亡者的当前职业；隐狼仍显示为村民。', alignment: 'good' })),
 freeze(/** @type {const} */({ id: 'assassin', name: '暗杀者', description: '狼队成员。整局一次，在发言结束后猜测一名其他存活者的职业，猜对则目标死亡，猜错则自己死亡；可以暂不发动。', alignment: 'wolf' })),
]);
export const ROLE_IDS = freeze(ROLE_CATALOG.map((role) => role.id));
export const ALIGNMENTS = freeze(/** @type {const} */(['wolf', 'good', 'neutral']));
const PLAYER_COUNT_ROLE_POOLS = freeze(/** @type {Record<number, ReadonlyArray<(typeof ROLE_IDS)[number]>>} */({
 6: ['wolf', 'wolf', 'seer', 'witch', 'hunter', 'villager'],
 7: ['wolf', 'wolf', 'seer', 'witch', 'hunter', 'villager', 'villager'],
 8: ['wolf', 'wolf', 'wolf', 'seer', 'witch', 'hunter', 'villager', 'villager'],
 9: ['wolf', 'wolf', 'wolf', 'seer', 'witch', 'guard', 'villager', 'villager', 'dodo'],
 10: ['wolf', 'wolf', 'wolf', 'wolf-king', 'seer', 'witch', 'hunter', 'villager', 'villager', 'villager'],
 11: ['wolf', 'wolf', 'wolf', 'wolf', 'seer', 'witch', 'guard', 'hunter', 'villager', 'villager', 'villager'],
 12: ['wolf', 'wolf', 'wolf', 'wolf-king', 'seer', 'witch', 'guard', 'hunter', 'villager', 'villager', 'villager', 'dodo'],
 13: ['wolf', 'wolf', 'wolf-king', 'hidden-wolf', 'seer', 'witch', 'guard', 'hunter', 'villager', 'villager', 'villager', 'villager', 'villager'],
 14: ['wolf', 'wolf', 'wolf', 'wolf-king', 'hidden-wolf', 'seer', 'witch', 'guard', 'hunter', 'villager', 'villager', 'villager', 'villager', 'villager'],
}));

/** @param {number} playerCount */
export function rolePoolForPlayerCount(playerCount) {
 if (!Number.isInteger(playerCount) || playerCount < MIN_PLAYERS || playerCount > MAX_PLAYERS) {
  throw new Error(`玩家人数必须在 ${MIN_PLAYERS} 到 ${MAX_PLAYERS} 之间`);
 }
 const pool = PLAYER_COUNT_ROLE_POOLS[playerCount];
 if (!pool) throw new Error(`缺少 ${playerCount} 人版型定义`);
 return freeze([...pool]);
}

/** @param {unknown} pool @param {number} playerCount @returns {string | null} */
export function rolePoolError(pool, playerCount) {
 if (!Number.isInteger(playerCount) || playerCount < MIN_PLAYERS || playerCount > MAX_PLAYERS) return '人数必须为 6–14 人';
 if (!Array.isArray(pool) || pool.length !== playerCount) return `职业总数必须为 ${playerCount}`;
 const counts = new Map();
 let wolves = 0;
 let neutrals = 0;
 for (const id of pool) {
  const role = ROLE_CATALOG.find((entry) => entry.id === id);
  if (!role) return '包含未知职业';
  const count = (counts.get(id) ?? 0) + 1;
  counts.set(id, count);
  if (id !== 'wolf' && id !== 'villager' && count > 1) return `${role.name}最多 1 名`;
  if (role.alignment === 'wolf') wolves += 1;
  if (role.alignment === 'neutral') neutrals += 1;
 }
 const minWolves = Math.max(1, Math.floor(playerCount / 3) - 1);
 const maxWolves = Math.floor(playerCount / 3) + 1;
 if (wolves < minWolves || wolves > maxWolves) return `狼队人数须为 ${minWolves}–${maxWolves}`;
 if (neutrals > 1) return '中立职业最多 1 名';
 if (wolves >= playerCount - wolves - neutrals) return '开局好人人数必须多于狼人';
 return null;
}

/** @param {ReadonlyArray<(typeof ROLE_IDS)[number]>} rolePool */
export function formatBoardDescription(rolePool) {
 const counts = new Map();
 for (const roleId of rolePool) counts.set(roleId, (counts.get(roleId) ?? 0) + 1);
 return `${rolePool.length}人局：${[...counts.entries()].map(([roleId, count]) => {
  const role = ROLE_CATALOG.find((entry) => entry.id === roleId);
  if (!role) throw new Error(`提示词契约缺少职业：${roleId}`);
  return `${role.name}×${count}`;
 }).join('、')}`;
}

export const BOARD_ROLE_POOL = rolePoolForPlayerCount(MIN_PLAYERS);
export const BOARD_DESCRIPTION = formatBoardDescription(BOARD_ROLE_POOL);

/** @param {unknown} board */
export function isValidBoardDescription(board) {
 if (typeof board !== 'string' || board.length > 300) return false;
 const match = /^(\d{1,2})人局：(.+)$/.exec(board);
 if (!match || !match[2]) return false;
 const pool = [];
 const seen = new Set();
 for (const part of match[2].split('、')) {
  const entry = /^(.+)×([1-9]\d?)$/.exec(part);
  if (!entry) return false;
  const role = ROLE_CATALOG.find((role) => role.name === entry[1]);
  if (!role || seen.has(role.id) || Number(entry[2]) > MAX_PLAYERS) return false;
  seen.add(role.id);
  pool.push(...Array(Number(entry[2])).fill(role.id));
 }
 return rolePoolError(pool, Number(match[1])) === null;
}

export const GAME_PHASES = freeze(/** @type {const} */([
 'role-draft',
 'first-night',
 'night-skills',
 'wolf-suggestions',
 'wolf-decision',
 'witch-action',
 'seer-action',
 'night-protection',
 'night-resolution',
 'dawn',
 'day-skills',
 'speeches',
 'vote-skills',
 'voting',
 'runoff',
 'day-resolution',
 'ended',
 'post-game',
]));

export const DECISION_EXAMPLES = freeze(/** @type {const} */({
 'role-draft': '{"roleId":null}',
 assassin: '{"targetPlayerId":null,"guessedRoleId":null}',
 speech: '{"speech":"..."}',
 target: '{"targetPlayerId":2}',
 'wolf-council': '{"message":"...","recommendedTargetPlayerId":2}',
 'optional-target': '{"use":true,"targetPlayerId":2}',
 witch: '{"save":true,"poisonTargetPlayerId":null}',
 'liquid-control': '{"use":true,"mode":"extract","targetPlayerId":2,"factId":null}',
 levitation: '{"use":true,"mode":"move-last","targetPlayerId":2}',
 'voice-mimic': '{"use":true,"targetPlayerId":2,"forgedSpeech":"..."}',
 ignition: '{"use":true}',
}));
export const DECISION_SCHEMA_KEYS = freeze(/** @type {Array<keyof typeof DECISION_EXAMPLES>} */(Object.keys(DECISION_EXAMPLES)));
export const DECISION_KIND_SCHEMAS = freeze(/** @type {const} */({
 'role-draft': freeze(/** @type {const} */(['role-draft'])),
 'mortician-action': freeze(/** @type {const} */(['target'])),
 'assassin-action': freeze(/** @type {const} */(['assassin'])),
 skill: freeze(/** @type {const} */(['target', 'optional-target', 'liquid-control', 'levitation', 'voice-mimic', 'ignition'])),
 'wolf-suggestion': freeze(/** @type {const} */(['target', 'wolf-council'])),
 'guard-action': freeze(/** @type {const} */(['target'])),
 'hunter-shot': freeze(/** @type {const} */(['target'])),
 'wolf-king-shot': freeze(/** @type {const} */(['target'])),
 'wolf-decision': freeze(/** @type {const} */(['target'])),
 'witch-action': freeze(/** @type {const} */(['witch'])),
 'seer-action': freeze(/** @type {const} */(['target'])),
 healing: freeze(/** @type {const} */(['target'])),
 speech: freeze(/** @type {const} */(['speech'])),
 vote: freeze(/** @type {const} */(['target'])),
 runoff: freeze(/** @type {const} */(['target'])),
 'tie-break': freeze(/** @type {const} */(['target'])),
}));

export const CHARACTER_CATALOG = freeze([
 freeze(/** @type {const} */({ id: 'soul-0', name: '樱羽艾玛', defaultSkillId: 'witch-killer' })),
 freeze(/** @type {const} */({ id: 'soul-1', name: '二阶堂希罗', defaultSkillId: 'death-rewind' })),
 freeze(/** @type {const} */({ id: 'soul-2', name: '夏目安安', defaultSkillId: 'brainwash' })),
 freeze(/** @type {const} */({ id: 'soul-3', name: '城崎诺亚', defaultSkillId: 'liquid-control' })),
 freeze(/** @type {const} */({ id: 'soul-4', name: '橘雪莉', defaultSkillId: 'speech-restrain' })),
 freeze(/** @type {const} */({ id: 'soul-5', name: '远野汉娜', defaultSkillId: 'levitation' })),
 freeze(/** @type {const} */({ id: 'soul-6', name: '月代雪', defaultSkillId: 'witch-factor-recovery' })),
 freeze(/** @type {const} */({ id: 'soul-7', name: '宝生玛格', defaultSkillId: 'voice-mimic' })),
 freeze(/** @type {const} */({ id: 'soul-8', name: '冰上梅露露', defaultSkillId: 'healing' })),
 freeze(/** @type {const} */({ id: 'soul-9', name: '紫藤亚里沙', defaultSkillId: 'ignition' })),
 freeze(/** @type {const} */({ id: 'soul-10', name: '佐伯米莉亚', defaultSkillId: 'soul-exchange' })),
 freeze(/** @type {const} */({ id: 'soul-11', name: '莲见蕾雅', defaultSkillId: 'gaze-guidance' })),
 freeze(/** @type {const} */({ id: 'soul-12', name: '黑部奈叶香', defaultSkillId: 'mind-reading' })),
 freeze(/** @type {const} */({ id: 'soul-13', name: '泽渡可可', defaultSkillId: 'clairvoyance' })),
]);
export const CHARACTER_IDS = freeze(CHARACTER_CATALOG.map((character) => character.id));

export const WITCH_SKILL_CATALOG = freeze([
 freeze({ id: 'witch-killer', name: '魔女杀手', description: '每局一次，夜间指定一名无法被解药或治愈保护的目标。', timings: freeze(/** @type {const} */(['night-start'])), usage: 'once' }),
 freeze({ id: 'death-rewind', name: '死亡回溯', description: '首次死亡时回到当日发言前，旧时间线会在赛后完整记录中揭晓。', timings: freeze(/** @type {const} */(['on-death'])), usage: 'passive' }),
 freeze({ id: 'brainwash', name: '洗脑', description: '整局一次：当天发言须含【1~6字】内容，通过言语暗示影响其他玩家的判断。', timings: freeze(/** @type {const} */(['before-speech'])), usage: 'once' }),
 freeze({ id: 'liquid-control', name: '操控液体', description: '每局一次，夜间用液体创造诺亚的造物：造物绑定当前主人（初始为诺亚），与主人始终共享同一基础职业与阵营（不继承魔女技），双方明确知道这一身份关系；造物可独立行动但投票跟随主人，使用者可选择给它解药或毒药。', timings: freeze(/** @type {const} */(['night-start'])), usage: 'once' }),
 freeze({ id: 'speech-restrain', name: '怪力', description: '使用怪力将一名玩家按在椅子上，使其本轮不能发言。', timings: freeze(/** @type {const} */(['day-start'])), usage: 'once' }),
 freeze({ id: 'levitation', name: '漂浮', description: '每局一次，夜间发动隐藏自己的脚印：直到第二天白天结束，你的行动不留任何可追溯记录，也无法被选中（女巫药、灵魂交换等失效）。', timings: freeze(/** @type {const} */(['night-start'])), usage: 'once' }),
 freeze({ id: 'healing', name: '治愈', description: '每夜保护一名存活者，移除其所有可防止死亡意图。', timings: freeze(/** @type {const} */(['night-protection'])), usage: 'nightly' }),
 freeze({ id: 'clairvoyance', name: '千里眼', description: '每局一次，白天开启直播：任何选择观看直播的玩家，其职业将被你获知。', timings: freeze(/** @type {const} */(['day-start'])), usage: 'once' }),
 freeze({ id: 'gaze-guidance', name: '视线诱导', description: '每天指定一名被诱导者与一名诱导对象，被诱导者当天发言必须提及诱导对象。', timings: freeze(/** @type {const} */(['day-start'])), usage: 'daily' }),
 freeze({ id: 'soul-exchange', name: '灵魂交换', description: '每局一次，交换自己与另一名存活者的基础职业及职业资源。', timings: freeze(/** @type {const} */(['night-start'])), usage: 'once' }),
 freeze({ id: 'mind-reading', name: '幻视', description: '每天一次，触碰一名存活者，概率看到其夜间行动轨迹。', timings: freeze(/** @type {const} */(['day-start'])), usage: 'daily' }),
 freeze({ id: 'ignition', name: '点火', description: '每局一次，选择夜间或白天使用：夜间可烧毁目标的物品（90%）或全部魔女技（10%）；白天可烧毁目标的投票（90%）或全部魔女技（10%）。', timings: freeze(/** @type {const} */(['night-start', 'after-vote'])), usage: 'once' }),
 freeze({ id: 'voice-mimic', name: '声音模仿', description: '把一段伪造内容混入本日尚未发言者的公开记录。', timings: freeze(/** @type {const} */(['after-speech'])), usage: 'once' }),
 freeze({ id: 'witch-factor-recovery', name: '魔女因子回收', description: '回收一名死亡者尚未耗尽的实际技能实例。', timings: freeze(/** @type {const} */(['night-start'])), usage: 'once' }),
]);
export const WITCH_SKILL_IDS = freeze(WITCH_SKILL_CATALOG.map((skill) => skill.id));

export const CHAT_COMPLETIONS_MAX_BODY_BYTES = 128 * 1024;
export const FREE_CLIENT_PROTOCOL = freeze(/** @type {const} */({ name: 'majo-wolf', protocol: 'majo-wolf-free-v1' }));

/**
 * @param {string} version
 * @param {ReadonlyArray<{ role: 'system' | 'user', content: string }>} messages
 */
export function buildFreeClientPayload(version, messages) {
 return { client: { ...FREE_CLIENT_PROTOCOL, version }, messages };
}

export const PROMPT_FIELD_KEYS = freeze({
 payload: freeze(/** @type {const} */(['client', 'messages', 'response_format'])),
 client: freeze(/** @type {const} */(['name', 'version', 'protocol'])),
 message: freeze(/** @type {const} */(['role', 'content'])),
 prompt: freeze(/** @type {const} */(['action', 'actor', 'phase', 'day', 'board', 'alivePlayers', 'entityRoster', 'legalCandidates', 'allowAbstain', 'options', 'publicVotes', 'voteLedger', 'currentDaySpeeches', 'historicalSpeeches', 'ownSpeeches', 'recentPublic', 'privateKnowledge', 'publicSkills', 'privateEvents', 'finalRoles', 'postGameContext'])),
 action: freeze(/** @type {const} */(['kind', 'title', 'description', 'schema'])),
 actor: freeze(/** @type {const} */(['playerId', 'name', 'personality', 'speechStyle', 'decisionTraits', 'role', 'skill'])),
 decisionTraits: freeze(/** @type {const} */(['conservative', 'trusting', 'aggressive'])),
 observedPlayer: freeze(/** @type {const} */(['playerId', 'name'])),
 entityRoster: freeze(/** @type {const} */(['playerId', 'name'])),
 publicVote: freeze(/** @type {const} */(['round', 'voterPlayerId', 'targetPlayerId'])),
 privateKnowledge: freeze(/** @type {const} */(['subjectPlayerId', 'kind', 'value', 'observedDay'])),
 publicSkill: freeze(/** @type {const} */(['playerId', 'name', 'skill'])),
 finalRole: freeze(/** @type {const} */(['playerId', 'name', 'roleId', 'roleName'])),
 wolfCouncilMessage: freeze(/** @type {const} */(['speakerPlayerId', 'speakerName', 'message', 'recommendedTargetPlayerId'])),
});

export const PROMPT_LIMITS = freeze(/** @type {const} */({
 messageCount: 2,
 userContentMaxLength: 96_000,
 actionTitleMinLength: 1,
 actionTitleMaxLength: 40,
 actionDescriptionMaxLength: 240,
 actorPersonalityMinLength: 1,
 actorPersonalityMaxLength: 2_000,
 actorSpeechStyleMinLength: 1,
 actorSpeechStyleMaxLength: 2_000,
 actorRoleMaxLength: 240,
 actorSkillMaxLength: 240,
 dayMin: 0,
 dayMax: 100,
 alivePlayersMinItems: 1,
 postGameAlivePlayersMinItems: 0,
 alivePlayersMaxItems: MAX_PLAYERS + 1,
 entityRosterMinItems: MIN_PLAYERS,
 entityRosterMaxItems: MAX_PLAYERS + 1,
 finalRolesMinItems: MIN_PLAYERS,
 finalRolesMaxItems: MAX_PLAYERS + 1,
 legalCandidatesMaxItems: MAX_PLAYERS + 1,
 optionsMaxJsonLength: 12_000,
 currentDaySpeechesMaxItems: MAX_PLAYERS,
 historicalSpeechesMaxItems: 28,
 ownSpeechesMaxItems: 28,
 voteLedgerMaxItems: 24,
 recentPublicMaxItems: 32,
 privateEventsMaxItems: 20,
 speechMaxLength: 2_000,
 wolfCouncilMessagesMaxItems: 4,
 wolfCouncilMessageMaxLength: WOLF_COUNCIL_MESSAGE_MAX_LENGTH,
 privateKnowledgeMaxItems: MAX_PLAYERS * MAX_PLAYERS,
 publicSkillsMaxItems: MAX_PLAYERS,
 publicVotesMaxItems: 2 * (MAX_PLAYERS + 1),
}));

if (!Number.isInteger(PROMPT_LIMITS.privateKnowledgeMaxItems) || PROMPT_LIMITS.privateKnowledgeMaxItems < MAX_PLAYERS) throw new Error('私有知识数量限制契约未同步');
if (PROMPT_LIMITS.wolfCouncilMessageMaxLength !== WOLF_COUNCIL_MESSAGE_MAX_LENGTH) throw new Error('狼人议事消息限制契约未同步');
export const INVALID_GAME_REQUEST_MESSAGE = '提示词不是当前程序生成的合法游戏请求';

/**
 * @param {keyof typeof DECISION_EXAMPLES} schemaKey
 * @returns {string}
 */
export function buildGameSystemPrompt(schemaKey) {
 if (!Object.hasOwn(DECISION_EXAMPLES, schemaKey)) throw new Error(`未知提示词响应契约：${String(schemaKey)}`);
  const base = `你是魔女狼人杀（6-14 人）的玩家。眼前这一局的观察就是你的全部依据；按你的角色和此刻处境行动，不假设观察之外的隐藏身份，也不把原作剧情当成这一局的经历。基础职业（${ROLE_CATALOG.map((role) => role.name).join('/')}）与魔女技互相独立，均以观察中的当前状态为准。胜负：狼人全部出局则好人胜；存活狼人不少于存活好人则狼胜；呆头鹅（中立）被白天放逐则独自获胜，其他结局她失败。所有角色均为女性，不得改变性别。编号：playerId 从 0 起，座位号 = playerId + 1；所有列表里的数字都是 playerId。指人时用座位号或姓名，能让别人知道你说的是谁就够了。隐私：privateEvents 只能按受众标签使用，未列明受众的事实不可用；你心里要分清哪些是自己亲历的、哪些只是别人公开说过的、哪些是自己的推断，说话时用平时的语气表达把握。角色卡边界：actor.personality 由当前角色的静态演绎卡与根据当前决策信号检索的动态演绎上下文组成；动态内容只提供行为指导或原作旧背景，不新增本局事实。actor.speechStyle 是静态卡的声音指纹；“名字+亲”是泽渡可可的专属口癖。若 options.postGame 为 true，finalRoles 是最终身份唯一来源。publicVotes 只含已经公开揭晓的已提交投票记录。voteLedger 是已经揭晓的全部投票记录：按天、按轮列出每个投票人的选择与得票；公开事件与历史发言都带“第 N 天”标注。currentDaySpeeches 是今天别人已经说过的话；historicalSpeeches 是往日别人的公开发言；ownSpeeches 是你本人此前在公开场合说过的话的原文记录，供你核对。privateEvents 标签：\`【仅当前行动者可见；受众：...】\`只表示当前提示词行动者可知的事实；\`【狼队共享记录；受众：...】\`表示狼人内部频道共享事实；\`【相关角色共享；受众：...】\`表示与标签中明确列出的受众共享的私密事实。存活不证明行动者知道自己被袭击、被解药救回或受到治愈保护；他人的“银水”是公开证据/声称，不是行动者的私密记忆；直接提供的行动者本人千里眼或其他行动结果是确定的个人事实。legalCandidates 是唯一合法目标集合，非 null 目标必须取自其中；allowAbstain 为 false 时不得弃权。`;
 let hint = '';
 if (schemaKey === 'role-draft') hint += ` 尚未确定职业或阵营。roleId 必须来自 options.roleIds，或为 null 以随机抽取剩余职业；不得根据隐藏分配推断他人身份。职业目录：${ROLE_CATALOG.map((role) => `${role.id}（${role.name}，${role.alignment}）：${role.description}`).join('；')}`;
 if (schemaKey === 'assassin') hint += ' 暂不发动时 targetPlayerId 和 guessedRoleId 均为 null；发动时目标取自 legalCandidates，职业取自 options.roleIds。猜错自己死亡，无可靠职业信息时应保留机会。';
 if (schemaKey === 'wolf-council') {
  hint += ` 这是只有狼队看得见的内部频道。你们正在商量今夜袭击谁：用 message 说说你的想法（不超过 ${WOLF_COUNCIL_PROMPT_MAX_LENGTH} 字），recommendedTargetPlayerId 填你推荐的那个人。目标须来自 legalCandidates、在队外，并且就是你 message 里提到的那个人。`;
 }
 if (schemaKey === 'speech') {
  hint += ` 此刻轮到你当众发言，在场的人都会听见；从哪里说起、说什么，由你决定。speech 字段最多 ${SPEECH_MAX_LENGTH} 字。公开场合只谈白天的事：袭击、刀、队友、狼队记录这些是夜里狼队内部才会说的。`;
 }
 if (schemaKey === 'witch') {
  hint += ' 今晚你可以用解药、用毒药，也可以都不用：save 填是否用解药，poisonTargetPlayerId 填毒杀目标或 null。每种药整局各一次；同一夜同时救人和毒人时，不能毒被你救下的那个人。';
 }
 if (schemaKey === 'optional-target') {
  hint += ' 这项技能可以发动也可以不发：发动时 use 为 true 并给出 targetPlayerId，不发动时 use 为 false、targetPlayerId 为 null。';
 }
 if (schemaKey === 'ignition') {
  hint += ' 该决策只需回答是否使用，无需选择目标。';
 }
 return `只输出一个 JSON 对象，不要 Markdown 或额外解释。字段结构示例：${DECISION_EXAMPLES[schemaKey]}${base}${hint}`;
}

/**
 * @param {(typeof WITCH_SKILL_IDS)[number]} skillId
 * @returns {string}
 */
export function formatPublicSkill(skillId) {
 const skill = WITCH_SKILL_CATALOG.find((entry) => entry.id === skillId);
 if (!skill) throw new Error(`未知魔女技契约：${String(skillId)}`);
 return `${skill.name}：${skill.description}`;
}

/**
 * @param {unknown} kind
 * @param {unknown} schemaKey
 * @returns {boolean}
 */
export function isAllowedDecisionPair(kind, schemaKey) {
 if (typeof kind !== 'string' || typeof schemaKey !== 'string' || !Object.hasOwn(DECISION_KIND_SCHEMAS, kind)) return false;
 const schemas = /** @type {readonly string[]} */ (DECISION_KIND_SCHEMAS[/** @type {keyof typeof DECISION_KIND_SCHEMAS} */ (kind)]);
 return schemas.includes(schemaKey);
}
