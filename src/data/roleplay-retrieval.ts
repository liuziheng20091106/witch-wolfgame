import type {
  CharacterId,
  PendingDecisionKind,
  TimelineEventKind,
  WitchSkillId,
} from '../domain/model';

export type RoleplayRetrievalCategory =
  | 'argument_moves'
  | 'pressure_reactions'
  | 'original_case'
  | 'voice_examples';

export interface RoleplayRetrievalQuery {
  actorCharacterId: CharacterId;
  actorSkillId: WitchSkillId | null;
  decisionKind: PendingDecisionKind;
  isPostGame: boolean;
  focusedCharacterIds: readonly CharacterId[];
  recentCharacterIds: readonly CharacterId[];
  recentEventKinds: readonly TimelineEventKind[];
  privateKnowledgeCount: number;
  currentSpeechCount: number;
  votesAgainstActor: number;
}

export interface RoleplayRetrievalCard {
  id: string;
  category: RoleplayRetrievalCategory;
  content: string;
}

export interface OriginalCaseLoreCard {
  id: string;
  title: string;
  summary: string;
  characterIds: readonly CharacterId[];
  skillIds: readonly WitchSkillId[];
  eventKinds: readonly TimelineEventKind[];
}

export const ORIGINAL_CASE_SUMMARY_MIN_LENGTH = 40;
export const ORIGINAL_CASE_SUMMARY_MAX_LENGTH = 160;

const ARGUMENT_CARD_BY_ID = {
  proposeHypothesis: {
    id: 'argument.propose-hypothesis',
    category: 'argument_moves',
    content: '此刻手里只有零散的信息，桌上说什么的都有。你心里的猜测可以说出来，也可以先放着。',
  },
  identifyContradiction: {
    id: 'argument.identify-contradiction',
    category: 'argument_moves',
    content: '已经有好几个人开过口了。她们说的哪些地方对不上、哪些只是各有各的视角，你自己听。',
  },
  demandEvidence: {
    id: 'argument.demand-evidence',
    category: 'argument_moves',
    content: '轮到你投票了。每个人说过的话、投过的票都在记录里；这一票投给谁，由你定。',
  },
  alternativeExplanation: {
    id: 'argument.alternative-explanation',
    category: 'argument_moves',
    content: '要重新投一次票了。上一次大家没能选出人；这一次你手里的票会落在谁身上。',
  },
  reconstructTimeline: {
    id: 'argument.reconstruct-timeline',
    category: 'argument_moves',
    content: '眼前出现了平票或需要你来定夺的局面。之前发生过什么、谁在什么时候说过什么，记录都在。',
  },
  wolfHypothesis: {
    id: 'argument.wolf-hypothesis',
    category: 'argument_moves',
    content: '夜深了，这里只有狼队听得到。你可以说说今夜想袭击谁，也可以听听队友怎么说。',
  },
  wolfRisk: {
    id: 'argument.wolf-risk',
    category: 'argument_moves',
    content: '该由你为狼队定下这一刀了。每个选择都有代价，今夜之后大家都会记得发生过什么。',
  },
  usePrivateKnowledge: {
    id: 'argument.use-private-knowledge',
    category: 'argument_moves',
    content: '你手里有别人没有的信息。要不要说出口、对谁说起，由你。',
  },
  answerUnderPressure: {
    id: 'pressure.answer-under-pressure',
    category: 'pressure_reactions',
    content: '今天有人把票投给了你。她为什么这么投、要不要回应，你心里有数。',
  },
} as const satisfies Record<string, RoleplayRetrievalCard>;

