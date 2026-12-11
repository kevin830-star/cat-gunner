# 学习游戏乐园

边玩边学中文和数学的网页小游戏合集，手机、平板、电脑都能玩，不用安装。

在线玩：https://kevin830-star.github.io/cat-gunner/

打开后是 **游戏大厅**：用动态卡片展示可以玩的游戏，点一下卡片就进入游戏；每个游戏里都有「返回游戏大厅」按钮。每个游戏的进度都会自动保存在这台设备上。

| 游戏 | 玩法 | 学习内容 | 文件夹 |
|---|---|---|---|
| 🐱 猫咪保卫战 | 俯视角射击、守护猫窝、武器合成、道具升级、头目战 | 中文（识字、偏旁、词语、成语、古诗、读音） | [`cat/`](cat/README.md) |
| 🐾 宠物学院大乱斗 | 收集宠物、回合制对战、属性克制、必杀技、升级 | 中文 + 数学（一到六年级） | `pets/` |
| 🚀 口算火箭 | 答题开火箭：星球闯关、60 秒冲刺、智能练习、火箭皮肤 | 12×12 以内乘法、除法的速度和准确度 | `math/` |
| 💥 Doodle Brawl! | 组建涂鸦军队、自动对战；可以打电脑或双人对战（英文界面） | 策略思考 | `brawl/` |

## 🐾 宠物学院大乱斗（第 3 版）

你是魔法学院的新生，收集魔法宠物，组成最多 3 只的小队，走过 5 个区域（🌳 新手草原 → 🌊 珊瑚海湾 → 🌋 火山工坊 → ⛈️ 雷鸣高原 → 🏰 星月城堡），打败每个区域的擂台主拿徽章，最后挑战院长，成为学院冠军！

- **答题出招**：每个技能都带一个科目（📖 中文 / 🔢 数学），选技能就要答一道题。
  - 答对：正常伤害；在倒计时的「暴击区」内答对：**暴击 ×1.5**；答错：威力减半，并显示正确答案和讲解（点「知道了」继续）。
  - 「难题」技能威力更大，题目也难一级。
  - 连续答对 3 题攒满 **必杀能量**，可以放全屏必杀技。
  - 对手出招时有时会出 **防御题**：答对伤害减半，答得快直接闪避。
- **属性克制**：🔥 火 → 🌿 草 → ⚡ 雷 → 💧 水 → 🔥 火；✨ 光、🌑 暗互相克制（克制 ×1.5，被克 ×0.7）。
- **队伍搭配**：同时带上擅长中文和擅长数学的宠物，全队攻击 +10%。
- **12 只原创宠物**：火尾喵、泡泡獭、叶叶兔（三选一做初始宠物）、电丸鼠、星星鹿、影子猫（在冒险中加入）；小火狐、圆圆鲸、蘑菇龟、静电羊、小天马、小蝙蝠（从宠物蛋里孵出来）。每只有 4 个技能和 1 个必杀技，「我的宠物」里有图鉴。
- **稀有度**：N / R / SR / SSR，稀有度越高基础属性越好。
- **🥚 孵蛋屋**：普通蛋 100 金币（N 60% · R 30% · SR 9% · SSR 1%），稀有蛋 300 金币（R 50% · SR 38% · SSR 12%）；答对 3 题把宠物从蛋里唤醒，有破壳光芒动画。第 3 关、第 6 关送普通蛋，草原擂台主送稀有蛋。
- **⭐ 升星**：用 2 只相同的宠物给它升 1 星（最高 5 星），每星属性 +10%。出战中的宠物不会被用掉。
- **✨ 进化**：10 级可以进化成第二形态（披上元素披风），20 级进化成终极形态（戴上皇冠、有光环）；进化前要通过「进化考验」（3 题答对 2 题）。进化后属性大幅提升，必杀技威力 +10。对手到了 10 级、20 级也会以进化形态出场。
- **⚒️ 装备工坊**：力量项圈（攻击）、守护披风（防御）、元气铃铛（生命），每只宠物各穿一件；两件相同等级的装备合成高一级（Lv.1 +6% … Lv.5 +33%）。打赢比赛有机会掉落装备。
- **成长**：打赢比赛、答对题都给经验和金币，宠物升级变强；道具商店卖回血药水、护盾泡泡、力量糖、复活羽毛、经验糖果。
- **星级**：每关按正确率评星（90% 以上 3 星，70% 以上 2 星）。
- **多个玩家**：每个孩子建一个自己的玩家，名字、头像、中文年级和数学年级可以分开设置（一到六年级），存档互不影响。
- **设置**：答题时间（宽松 30 秒 / 标准 20 秒 / 挑战 12 秒）、拼音、语音读题、音效。
- 题目由语音朗读（中文），可以按 🔊 再听一遍；电脑上可以用数字键 1-4 选答案。

