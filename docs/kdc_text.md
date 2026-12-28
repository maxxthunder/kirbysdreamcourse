# Kirby's Dream Course / Kirby Bowl: Kirby Bowl's text in English

Part of the notes; see [kdc.md](kdc.md) for the codes, the other parts and the conventions (addresses are
`us/eu` then `jp`; ★ marks what was not in the saved prior art).

## ★ Kirby Bowl's text in English

Every sentence Kirby Bowl puts on screen in Japanese, and the Japanese text left in it that nothing shows, translated, with
the US wording where the US cart has the same screen. Menus, the members list, name entry, the course map, score cards,
the debug menu and the staff roll are in English on both carts. The reachable screens were all seen in Mesen on both
carts (`tools/tests/tx_intro.lua`, `tx_screens.lua`); ★ the medal messages and the long draft were shown too
(`tools/tests/md_medal.lua`).

**How the text is stored.** One byte per character, `$FE` a new line, `$FF` the end. The font is the packed block
`$93886C` (192 two-colour tiles; code n draws tile n): `$01`–`$3A` are ASCII less `$20`, `$3B`–`$3F` the only kanji
(字 左 右 上 下; 十字 is written +字), `$40`–`$45` ▶ 。「」、・, `$46`–`$50` ヲ, small katakana and ー, `$51`–`$7D` katakana,
`$7E`/`$7F` the voicing marks as separate bytes, `$86`–`$8F` を and small hiragana, `$91`–`$BD` hiragana.
`python tools/tx_text.py ADDR` decodes a string; `python tools/tx_text.py scan` lists every run in the ROM that reads as
Japanese text (it finds nothing beyond what is below).

### The intro story (attract mode, Japan only)

Between the title and the demos when the title is left alone (page list `$898082`). Already translated in the saved prior
art; here line by line with addresses.

| Page | Address | Japanese | English |
|---|---|---|---|
| 1 | `$89D54E` | ちいさなほしの ちいさなくに / ここは へいわな「プププランド」 | A little country on a little star. This is the peaceful "Dream Land". |
| 2 | `$89D57D` | きょうも カービィは のんびり のんびり / へいわなひびを おくっています | Today, as always, Kirby is taking it easy, spending his days in peace. |
| 3 | `$89D5AD` | そんな あるひの ある よるのこと | Then, one night on one such day... |
| 4 | `$89D5C3` | 「こんやも ほしたちを ながめながら / すてきなゆめを みようかな」 | "Maybe tonight I'll gaze at the stars again and have a lovely dream." |
| 5 | `$89D5F0` | 「おやっ？」/ なんだか ようすが へんです | "Huh?" Something seems wrong. |
| 6 | `$89D618` | いつもなら たくさんの ほしたちが / きらきら かがやいて いるのですが | Usually lots of stars are twinkling brightly, but... |
| 7 | `$89D647` | こんやは ほしが たったひとつしか / でていないのです | ...tonight there is only one single star out. |
| 8 | `$89D670` | そのときから とてもさびしい よるが / なんにちも つづきました | From then on, very lonely nights went on for days and days. |
| 9 | `$89D69D` | カービィは いなくなった ほしたちのことが / しんぱいで こんやも よぞらを みています | Worried about the missing stars, Kirby is watching the night sky again tonight. |
| 10 | `$89D6D1` | 「あっ！？」/ そのときです | "Ah!?" Just then... |
| 11 | `$89D6F3` | 「ウシシシ まだひとつ のこっていたぞ」 | "Heh heh heh! There was still one left!" |
| 12 | `$89D70D` | あの「デデデだいおう」が さいごのほしを / さらっていくところを みつけました | He caught none other than King Dedede carrying off the last star. |
| 13 | `$89D740` | 「プププランド」の よぞらに / きれいなほしたちを とりもどすため | To bring the beautiful stars back to the night sky of Dream Land, |
| 14 | `$89D771` | カービィは「デデデだいおう」の あとを / おいかけるのです | Kirby sets off after King Dedede. |
| 15 | `$89D7A0` | めざすは てんくうにうかぶ だいおうの しろ / がんばれカービィ！ | His goal: the king's castle floating in the sky. Go for it, Kirby! |

The spare lines at `$89D7D1` (no pointer) are the same 80 bytes as `$89D781`: the end of page 14 from the voicing mark of
the third デ, page 15 and an empty page.