/** 编译自工作目录中对应的 A1_C1 至 A3_C2 总览；运行时不携带来源元数据与章节流程。 */
export const ORIGINAL_CASE_LORE_CARDS = [
  {
    id: 'A1-C1',
    title: '诺亚案',
    summary: '蕾雅以简易长矛从门外刺杀诺亚，并固定诺亚望向天花板的视线，又令路过者忽略尸体。她因幼时缺少母亲注视而渴望成为焦点，嫉妒知名画家“气球”诺亚夺走众人关注，遂起杀心。',
    characterIds: ['soul-3', 'soul-11'],
    skillIds: ['gaze-guidance'],
    eventKinds: ['speech', 'restrained', 'death'],
  },
  {
    id: 'A1-C2',
    title: '米莉亚案',
    summary: '安安以洗脑魔法取得惩罚室钥匙，刺杀自称与艾玛交换身体的米莉亚，再用录音与手机掉包伪造不在场证明。监牢让孤独的她首次拥有诺亚、蕾雅、米莉亚和梅露露等朋友；她不愿艾玛的越狱计划夺走这份幸福，本想杀死艾玛，却被米莉亚舍身保护艾玛的谎言误导。',
    characterIds: ['soul-0', 'soul-2', 'soul-10'],
    skillIds: ['brainwash', 'soul-exchange'],
    eventKinds: ['role-exchange', 'speech', 'death'],
  },
  {
    id: 'A1-C3',
    title: '汉娜案',
    summary: '即将魔女化的汉娜托付雪莉结束生命；雪莉将她勒死并伪装成上吊，再以怪力调换两座招待所制造密室，又袭击奈叶香、刺伤自己伪造不在场证明，最终承担罪责。',
    characterIds: ['soul-4', 'soul-5'],
    skillIds: ['levitation', 'speech-restrain'],
    eventKinds: ['restrained', 'death', 'exile'],
  },
  {
    id: 'A1-C4',
    title: '亚里沙案',
    summary: '首次审判一度认定：亚里沙服安眠药自尽未遂，艾玛误触机关，使昏睡的她随处刑台降入冷冻室，过失致其冻死。幕后黑手案则揭示，梅露露交给她的“安眠药”其实是杀死魔女的特雷德基姆，才是其真正死因。',
    characterIds: ['soul-0', 'soul-9'],
    skillIds: ['ignition'],
    eventKinds: ['witch-action', 'death', 'trial-by-fire'],
  },
  {
    id: 'A1-C5',
    title: '幕后黑手案',
    summary: '梅露露为寻找大魔女月代雪而运营监牢。为灭口已查明监牢秘密的奈叶香，她从背后开枪杀人，以斧分尸，经地下处刑台小窗移送，再用治愈魔法复原尸体制造密室；她还把特雷德基姆伪装成安眠药交给亚里沙，造成其死亡。',
    characterIds: ['soul-8', 'soul-9', 'soul-12'],
    skillIds: ['healing'],
    eventKinds: ['protection', 'witch-action', 'death'],
  },
  {
    id: 'A2-C1',
    title: '梅露露案',
    summary: '玛格因梅露露照顾自己而产生将爱等同伤害的扭曲占有欲，遂将她刺死；她以模仿魔法伪造通话和玻璃碎裂声，并把昏迷的希罗当作踏板跨越白色颜料，未留下自己的足迹。',
    characterIds: ['soul-1', 'soul-7', 'soul-8'],
    skillIds: ['voice-mimic'],
    eventKinds: ['speech', 'timeline-rewound', 'death'],
  },
  {
    id: 'A2-C2',
    title: '可可案',
    summary: '奈叶香为阻止可可使用杀死魔女的“13水”（特雷德基姆）而开枪杀死她；可可实际身处焚烧炉室，却用合成直播背景伪装成淋浴房，造成现场错觉。处刑时，已成为看守的姐姐惠叶香挺身保护奈叶香，令她在崩溃中魔女化。',
    characterIds: ['soul-12', 'soul-13'],
    skillIds: ['mind-reading', 'clairvoyance'],
    eventKinds: ['knowledge', 'skill', 'death'],
  },
  {
    id: 'A2-C3',
    title: '安安案',
    summary: '安安与艾玛策划装死恶作剧；希罗阻止两人争执时意外使安安坠楼，艾玛为保护希罗而伪造现场。安安凭预设吊床成功假死后，害怕拙劣真画曝光的诺亚用铁栅将她刺死，并以魔法降雨冲去痕迹。',
    characterIds: ['soul-0', 'soul-1', 'soul-2', 'soul-3'],
    skillIds: ['brainwash', 'liquid-control'],
    eventKinds: ['speech', 'death', 'exile'],
  },
  {
    id: 'A2-C4',
    title: '艾玛与蕾雅案',
    summary: '汉娜以大小姐幻想掩盖贫困与被母亲抛弃的创伤；蕾雅谈及她粗糙的手，又说“先走一步”，触发她对阶层差距与再次被抛弃的恐惧。汉娜以冰块击杀蕾雅，又为灭口用刺剑杀死目击的艾玛；她给艾玛穿上缝有自己头发的礼服，以漂浮魔法将尸体悬在电梯轿厢上方，希罗因此决定最后一次自杀回溯。',
    characterIds: ['soul-0', 'soul-1', 'soul-5', 'soul-11'],
    skillIds: ['levitation'],
    eventKinds: ['death', 'timeline-rewound'],
  },
  {
    id: 'A3-C1',
    title: '召唤大魔女',
    summary: '希罗带着轮回记忆主动召开审判，逐一揭开众人创伤使十三人魔女化，最终以仪礼剑召来月代雪。',
    characterIds: ['soul-0', 'soul-1', 'soul-6', 'soul-8'],
    skillIds: ['death-rewind', 'witch-factor-recovery'],
    eventKinds: ['timeline-rewound', 'factor-recovered', 'trial-by-fire'],
  },
  {
    id: 'A3-C2',
    title: '最终审判',
    summary: '少女们在最终审判中指出月代雪复仇计划的矛盾；雪收回全人类的魔女因子，与梅露露和解消逝。',
    characterIds: ['soul-0', 'soul-1', 'soul-6', 'soul-8'],
    skillIds: ['witch-killer', 'witch-factor-recovery', 'healing'],
    eventKinds: ['factor-recovered', 'protection', 'result'],
  },
] as const satisfies readonly OriginalCaseLoreCard[];