### 题库

- **中文**：`shared/zh-bank.js`（与猫咪保卫战的题库相同）（看图选字、偏旁拼字、词语填空、成语填空、古诗填空、读音选择），按年级分级。
- **数学**：`pets/math.js` 按年级随机出题——一年级 20 以内加减；二年级两位数加减、乘法口诀、表内除法；三年级三位数加减、乘除、有余数的除法、周长；四年级两位数乘法、混合运算、简便运算、面积；五年级小数、解方程、分数、三角形面积；六年级分数运算、百分数、圆的面积、比例。每题都有讲解。

- **5 个区域、35 关**：每个区域 6 关 + 擂台主，对手从 Lv.2 到 Lv.30；打败擂台主解锁下一个区域。每个区域有自己的背景（海浪、火山、雷雨、星空）。
- **⚔️ 对战中心**
  - 🏆 **天梯赛**：和其他学院的学生比赛，赢 +25 分、输 −10 分；青铜 → 白银 → 黄金 → 钻石 → 冠军。每周一个赛季，赛季结束按段位发奖励（金币、宠物蛋）。
  - 👥 **双人对战**：家里两个孩子用同一台设备轮流出招，**各自答自己年级的题**；赢的人 +50 金币，输的人 +10 金币，答对的题都有金币和经验。
  - 👾 **错题怪兽**：所有答错的题会自动记进「错题本」；挑战错题怪兽时，出的就是以前答错的题，答对伤害 ×1.5 并把这道题从错题本里划掉，奖励翻倍。错题本可以随时查看（家长也可以看看孩子哪里容易错）。
- **📅 每日任务**：每天 3 个任务（答对 20 题、打出 5 次暴击、打赢 3 场……），全部完成再送一个宠物蛋。
- **📆 每日签到**：连续签到 7 天送稀有宠物蛋。

## 🚀 口算火箭

专门练 **12×12 以内的乘法和除法**，目标是又快又准（适合 8-10 岁）。

- **用数字键盘输入答案**（不是选择题），真正练「想出答案」；位数够了自动提交，节省时间。电脑上可以直接用键盘。
- **⚡ 秒答**：3 秒内答对算「秒答」，有特效和双倍金币，题目下面有 3 秒倒计时条。
- **答错不怕**：马上显示完整算式并读出来（比如「7 乘 8 等于 56」），这道题 3 题以后会再出一次。
- **🪐 星球闯关**：6 个星球（×2/5/10 → ×3/4 → ×6/7 → ×8/9 → ×11/12 → 全部混合），每个星球 3 关：乘法、除法、混合挑战（含「7 × ? = 56」求因数）。每关 20 题，按正确率和平均用时评 1-3 星：
  - 3 星：正确率 95% 以上，平均 3 秒内；2 星：85% 以上，平均 5 秒内；1 星：60% 以上（拿到 1 星开下一关）。