![the fifteen intro pages](img/jp_intro_pages.png)

### ★ DEMO PLAY captions

Each of the twenty demos has a title and captions in the table at `$87DF1C` (US `$88D8EC`; read by object type 8,
`$8394C5`, when a demo is picked): a long pointer per demo, a first wait (`$3C`, 60 frames), then pages, each with how
long it stays up and when the next one comes. Both carts have the same twenty lists, page counts and timings; only the
text differs, which is why the US block is longer (4,535 bytes against 3,676). B or Select closes a caption, A or B cuts
it short. The European block is the US one, byte for byte: the captions were not re-timed for 50 Hz.

| Demo | Japan | Japanese | English | US | Note |
|---|---|---|---|---|---|
| 1 | `$87E042` | きほん ルール | Basic rules | Basic Rule | |
| | `$87E059` | Aボタンを おすと ショットパネルが でるよ / Bボタンを おすと キャンセルできるよ | Press the A Button and the shot panel comes up. Press the B Button to cancel. | Press the A Button to make the Shot Panel appear. To cancel, press B. | |
| | `$87E095` | ショットパネルで Aボタンを おすと / パワーゲージが うごきだすよ | Press A on the shot panel and the power gauge starts to move. | To start the power meter moving, press A. | |
| | `$87E0D0` | うごいたら Aボタンで つよさを けっていしよう / 上にいくほど つよくなるよ | Once it moves, set the strength with A. The higher it goes, the stronger. | When the meter is moving, press A to select the hit strength. The hit will be stronger with more power. | |
| | `$87E108` | マップにいる てきに あてていくと / さいごの てきが カップにかわるよ | Hit the enemies on the map one by one and the last enemy turns into the cup. | When all of the enemies, except the last one, have been hit, the last enemy will become a cup. | |
| | `$87E140` | カービィを カップに いれて / つぎのホールを めざそう | Put Kirby in the cup and head for the next hole. | Put Kirby in the cup and challenge the next hole. | |
| 2 | `$87E173` | スクロール と ガイド | Scroll and guide | Scroll and Guide | |
| | `$87E18E` | Yボタンを おしながら 十字ボタンを おすと / マップぜんたいを みることが できるよ | Hold Y and press the Control Pad to look over the whole map. | If you press the Control Pad, while holding the Y Button, you can see the entire map. | |
| | `$87E1CB` | 十字ボタンの 下を おすと / とおくまで わかる ロングガイドに なるよ | Press down for the long guide, which shows a long way ahead. | Press down on the Control Pad for a long guide. | US drops what the guide shows |
| | `$87E204` | 十字ボタンの 上を おすと / ちかくが わかる ショートガイドに なるよ | Press up for the short guide, which shows what is close by. | Press up on the Control Pad for a short guide. | the same |
| | `$87E23C` | ガイドの ながさを かえても / ショットの つよさは おなじだよ | Changing the guide's length doesn't change how strong the shot is. | The strength of the shot will not change even if you change the length of the guide. | |
| | `$87E272` | ねらう ばしょによって / ロングガイドと ショートガイドを つかいわけよう | Use the long or the short guide depending on where you aim. | The guide can really help, depending on the shot. | the advice to switch guides is gone |
| 3 | `$87E2AB` | フライ と ゴロ | Fly and grounder | Fly and Grounder | |
| | `$87E2C4` | 十字ボタンの 上で フライモード / 下で ゴロモードに きりかわるよ | Up on the Control Pad switches to fly mode, down to grounder mode. | To hit a fly shot, press up on the Control Pad. To hit a grounder, press down on the Control Pad. | |
| | `$87E2FC` | パワーゲージが ピンクの ときが さいだいショット / このとき ガイドのとおりに カービィが とぶよ | When the power gauge is pink it's a full-power shot; then Kirby flies just as the guide shows. | When the power meter is pink, you can make a super shot. Kirby will follow the guide. | |
| | `$87E341` | よわく ショットすると / ガイドよりも みじかく とぶよ | Hit it softly and Kirby flies shorter than the guide. | If Kirby is hit with a weak shot, he will not follow the guide. | "shorter" becomes "won't follow" |
| 4 | `$87E373` | ほうこう | Direction | Direction | |
| | `$87E388` | 十字ボタンの 左右で / ショットする ほうこうを きめよう | Pick the shot's direction with left and right on the Control Pad. | Press left/right on the Control Pad to select the direction of your shot. | |
| | `$87E3BA` | Lボタン Rボタンを おすと / 45ど たんいで ほうこうが かんたんに かわるよ | Press L or R and the direction changes easily in 45° steps. | Pressing L or R will change the hit direction by 45 degrees. | |
| 5 | `$87E3F4` | 左右スピン | Left/right spin | Left/Right Spin | |
| | `$87E40B` | ゴロの ときに / カービィを まげて ころがすことが できるよ | On a grounder you can make Kirby roll in a curve. | When hitting a grounder, you can make Kirby hook. | |
| | `$87E441` | Bボタンを おしていると / まげて ころがすための スピンパネルが でるよ | Hold B and the spin panel for curving comes up. | Hold the B Button and the Spin Panel will appear. Use the panel to make Kirby hook. | |
| | `$87E47C` | スピンパネルを だしたまま 十字ボタンの 左右で / まげたい ほうこうを きめよう | With the spin panel up, pick the way to curve with left and right. | When the Spin Panel is shown, select the way you want Kirby to curve by pressing left or right. | |
| | `$87E4B7` | さいだいショットを すると / カービィは ガイドの とおりに まがるよ | On a full-power shot Kirby curves just as the guide shows. | If you make a super shot, Kirby's curve will follow the guide. | |
| | `$87E4EE` | よわく ショットすると / カービィは ガイドより ちいさく まがるよ | On a soft shot Kirby curves less than the guide. | If you make a weak shot, Kirby will curve but he won't follow the guide. | as in demo 3 |
| 6 | `$87E525` | トップスピン と バックスピン | Top spin and back spin | Top Spin and Back Spin | |
| | `$87E544` | フライモードの ときには / トップスピンと バックスピンが かけられるよ | In fly mode you can put top spin or back spin on the shot. | When Kirby is flying, you can give him a top or back spin. | |
| | `$87E57D` | トップスピンは バウンドの あと まえに とぶよ / バックスピンは バウンドの あと てまえに もどるよ | Top spin jumps forward after the bounce; back spin comes back toward you. | Top spin flies forward after a bounce. Back spin flies backward after a bounce. | |
| | `$87E5C2` | スピンの せっていは / ショットパネルの たてに うごいている / マーカーで きめるよ | The spin is set with the marker moving up and down the shot panel. | If you select a fly shot, the Shot Panel will appear and the marker will move up and down. | US doesn't say the marker sets the spin |
| | `$87E60B` | まんなかが スピンなし / そこから 上や下に いくほど スピンは つよくなるよ | The middle is no spin; the further up or down from there, the stronger the spin. | Kirby won't spin if the marker is centered. | US drops the second half |
| | `$87E643` | スピンパネルでは / どんなふうに カービィが とぶかを / ちょうせつ できるよ | On the spin panel you can adjust how Kirby flies. | You can adjust how Kirby flies with the Spin Panel. | |
| | `$87E68E` | スピンを くみあわせて つかうと / おもしろい うごきの ショットが できるんだ | Combine spins and you can make shots that move in fun ways. | Using a combination of spins, you can make an interesting shot. | |
| 7 | `$87E6C8` | みずきりショット | Stone-skipping shot | Shot on the Water | |
| | `$87E6E1` | うまく ショットすると / みずの 上を はねることが できるよ | Hit it well and Kirby can skip across the water. | If you make a good shot, Kirby will bounce on the water. | |
| 8 | `$87E714` | がんばれボタン | The "hang in there" button | Go for it | |
| | `$87E72E` | カービィが うごいている ときに / タイミングよく Aボタンを おしてみよう / すこしだけ カービィが がんばるよ | While Kirby is moving, try pressing A at the right moment: Kirby will try a little harder. | While Kirby is moving, press the A Button. Press it at the right time and he'll get an extra boost. | |
| 9 | `$87E784` | ヤクモノ | Gimmicks (the pinball word for a board's moving parts) | Objects | |
| | `$87E79A` | カービィの うごきを へんかさせる / いろいろな ものが あるよ | There are all sorts of things that change the way Kirby moves. | There are a variety of objects on the course that can change Kirby's motion. | |
| 10 | `$87E7CD` | まとめ | Summing up | Finally... | |
| | `$87E7E2` | ここまで おぼえた 9つの きほんの わざで / どんどん マップを クリアしよう | With the nine basic moves you've learned, clear map after map. | Clear the maps one by one with the 9 basic skills which you have learned. | |
| 11 | `$87E81E` | ストーン のうりょく | Stone ability | Stone's Skill | |
| | `$87E837` | ゴロの ときに つかうと ピタッと とまれるよ / フライの ときに つかうと ピタッと とまって / ま下に おちるよ | Use it on a grounder and you stop dead. Use it on a fly shot and you stop dead and drop straight down. | If you use Stone, when you have a grounder, Kirby will stop suddenly. Be careful on the slopes! | US drops the fly-shot half |
| | `$87E885` | さかで つかうと ズルズル すべって おちて いくよ / さかで つかうときは きをつけよう | Use it on a slope and you slither down it. Take care using it on slopes. | If you use Stone when you are on the hill, Kirby will slip down the hill. Be careful! | |
| 12 | `$87E8C1` | パラソル のうりょく | Parasol ability | Parasol's Skill | |
| | `$87E8DB` | ゴロで つかうと ブレーキを かけることが できる / ストーンと ちがって ゆっくりと とまるので / はやめに つかおう | On a grounder it works as a brake. Unlike Stone it stops you slowly, so use it early. | If you use Parasol when you have a grounder, Kirby gradually slows down. Be sure to plan ahead! | US drops the comparison with Stone |
| | `$87E92F` | フライで ショットしたときや たかいところから / おりるときに くうちゅうで つかうと 十字ボタンの / 左右で そうさすることが できるよ | Use it in mid-air after a fly shot or coming down from a high place, and you can steer with left and right. | When you have a fly shot, use Parasol while coming down and control Kirby's path with the Control Pad. | |
| 13 | `$87E986` | バーニング のうりょく | Burning ability | Fireball's Skill | Burning is Fireball in the US |
| | `$87E9A1` | つかうと ひのたまに なって とんで いくよ / いきおいが つくから とおくまで いけるよ / OBを しないように きをつけて つかおう | Kirby turns into a fireball and flies off. It picks up speed, so you can go a long way. Take care not to go OB. | With Fireball, Kirby turns into a fire ball and gets a burst of speed. Be careful not to go OB! | |
| 14 | `$87E9F4` | ニードル のうりょく | Needle ability | Needle's Skill | |
| | `$87EA0E` | ゴロのときに つかうと そのばに はりついて / とまることが できるよ | Use it on a grounder and you stick to the spot and stop. | Needle, when you have a grounder, will make Kirby stick to the ground. | |
| | `$87EA44` | さかの とちゅうでも はりついて とまれるから / とってもべんり / しかも つぎの ショットは そのばしょから うてる | You can stick and stop even halfway up a slope, which is really handy. And the next shot is played from that spot. | He can also stop while rolling down a hill. You can hit the next shot from there! | |
| 15 | `$87EA96` | トルネード のうりょく | Tornado ability | Tornado's Skill | |
| | `$87EAB1` | 十字ボタンの 左右で / じゆうに ほうこうを かえることが できる | You can change direction freely with left and right. | As a tornado, you can change directions by pressing right/left on the Control Pad. | |
| 16 | `$87EAE8` | ホイール のうりょく | Wheel ability | Wheel's Skill | |
| | `$87EB01` | なにかに ぶつかるまで どこまでも はしるよ / さかみちも ビュンビュン はしれるし / バンカーの 上だって ラクラク | It runs on and on until it hits something. It zooms up slopes, and even bunkers are easy. | You can run anywhere until you bump into something. Even on hills! | US drops the bunkers |
| | `$87EB55` | なんと みずの 上も はしれて しまう | It can even run on water! | Kirby can walk on water! | |
| 17 | `$87EB73` | スパーク のうりょく | Spark ability | Spark's Skill | |
| | `$87EB8D` | スパークをつかうと クラッコと ウィスピーを / やっつけることが できるよ | With Spark you can beat Kracko and Whispy. | Using Spark, Kirby can beat Kracko and Whispy. | |
| 18 | `$87EBC5` | ハイジャンプ のうりょく | Hi-Jump ability | Hi-Jump's Skill | |
| | `$87EBE1` | いつもより もっとたかく ジャンプできるよ / ゴロのときに つかえば じゃまなヤツを こえられる | You can jump much higher than usual. On a grounder, it gets you over anyone in the way. | Kirby can jump higher than normal. When you have a grounder, Kirby can jump over obstacles. | |
| | `$87EC20` | フライのときに つかえば たかいところにも のれるよ / むりをして OBを しないように きをつけよう | On a fly shot, it gets you onto high places. Don't push it and go OB. | If you use Hi-Jump when you have a fly shot, Kirby can jump to higher areas. Watch out for OB! | |
| 19 | `$87EC5C` | フリーズ のうりょく | Freeze ability | Freeze's Skill | |
| | `$87EC76` | いつもより とおくまで すべって いくよ | You slide further than usual. | Kirby can skate! | |
| | `$87EC96` | みずを こおらせると / その上を すべることが できるよ | Freeze the water and you can slide over it. | When you freeze the water, you can skate on the ice. | |
| 20 | `$87ECC8` | UFO のうりょく | UFO ability | UFO's Skill | |
| | `$87ECE1` | 十字ボタンの 左右で そうさすることが できるよ / だけど エネルギーが なくなると おちちゃうよ / よりみちは ひかえめに しよう | You can steer with left and right. But when the energy runs out you drop, so keep the detours short. | Move the UFO with the Control Pad. If you run out of time, you'll fall! Be careful! | energy becomes time; the detour advice is gone |
| | `$87ED3A` | とんでいるときに Bボタンを おすと じゆうに / おりることが できるよ べんりだね | Press B while flying and you can get off whenever you like. Handy, isn't it? | Press the B Button while you are flying and you can get off any time. | |

![the twenty DEMO PLAY titles, Kirby Bowl left](img/jp_us_demo_titles.png)

### Pause menus

`$83AE27` (US `$83AFC8`) picks the text: the MAP SELECT one if `$EE09` is set, else one or two players.

| Game | Japan | Japanese | English | US |
|---|---|---|---|---|
| One player | `$83AE64` | やっぱり つづける / コースセレクトに もどる / タイトルに もどる | Keep going after all / Back to course select / Back to the title | `$83AFE4` CONTINUE / COURSE SELECT SCREEN / QUIT |
| Two players | `$83AE9E` | やっぱり つづける / ギブアップする / タイトルに もどる | Keep going after all / Give up / Back to the title | `$83B01B` CONTINUE / COURSE SELECT SCREEN / QUIT |
| From MAP SELECT | `$83AED5` | やっぱり つづける / もう いちど さいしょから / マップセレクトに もどる | Keep going after all / Once more from the start / Back to map select | `$83B052` CONTINUE / RESTART / COURSE SELECT SCREEN |

★ The 2P menu says outright that you give up; the US COURSE SELECT SCREEN hides that picking it ends the course as a
win for the other player, whichever of the two gives up (run; see [Scoring](kdc_play.md)).

![2P pause](img/jp_us_pause_2p.png) ![pause in a game from MAP SELECT](img/jp_us_pause_mapselect.png)

### Medal messages

At `$84F05E` (US `$83FADA`), after a cleared course once every course has the medal named. ★ All six were shown in Mesen
on both carts, and on the European cart, where they are the US wording with the medal check 507 bytes later (`$83FB80`)
(`tools/tests/md_medal.lua`: a real clear of course 1 with the medal test forced to each message,
`83F98B:80` and `83F990:A9 0i 00 80 50`, Japan `$84EF0F`/`$84EF14`); the lines break as stored and nothing overflows. Each
Japanese message runs おめでとう！ / すべての(エキストラ)コースで / …メダルを とった あなたには / すてきな プレゼントが
あります / タイトルに もどり メニューを みてください: "Congratulations! You who have won [a medal / silver or better /
gold] on every [extra] course get a lovely present. Go back to the title and look at the menu."

