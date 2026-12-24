# Google Flow üretim şablonları

Kare kadrajı, sabit ortografik kamerayı ve merkeze göre değişmeyen karakter ölçeğini koruyun. Yürüyüşte ileri yön yukarıdır. Oyun yönü kendisi döndürür. Baş ve son kareleri döngüde karşılaştırın. Sekiz kareyi tam olarak seçmek için araçta `--frames 8` kullanın.

## Yürüyüş

Strict 90-degree top-down orthographic 2D game sprite view, locked static camera, zero camera movement, no zoom, no tilt. A single [CREATURE DESCRIPTION] centered in the frame, walking in place in a smooth seamless 8-frame loop facing strictly upwards. High-detail hand-painted dark fantasy game art style, crisp silhouette, subtle rim lighting, isolated on a pure flat solid bright green chroma-key background (#00FF00), no floor shadows, no environmental props, no particles outside the body. Keep the character scale and pivot fixed. Do not crop feet or weapons.

| Yuva | Önerilen tanım |
|---|---|
| swarm | small obsidian scarab with hooked legs, glowing crimson eyes and chipped lavender armor |
| tank | heavy basalt juggernaut with brass pauldrons and broad spiked shield plates |
| ranged | hooded ember seer holding a curved golden bow with an amber core |
| boss | colossal crowned magma beetle with layered bronze armor and six glowing fissures |

## Kule şarjı

Strict overhead orthographic view. A single floating faceted violet crystal encircled by engraved gold bands, facing straight upwards, centered on pure bright green (#00FF00). A rapid energy charge travels from the crystal base to its tip, then fades back to the initial frame. Locked camera, fixed size, no ground or shadows, no lettering, no background effects.

## Ölüm

Strict orthographic overhead sprite animation. One [CREATURE DESCRIPTION] on pure chroma green (#00FF00), centered. Its armor fractures into compact angular fragments before vanishing entirely. No shadows, no floor, no zoom, static camera, no fragments crossing the frame boundaries.

## Obsidyen şok dalgası

Strict 90-degree top-down orthographic 2D game VFX sprite animation, locked static camera. A circular arcane energy shockwave expanding outward from the exact center and dissipating cleanly before touching the edges of the frame. Crisp glowing cyan and gold runes, smooth fluid 60fps hand-drawn anime VFX quality, isolated on a pure pitch-black background (#000000), centered composition, no camera shake.

## Ortak, renklendirilebilir VFX

Strict 90-degree top-down orthographic 2D game VFX animation. One circular burst of magical energy expanding symmetrically from the exact center. Pure white and grayscale luminous energy only. Hand-drawn anime VFX, crisp shards and soft glowing edges, complete clean dissipation. Pure solid black background (#000000), locked camera, no floor, no shadows or text. Keep the entire effect within the frame.

Ortak efektlerde `--mode additive --neutral` kullanın. Tema için özel üretilmiş renkli parlamada `--neutral` seçeneğini çıkarın.

## Kuleye özel askerler

Oyundaki askerler Aralık 2026'da bu kalıpla üretildi. Kadim Orman ve Kanlı Ay Google Flow'dan (Nano Banana 3, 16:9, 2k, düşünme düzeyi Yüksek), diğer yedi tema Figma'nın görsel üretiminden (`gpt-image-2.5-sunburst`, 16:9) geldi. İkincisinde kalıbın zemin cümlesi yerine `Fully transparent background.` yazıldı; paketleyici saydam görseli de düz renk zeminliyi de kabul eder. Tek görselde üst satır seri birlik, alt satır ağır birliktir; dörder kare. Kalıptaki `[SERİ]` ve `[AĞIR]` yerine tablodaki tanımı yazın. "CAMERA" bölümünü kısaltmayın: onsuz model askeri arkadan çiziyor ve sahada dönünce yatmış gibi duruyor. Orman temasında çizim yeşil olduğu için zemin `magenta (#FF00FF)` olmalı.

Görseli `docs/soldiers/<tema>` adıyla (png, jpg veya webp) kaydedin, proje kökünde `python tools/pack_soldiers.py <tema>`, ardından `python tools/make_webp.py` ve `npm run build` çalıştırın.

Top-down shooter game sprite sheet, 8 sprites in a strict grid of 4 columns and 2 rows, no grid lines. CAMERA: a drone hovering directly above the characters, looking straight down at the floor, pure bird's-eye plan view. The round crown of the head sits in the CENTER of each sprite, the shoulders spread left and right of it, the arms and weapon reach toward the TOP edge of the image, the cape trails toward the bottom edge. The body is strongly foreshortened: no standing figure, no torso height, no waist, no full legs, only boot tips peek out. Not a back view, not three-quarter, not isometric. Top row: [SERİ], four frames of a walk cycle (left boot tip ahead, neutral, right boot tip ahead, neutral). Bottom row: [AĞIR], four frames of a walk cycle with alternating sides. Same design, scale and position within each row, each sprite centered in its cell, filling about 75% of it, never touching a neighbour. Hand-painted dark fantasy game art, rich detail, crisp silhouette, strong rim light. Pure flat solid bright green (#00FF00) background. No shadows, no ground, no text, no loose particles.

| Tema | Seri birlik | Ağır birlik |
|---|---|---|
| Obsidyen Büyü (`obsidian_arcane`) | Rün okçusu: one hooded rune archer, black obsidian plate, gold trim, violet cape, aiming a glowing violet crystal bow toward the top edge | Taş golem: one massive stone golem seen from above, wide shoulders of dark basalt slabs with gold bands and glowing violet rune cracks, two huge fists reaching toward the top edge |
| Neon Çekirdek (`neon_core`) | Lazerli dron: one sleek combat drone seen from above, black carbon hull, four round rotor pods with glowing cyan rings at the corners, one long cyan laser barrel aiming toward the top edge | Plazma tankı: one heavy hover tank seen from above, angular black armor plates, cyan and hot pink neon edge lights, a round turret in the center with a wide twin plasma cannon reaching toward the top edge |
| Gece Mürekkebi (`ancient_ink`) | Fırça ustası: one wandering ink painter-warrior in a wide round woven straw hat seen from above, layered charcoal robes, muted red sash, both hands holding a giant calligraphy brush like a spear toward the top edge | Mürekkep kaplanı: one large tiger seen from directly above, long body stretched vertically, head at the top, tail at the bottom, pale rice-paper fur with flowing black ink brush stripes and a crimson seal mark on its back |
| Cehennem Geçidi (`ember`) | Kor mızrakçısı: one infernal spearman, charred black iron armor with glowing ember seams, horned round helmet seen from above, burning orange cape, thrusting a long flaming spear toward the top edge | Lav canavarı: one hulking lava beast seen from above, wide shoulders of cracked black volcanic rock with bright molten orange fissures, two broad clawed arms reaching toward the top edge |
| Sonsuz Kış (`winter`) | Buz avcısı: one frost hunter, white fur hood and cloak, pale blue steel shoulder armor, aiming a large ice crystal crossbow toward the top edge | Mamut: one woolly war mammoth seen from directly above, broad shaggy frosted brown back stretched vertically with pale blue armor plates, head at the top with two long curved ivory tusks and a trunk reaching toward the top edge, ears spread to the sides, small tail at the bottom |
| Kadim Orman (`grove`) | Elf okçu: one elven ranger, long golden hair and pointed ears seen from above, deep green leaf cloak, brown leather and gold shoulder armor, drawing a living wood bow toward the top edge | Yürüyen ağaç: one walking treant seen from above, round mossy green leaf crown in the center, wide gnarled bark shoulders, two thick branch arms with wooden claws reaching toward the top edge, warm amber glowing knots |
| Kozmik Boşluk (`cosmos`) | Yıldız gözcüsü: one star sentinel, deep indigo armor with silver trim, smooth round helmet, cape showing a glowing starfield, aiming a slender violet energy rifle toward the top edge | Meteor taşıyıcı: one heavy cosmic colossus seen from above, wide dark violet armored shoulders with cyan energy cores, two massive arms reaching toward the top edge and holding a glowing cracked orange meteor between the hands |
| Buhar Çağı (`brass`) | Muhafız: one steampunk guard, polished brass round helmet and shoulder armor, teal cape, aiming a large brass crossbow with gears toward the top edge | Tank: one compact steampunk tank seen from above, riveted brass and teal armor plates, two dark tracks along the left and right sides, round riveted turret in the center, one thick brass cannon barrel reaching toward the top edge, small steam pipes at the back |
| Kanlı Ay (`moon`) | Yarasa avcısı: one vampire hunter, wide brimmed black hat seen from above, black leather coat with crimson lining spread like bat wings, silver shoulder armor, aiming twin silver crossbows toward the top edge | Kurt adam: one huge werewolf seen from above, dark grey fur, wolf ears and snout pointing to the top edge, very wide furry shoulders with torn black armor straps and crimson runes, two clawed arms with long silver claws reaching toward the top edge, tail at the bottom |