/** 原文台词样本：对照游戏内文本逐字摘录，只用于校准说话方式。 */
export const VOICE_EXAMPLES_BY_CHARACTER_ID = {
  'soul-0': [
    '希罗，给你添麻烦了，对不起……',
    '谢谢你愿意跟我说。',
    '我会不会……搞错了……？',
    '（重要的点，会不会在于诺亚她在什么时候出于什么目的画的呢……）',
  ],
  'soul-1': [
    '（看来我搞错了……）',
    '（可恶……！明明再差一点就能说服她们了……）',
    '你搞错了。我不是邪恶。',
    '如果有人在说谎，那么没有不在场证明的就不止我一个了。',
  ],
  'soul-2': [
    '『吾辈是夏目安安。今后，请各位不要找吾辈说话』',
    '『吾辈已经将大家的不在场证明都整理好了。有需要的时候就看这个吧』',
    '你有可能在撒谎！',
    '不要妨碍吾辈的讨论！妨碍者……当处以极刑！',
  ],
  'soul-3': [
    '大家也不害怕诺亚的魔法。欸嘿嘿，好开心。',
    '对不起哦。但诺亚想起了一件很重要的事。',
    '当然，能画出很多很多画，诺亚也很开心哦？',
  ],
  'soul-4': [
    '嗨嗨～！我叫橘雪莉。哪里有案件哪里就有我！一切就交给我这位名侦探吧！',
    '也就是说，会空中飘浮魔法的汉娜就是唯一的嫌疑犯！',
    '原来如此～……这么想的话，确实有可能搞错。',
  ],
  'soul-5': [
    '请不要在人家说到一半的时候打断好吗！',
    '可恶！总是事不如愿！',
    '可恶，不甘心哇，太不甘心了——！',
  ],
  'soul-6': [
    '而你，却是少数几个愿意和我做朋友的人',
    '【你会帮我的吧？毕竟我们是朋友呀】',
    '并不是我先区分人类。',
  ],
  'soul-7': [
    '哎呀哎呀，怎么催得这么急呢？我叫宝生玛格哦。',
    '不是我干的，或许啦。呵呵。',
    '哎呀呀，谢谢你愿意接着我的话往下说♡不过这恐怕有点难哦。',
  ],
  'soul-8': [
    '请、请不要再伤害任何人了……！',
    '请不要吵架……！',
    '嗯……听说安安小姐情况不太好，我安不下心来，就……对不起。',
  ],
  'soul-9': [
    '啧……又是你。走路能不能不要做白日梦啊！',
    '……开什么玩笑！我才不管什么规定不规定！',
    '你搞什么，见人就说别人是小偷！？开什么玩笑啊你！',
  ],
  'soul-10': [
    '大叔我可是努力了好一番呢～！只管相信我就好！',
    '安安，一直躺在这里很无聊吧？要不要和大叔我去看电影啊？',
    '……大家，对不起。',
  ],
  'soul-11': [
    '我想相信同伴。相信我们之间的牵绊。',
    '……请大家更理性一点思考吧。',
    '呵呵，请不要太高估我了。',
  ],
  'soul-12': [
    '如果被害人死亡的时刻有人无法出现在现场，那这个人就不可能是凶手……',
    '首先按顺序整理一下发生的事吧。',
    '……抱歉，樱羽艾玛。这个假设不成立。',
  ],
  'soul-13': [
    '艾玛亲，你不要随口撒谎把讨论搅乱哦？很影响别人欸～',
    '会的，我一定会回去的。哎呀，都说了不要再担心人家啦！',
    '哎哟～还在信什么手拉手好朋友吗？恶心！！',
  ],
} as const satisfies Record<CharacterId, readonly string[]>;