| Case | Japan | US |
|---|---|---|
| A medal on every course | `$84F086` | `$83FB02` Congratulations! You got a medal for all courses! Go to the Title Screen and look at the menu! |
| Silver or better on every course | `$84F102` | `$83FB72` Great job! You got a silver or gold medal for all courses. ... |
| Gold on every course | `$84F183` | `$83FBEB` Way to go! You got a gold medal for all courses. ... |
| A medal on every extra course | `$84F200` | `$83FC5A` Congratulations! You got a medal for all EXTRA courses! ... |
| Silver or better, extra | `$84F27F` | `$83FCD0` Great job! ... silver or gold medal for all EXTRA courses! ... |
| Gold, extra | `$84F303` | `$83FD4F` Way to go! You got a gold medal for all EXTRA courses! ... |

★ The Japanese messages all say congratulations and promise "a lovely present"; the US ones vary the opener and drop the
present.

### ★ The draft medal messages (no pointer)

`$84F383`–`$84F4E5`, after the six in use: the ends of text rewritten in place.

| Address | Japanese | English |
|---|---|---|
| `$84F383` | みてください | "...please take a look." (the end of a medal message) |
| `$84F38B` | カービィの たのしい ダンスが みれます。 | "...you can watch Kirby's fun dances." (the end of a lost message, presumably about DANCE SELECT) |
| `$84F3A7` | おめでとう！ / すべての コースで きんメダル いじょうを とった / あなたには プレゼントが あります。 / なんと MAP SELECTで / EXTRAも あそべるように なりました。 / タイトルに もどり メニューで せんたくすると / マップを セレクトして あそぶことが できます。 | Congratulations! You who have taken gold or better on every course get a present. Guess what: EXTRA can now be played in MAP SELECT too. Go back to the title and pick it on the menu, and you can select a map and play. |
| `$84F46D` on | | shorter and shorter copies of the end of that one |

