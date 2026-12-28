# Kirby's Dream Course / Kirby Bowl: Region differences

Part of the notes; see [kdc.md](kdc.md) for the codes, the other parts and the conventions (addresses are
`us/eu` then `jp`; ★ marks what was not in the saved prior art). The same comparison routine by routine is in
[The program, cart against cart](kdc_versions.md).

## Regional differences found on the way

- Pause menu: ★ Japan's one-player pause menu reads やっぱり つづける / コースセレクトに もどる / タイトルに もどる
  (continue after all / back to course select / back to title); the two-player one has ギブアップする, "give up",
  in the middle (all three seen in Mesen; see [Kirby Bowl's text in English](kdc_text.md)); the US cart shows CONTINUE / COURSE SELECT SCREEN / QUIT (`$83AFE4`, `$83B01B`). The US text is all capitals, the European mixed case.
- Staff roll data: the US and European carts add a SPECIAL THANKS page (JIM WORNELL, DAN OWSEN).
- Europe against US, beyond the header: the PAL/NTSC branch in the boot check (`$80813B`), re-timed scripts in bank
  `$83`, another wording on the copier warning, and ★ a camera speed limit raised from 4 to 5 (`$80BA75`, `$80BA7A`, `$80BAA4`,
  `$80BAA9`). `$80BA55` moves the camera (`$38AC`/`$38AE`, the scroll) toward its target by an eighth of the distance
  plus one, at most 4 pixels a frame on each axis; Europe allows 5. 5 at 50 Hz is close to 4 at 60 Hz, which is
  probably why (a guess). From the code.
- ★ **Every difference between the US and European carts**, from a byte comparison (only about 8.6 KB of the European
  cart is not somewhere in the US one; the rest is the same data moved, with its pointers):
  - **Header and boot:** region byte 1 to 2, checksum; the boot's PAL test (`$80813B`) is `BEQ` in one and `BNE` in the
    other, so each cart shows the "not designed for your Super Famicom" screen (`$868000`) on the other system. That
    one byte is why both protection checks' stored sums differ (`$81801A`, `$878039`).
  - **Re-timed for 50 Hz, music untouched:** the sound banks `$95`-`$97` are the same, so the game's own waits were
    shortened instead: the cleared-course waits (`$80F5E5`, `$80F642`, `$80F670`, `$80F6AA`: 30/60/60/16 become
    25/50/50/13, exactly 5/6); about 260 waits in the course-clear dances (`$83DFFE` on), where two loops of 12 steps of
    5 frames become steps of 4, 3, 4, 3 ... frames to stay on the beat (this is what pushes bank `$83` 507 bytes on, so
    the medal message `$83F985` is at `$83FB80`); the between-holes countdown (`$83C753`/`$83C78F`: 15 to 11, 90 to
    60); object scripts in bank `$84` (the star rides at the start and the end of a hole, their trails and the ability-card pictures: speeds x1.2, times x5/6) and bank `$85` (one "wait 0" dropped); the Dedede
    fight scripts (waits about x0.8); and the camera limit above. A few more are listed in
    [the program, cart against cart](kdc_versions.md).
  - **The copier warning** at `$848000` says "ACCORDING TO COPYRIGHT LAW." where the US one cites "18 USC 2319"
    (graphics US `$93CB31`, Europe `$90F4FC`, and its palette).
  - **Pause menu** case, as above.
  - ★ **The controller pictures have Kirby Bowl's coloured buttons.** They are the originals: the US cart was the one recoloured, to lavender, purple and
    teal, and Europe has Japan's colours again (US left, Europe right; run in Mesen with `tools/tests/eu_menus.lua` and `eu_demo.lua`; Japan compared as data):
    - **NAME ENTRY's controller:** ten tiles (`$74`-`$76`, `$7D`-`$80`, `$90`-`$92`) of the block at `$8AF2F9`, loaded by
      entry 4 of `$80CC81` from the members-list set-up (`$81ED48`), lose the small "Nintendo" lettering and the captions
      under SELECT/START; that is Europe's own. The eight colours at `$98F1E8` (BG palette 4) are lavender and purple in the US cart, and blue X, green Y,
      red A and yellow B in Europe, the same bytes as Japan's (`$98B5FC`).
    - **DEMO PLAY's controller** (object 6, drawn by `$849444`): the attribute bytes of its four button sprites
      (`$899247`-`$899251`) pick red A, yellow B and green Y where the US cart has teal; X is teal in both. Three dot tiles in its
      sprite graphics (loaded by `$80D278`, entry `$14` of `$80CE45`, from `$80F1C1`) match. The bytes and the tiles are Japan's (`$8B9883`, `$96DDEB`).

![NAME ENTRY's controller, US and Europe](img/eu_nameentry_pad.png)

![DEMO PLAY's controller, US and Europe; below, with A pressed](img/eu_demo_pad.png)
  - ★ **The course result card's count-up** (`$83CEE7`): each hole score on the RESULT card (`$83CE12`, after a cleared
    course) appears after the wait in the table's high byte. In the US cart that is 18 frames per hole (up to 126, then
    158 and TOTAL at 196); in the European cart it is 13 (up to 91, then 117 and 148). That was measured in Mesen
    (`tools/tests/eu_card.lua`). The last gaps keep their real time, but the per-hole step is shorter than 5/6 (15), so
    the European count-up runs about 13% faster.

![RESULT card at the same real time: 0.9 s, and about 2 s (US left)](img/eu_card.png)
  - ★ **The members-list stars scroll faster** (`$81EBB5`): the star background of MEMBERS LIST and NAME ENTRY steps
    1 pixel every 4th frame in the US cart (15 px/s) and every 2nd in Europe (25 px/s), measured in Mesen
    (`tools/tests/eu_scroll.lua`). The Japanese cart and the Switch Online dump step every 4th frame, as the US cart
    does. Keeping the speed would need a step every 3.3 frames, so this one is faster on purpose, or a rounding choice,
    not a match.
  - Nothing else (courses, music, other text) is in one cart only.
  - ★ **The ball itself was not re-timed:** its per-frame physics are the US numbers, so on the 50 Hz cart every shot
    takes 1.2 times as long in real time, while the waits, the dances and the Dedede fight were sped up. The scripts of the enemies, Gordos and Kracko on the
    holes are the US bytes too (`$84DD34`–`$84F9B0`, `$859126`–`$859399`, the same in both carts), so they are as slow as the ball. The newer tests were run on the European
    cart too (abilities, the practice codes, the physics and tomato codes, the medal messages, random numbers): all
    behave as on the US cart. The official no-life-lost-out-of-bounds code is the same byte but was not exercised.
- ★ **Every difference between Kirby Bowl and the US cart.** The game plays the same: all ten layers of every hole,
  the starting lives and tomatoes, the medal and ranking tables, the demo recordings (4,125 bytes) and every timing are
  the same. What differs is around play (`tools/jpdiff.py` for the bytes, `tools/codediff.py` for the code;
  `tools/tests/jd_screens.lua`, `jd_menus.lua`, `jd_hole.lua` in Mesen):
  - **The cart:** 10 Mbit against 8 Mbit; the data banks moved as whole blocks (Japan `$8C`–`$97` is US `$8A`–`$94`,
    sound `$99`–`$9B` is `$95`–`$97`, courses `$9C`–`$A5` are `$98`–`$9F`), and the code banks were rearranged (the
    members, save and ranking code of Japan's bank `$88` is in the US bank `$81`). RAM for the course, hole, lives,
    tomatoes and ball is 2 bytes higher in Japan. Object types 3–8 differ (Japan's title has more objects), and music
    tracks from `$84` on are one lower in the US cart.
  - **Title and attract:** the kana logo on a star field with Kirby popping out of the cup to BYOON, against the US logo
    on its checker panel; ©1994 against ©1994 1995. Japan's attract mode alternates the Japanese intro story with the
    demos; the US one plays demos only. OPENING DEMO (track `$83`) is Japan's only extra music.
  - **Sentences in Japanese, menus in English on both:** the pause menu (above), the DEMO PLAY captions (きほん ルール
    against Basic Rule) and the medal messages. Every other screen has the same layout and the same English text;
    the game's small logo (course intros, game over) and the pad colours of NAME ENTRY and DEMO PLAY differ.
  - **Two holes are stored differently but play the same:** 8-2 sits four columns further right in a grid of the same
    size, and 8-6 is the same 10 × 5 hole padded to 44 × 12 in Japan and 12 × 8 in the US. A shot traced on 8-2 every
    frame moved the same way on both carts, and the screenshots match pixel for pixel. ★ In the simulator 400 random shots on each of
    the two, and on their extra game versions, end alike on both layouts. Every other one-player hole is the same data, so Japan's courses are no harder or easier.
  - **Japan only:** the debug menu, map select and sound test, the VRAM viewer, the FLIGHT REC. recorder, the second
    course lookup, the spare course copies, the test courses, the old 2P enemy layouts and more stray object layers
    (slot 248 is Dedede's room with a layer too big for it; the others are in [Holes, objects and demos](kdc_play.md#-holes-objects-and-demos)). The US only has its title graphics and the US copier text.
  - ★ The block of pointers and records near DEMO PLAY's code (Japan `$87DF1C`, 3,676 bytes; US `$88D8EC`, 4,535 bytes)
    is the DEMO PLAY captions; the US one is longer only because English takes more bytes.

![Kirby Bowl and the US cart: title, and the title menu](img/jp_us_title.png)

![the one-player pause menu](img/jp_us_pause.png) ![a DEMO PLAY caption](img/jp_us_demo_caption.png)

![hole 8-2 on both carts: stored four columns apart, played the same](img/jp_us_hole82.png)

## Switch Online dumps

Both differ from the original carts only in 76 runs of palette data (`$98D4C8`–`$98E7FD` in the US cart; colours
only) and the header checksum.
