# Tiling · タイル

Each image shows the tool’s linked 1200 × 800 example at half size. The preview paints the background first, then renders the result with Paper. Only Hourglass and Phase Clock take a point. All other tools run without pointer input.

各画像はリンク先の作例を半分の大きさで表示したものです。背景色はプレビュー専用です。「砂時計」と「位相時計」ではクリックした位置を使います。ほかの道具はポインター操作なしで描けます。

To leave space for text, confirm its layer ID in `refs.avoid`. Adjust `gap` from 0 to 64 drawing units (default 12). The SDK cuts strokes around the box and omits fills whose bounds touch it. The sample calls have no exclusions.

文字の周りを空けるには、対象のレイヤー ID を `refs.avoid` に指定します。`gap` は 0〜64 で、初期値は 12 です。枠を横切る線は分割され、外接矩形が枠に重なる塗りは省かれます。作例には回避する枠がありません。

## Arc Switch · 曲がり角

![Three parallel arcs turn across a grid](samples/arc-switch.png)

[Example · 作例](../../categories/tiling/arc-switch/example.json) · `n = 12` (4–18) · seed 101

Change the seed to switch which pair of opposite corners carries the arcs. Increase `n` for smaller turns.

シードで円弧を置く対角の組が変わります。分割数を増やすと、曲がり角が小さくなります。

## Diagonal Press · 版の傾き

![Solid triangles paired with seven diagonal strokes](samples/diagonal-press.png)

[Example · 作例](../../categories/tiling/diagonal-press/example.json) · `n = 9` (3–13) · seed 104

Each tile pairs a solid triangle with seven fine lines. The seed rotates each tile in quarter turns within a fixed 1100-unit span.

三角形の塗りと斜線 7 本を一組にし、シードに応じて 90 度ずつ回転します。横幅は 1100 に固定されています。

## Hex Relay · 蜂の巣リレー

![Three paths cross each outlined hexagon](samples/hex-relay.png)

[Example · 作例](../../categories/tiling/hex-relay/example.json) · `r = 72` (36–120) · seed 105

Adjust the radius to change the cell size. The seed selects one of three axes for the routes through each cell.

半径で六角形の大きさを調整します。各区画を横切る経路の向きは、シードに応じて 3 通りに変わります。

## Hourglass · 砂時計

![Pairs of triangles turn around the central point](samples/hourglass.png)

[Example · 作例](../../categories/tiling/hourglass/example.json) · `n = 14` (5–20) · point (600, 400)

Move the point toward a corner. The direction from each waist to the point determines the angle and both triangle colors.

クリック位置を隅に移すと、くびれからその点への向きに合わせて、二つの三角形の角度と色が変わります。

## Knotted Tiles · 結び目のタイル

![A grid of open Lissajous strokes](samples/knotted-tiles.png)

[Example · 作例](../../categories/tiling/knotted-tiles/example.json) · `n = 6` (3–10)

Raise the column count to see more frequency pairs. Each stroke traces one period with 200 segments.

列数を増やすと、縦横の振動数の組み合わせが増えます。各曲線は 1 周を 200 本の線分で描きます。

## Op Blocks · 立体積み木

![Isometric cubes with solid and outlined faces](samples/op-blocks.png)

[Example · 作例](../../categories/tiling/op-blocks/example.json) · `r = 65` (34–115) · seed 102

Set the side length with `r`. The seed determines which rhombuses appear as outlines. Each face has an 80% chance of being filled.

一辺の長さを `r` で指定します。各面は 80% の確率で塗られ、シードを変えると輪郭だけの面が入れ替わります。

## Phase Clock · 位相時計

![Clock arcs with hands radiate from a common focus](samples/phase-clock.png)

[Example · 作例](../../categories/tiling/phase-clock/example.json) · `n = 15` (6–22) · point (600, 400)

Move the point to shift the wave. Clocks at equal distances share the same phase, with a hand marking the start of each arc.

クリック位置からの距離が等しい時計は同じ位相になります。針が円弧の始まりを示し、点を動かすと波の中心が移ります。

## Rattan · 籐の格子

![Five-strip bundles alternate between horizontal and vertical](samples/rattan.png)

[Example · 作例](../../categories/tiling/rattan/example.json) · `s = 75` (55–131)

Decrease the weave width to fit more bundles. Each has five strips, with the center strip in the third ink.

目の幅を小さくすると、より多くの束が並びます。5 本の帯のうち、中央の 1 本には 3 番目の色を使います。

## Stairs · 階段の反転

![Nested right angles rotate between adjacent tiles](samples/stairs.png)

[Example · 作例](../../categories/tiling/stairs/example.json) · `n = 8` (4–12) · seed 109

The seed rotates each set of ten right angles. Try a new seed at the same column count to change the step directions while keeping the color layout.

各区画には 10 個の直角が重なります。列数を保ったままシードを変えると、色の配置を変えずに階段の向きが変わります。

## Wave Fan · 青海波の扇

![Staggered rows of concentric semicircles](samples/wave-fan.png)

[Example · 作例](../../categories/tiling/wave-fan/example.json) · `r = 88` (49–145)

Each fan contains seven semicircles. The radius sets the row spacing and offsets alternating rows by half a fan.

一つの扇は 7 本の半円でできています。半径が行間を決め、1 行おきに扇の幅の半分だけ横にずれます。