The full draft has EXTRA played through MAP SELECT; the game as shipped gives it its own title entry, PLAY EXTRA COURSE.
★ Pointed to by the first message's entry (`84F05E:A7 84F05F:F3`), it shows whole in the same box: seven lines, one
row higher than the messages in use (three line feeds before it, not four), its long second line nearly reaching the
right edge.

![the six US medal messages](img/medal_msgs_us.png)

![the six Japanese medal messages, then the draft](img/medal_msgs_jp.png)

### ★ The "closed" notice

| Japanese (`$83BBEC`) | English |
|---|---|
| ただいま かいそうちゅうで / えいぎょういたして おりません。 / またの おこしを こころから / おまちもうし上げております。 | We are currently closed for refurbishment and not open for business. We sincerely look forward to your next visit. |

A shop-door notice, the title of a menu with no items (`$83B7D9`), right after the MAP SELECT menu (`$83B7C1`). With
the unlock codes and `83B790:D9`, MAP SELECT on the title shows it in the title's oval; A then goes on to the map select
and B back (`tools/tests/tx_screens.lua MODE="closed"`). Probably what MAP SELECT said before it was opened up.

![the closed notice](img/jp_closed_notice.png)

### The copier warning

The Japanese warning (drawn, packed graphics `$938000`) reads 警告 / ビデオゲームのコピーは法律で禁じられています。
詳しくは取扱説明書を参照して下さい。 "Warning: copying video games is prohibited by law. For details, see the instruction
booklet." Below it Kirby Bowl has the English block with "ACCORDING TO COPYRIGHT LAW.", the European wording; the US cart
has only English, citing 18 USC 2319. Reached by flipping the battery-RAM mirror test (`808128:D0`; US `808126:D0`).

![the copier warning](img/jp_us_copier.png)

### Japanese words in the debug sound test

The sound-test names (`$88E818`) are partly Japanese in Latin letters (readings are interpretations): MUON 無音 silence,
BYOON びよーん boing, DAMEDAME だめだめ no good, SAWAYAKA / NIGIYAKA refreshing / lively, SAIGO the last one, YUMEYUME
dreams, BOSS KITA / BOSS DETA here he comes / he's out, BUTUKARI a bump, DAMEDESUYO that's not allowed, HENSIN
transforming, KAITEN spin, HUKIDASI / HUKURAMI spitting out / puffing up, KB KOKE / OTUKARE / RAKKA / MUISIKI Kirby
trips / is tired / falls / is knocked out, KETTEI confirm, KINSI not allowed, KUMO cloud, MEDETAI happy occasion,
MOJIDERU text appears, MZ water, POWERSUKA power whiffs, TOBIMASU off we go, TOGE spikes, YARARE being hit. YAMAYAMA,
ISHIKAWA, DE TOBI and BKHT are not settled.