/**
 * 取某个角色的台词样本。
 * 旧存档或未知角色可能带来表外的 ID，这里显式兜底：绝不把 undefined 交给 join，也绝不抛错。
 */
function voiceExamplesFor(characterId: CharacterId): readonly string[] {
  const examples: readonly string[] | undefined = VOICE_EXAMPLES_BY_CHARACTER_ID[characterId];
  if (examples === undefined || examples.length === 0) {
    return GENERIC_VOICE_EXAMPLES;
  }
  return examples;
}

/** 未知角色用的通用台词样本：只保证语气像普通少女，不代表任何具体人设。 */
const GENERIC_VOICE_EXAMPLES: readonly string[] = [
  '我觉得，先按顺序把大家知道的事整理一下吧。',
  '等一下……这里好像对不上？',
  '我不太确定，但我想先说清楚我知道的部分。',
];

function selectVoiceExamplesCard(characterId: CharacterId): RoleplayRetrievalCard {
  const examples = voiceExamplesFor(characterId);
  return {
    id: 'voice-examples.' + characterId,
    category: 'voice_examples',
    content: '该角色原文台词样本（只校准语气与断句，不作为本局证据，也不得当作本局身份或行动依据）：' + examples.join(' ／ '),
  };
}

const RETRIEVAL_CONTEXT_MAX_LENGTH = 520;
const ORIGINAL_CASE_MIN_SCORE = 65;

function includesCharacter(characterIds: readonly CharacterId[], characterId: CharacterId): boolean {
  return characterIds.includes(characterId);
}

function countCharacterMatches(left: readonly CharacterId[], right: readonly CharacterId[]): number {
  return left.filter((characterId) => right.includes(characterId)).length;
}

function countEventMatches(left: readonly TimelineEventKind[], right: readonly TimelineEventKind[]): number {
  return left.filter((eventKind) => right.includes(eventKind)).length;
}