- **⏱️ 60 秒冲刺**：60 秒能答对多少题？连对越多分数加成越高，记录个人最高分。
- **🧠 智能练习**：记录 78 组乘法（7×8 和 8×7 算一组）每一组的对错和用时，专挑不熟、很久没练的题。
- **📊 乘法表掌握图**：12×12 彩色格子，一眼看出哪些已经「秒答」（绿）、会了（黄）、还要加油（红）、没练过（灰）；点格子看这组题的记录。家长也可以用来了解孩子的情况。
- **🚀 火箭机库**：用金币解锁 8 种火箭（海洋蓝、熊猫号、西瓜号、猫咪号、彩虹号、黄金号、星河号）。
- 每个孩子一个玩家，进度分开保存；如果「宠物学院」里已经有玩家，可以一键用同样的名字创建。

## 💥 Doodle Brawl!（英文界面）

An original army-building auto-battler drawn like a homemade kid comic (wobbly marker lines on notebook paper, comic panels, "POW! BONK! KA-BLAM!").

- **1 or 2 players:** play a bot (Easy / Normal / Hard) or a friend on the same device (pass-the-device screens keep armies secret).
- **3 hearts each.** Each round both players secretly build, then the armies auto-brawl. The loser loses **exactly 1 heart** (a tie costs nobody a heart). Lose all 3 and you're out.
- **3 actions per round:** recruit a squad from the shop, upgrade a squad (★ → ★★ → ★★★ unlocks its super power), play a one-battle tactic card, or scout the enemy.
- **Brawlers come in squads:** small, weak ones (tier 1) come in groups of **10**, bigger ones (tier 2) in **5**, and the biggest, strongest ones (tier 3) in **3**. A squad takes one army slot; its total strength is shared by its members, so area attacks (laser, eggs, splats, chain zaps) are great against swarms. **Every brawler has its own HP**: when one runs out only that brawler falls, and the rest of its squad keeps fighting. In battle each squad shows one HP bar with how many brawlers are still standing. Rerolling the shop (once) and moving critters are free. The loser of the last round gets +1 comeback action.
- **Army grows** by one squad slot per round (3 → 7 squads, up to 70 brawlers). Front row gets hit first; flyers fly over to hit the back row. Melee beats Ranged, Ranged beats Flyers, Flyers beat Melee.
- **19 brawlers in 5 families** (🦖 Dino Dudes, 🤖 Robo Rumble, 🟢 Goo Gang, 🐔 Flock Force, 👻 Spooky Squad), 3 tiers; 2–3 squads of a family give a bonus. New: Drill Bot, Sticky Slime, Boo Buddy, Ptero Pal, Goose Guard, Mummy Wrap, Count Fangs.
- **20 random commanders** (one dealt to each player every game), e.g. General Pickles, Professor Noodle, Granny Thunder, Baron Von Bounce, Sir Snooze, Captain Confetti, Chef Waffles, Madame Mystery, Lady Lightning, DJ Disco.
- Games are saved automatically and can be continued.
- Files: `data.js` (units, commanders, tactics, rules), `engine.js` (battle simulation + bots), `art.js` (doodle drawing), `game.js` (screens).

## 文件结构

```
index.html, lobby.css, lobby.js   游戏大厅
math/                             口算火箭（index.html、style.css、game.js）
brawl/                            Doodle Brawl!（data.js、engine.js、art.js、game.js）
shared/zh-bank.js                 中文题库（宠物学院用，和 cat/data.js 里的题库相同）
shared/sound.js                   合成音效（宠物学院用）
cat/                              猫咪保卫战（完整独立：自己的 data.js、sound.js，预生成语音 voices/，
                                  以及 AI Studio 的 server.js / package.json，在 cat/ 里运行 npm start）
pets/                             宠物学院大乱斗
  data.js   宠物、技能、道具、关卡
  math.js   数学出题
  quiz.js   出题（中文 + 数学）
  art.js    宠物造型（代码绘制）
  game.js   界面与对战
  grow.js   我的宠物 / 图鉴、孵蛋、升星、进化、装备
  arena.js  对战中心（天梯、双人对战、错题怪兽）、每日任务、签到
```