function selectArgumentCard(query: RoleplayRetrievalQuery): RoleplayRetrievalCard | null {
  if (query.isPostGame) {
    return null;
  }
  const isSocialDecision = query.decisionKind === 'speech'
    || query.decisionKind === 'vote'
    || query.decisionKind === 'runoff'
    || query.decisionKind === 'tie-break';
  if (isSocialDecision && query.votesAgainstActor > 0) {
    return ARGUMENT_CARD_BY_ID.answerUnderPressure;
  }
  if (query.decisionKind === 'speech') {
    if (query.privateKnowledgeCount > 0) {
      return ARGUMENT_CARD_BY_ID.usePrivateKnowledge;
    }
    if (query.currentSpeechCount >= 2) {
      return ARGUMENT_CARD_BY_ID.identifyContradiction;
    }
    return ARGUMENT_CARD_BY_ID.proposeHypothesis;
  }
  if (query.decisionKind === 'vote') {
    return ARGUMENT_CARD_BY_ID.demandEvidence;
  }
  if (query.decisionKind === 'runoff') {
    return ARGUMENT_CARD_BY_ID.alternativeExplanation;
  }
  if (query.decisionKind === 'tie-break') {
    return ARGUMENT_CARD_BY_ID.reconstructTimeline;
  }
  if (query.decisionKind === 'wolf-suggestion') {
    return ARGUMENT_CARD_BY_ID.wolfHypothesis;
  }
  if (query.decisionKind === 'wolf-decision') {
    return ARGUMENT_CARD_BY_ID.wolfRisk;
  }
  return null;
}

function scoreOriginalCase(card: OriginalCaseLoreCard, query: RoleplayRetrievalQuery): number {
  let score = 0;
  if (includesCharacter(card.characterIds, query.actorCharacterId)) {
    score += 40;
  }
  if (query.actorSkillId !== null && card.skillIds.includes(query.actorSkillId)) {
    score += 35;
  }
  score += countCharacterMatches(card.characterIds, query.recentCharacterIds) * 18;
  score += countCharacterMatches(card.characterIds, query.focusedCharacterIds) * 12;
  score += countEventMatches(card.eventKinds, query.recentEventKinds) * 4;
  if (query.isPostGame) {
    score += 8;
  }
  return score;
}

function selectOriginalCase(query: RoleplayRetrievalQuery): OriginalCaseLoreCard | null {
  let selected: OriginalCaseLoreCard | null = null;
  let selectedScore = ORIGINAL_CASE_MIN_SCORE - 1;
  for (const card of ORIGINAL_CASE_LORE_CARDS) {
    const score = scoreOriginalCase(card, query);
    if (score > selectedScore) {
      selected = card;
      selectedScore = score;
    }
  }
  return selected;
}

function formatOriginalCase(card: OriginalCaseLoreCard): RoleplayRetrievalCard {
  return {
    id: `original-case.${card.id}`,
    category: 'original_case',
    content: `${card.title}：${card.summary} 这是已结束的原作旧时间线，只能帮助理解表达与技能主题，不得作为本局身份、投票或行动依据。`,
  };
}

/**
 * 按当前可见运行态选择最多一张行为卡和一张案件卡；顺序与评分固定，不调用随机数。
 */
export function selectRoleplayRetrievalCards(query: RoleplayRetrievalQuery): readonly RoleplayRetrievalCard[] {
  const selected: RoleplayRetrievalCard[] = [];
  const argumentCard = selectArgumentCard(query);
  if (argumentCard !== null) {
    selected.push(argumentCard);
  }
  const originalCase = selectOriginalCase(query);
  if (originalCase !== null) {
    selected.push(formatOriginalCase(originalCase));
  }
  selected.push(selectVoiceExamplesCard(query.actorCharacterId));

  const fitted: RoleplayRetrievalCard[] = [];
  let usedLength = 0;
  for (const card of selected) {
    const nextLength = usedLength + card.id.length + card.content.length;
    if (nextLength <= RETRIEVAL_CONTEXT_MAX_LENGTH) {
      fitted.push(card);
      usedLength = nextLength;
    }
  }
  return fitted;
}
