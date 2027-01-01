// Original workshop designs. All measurements are mm at an inside diameter of 17.35.
// Names describe colour and shape, never an offer of a particular gemstone.
const sterling = (style, width, thickness, profile = 'round', finish = 'polished', details = {}) => ({
  metal: 'silver', karat: 18, diameter: 17.35, style, width, thickness, profile, finish, turn: 0, ...details
})
const stone = (shape, color, width, length = width, options = {}) => ({ shape, color, width, length, ...options })
const pair = (width, color = '#ebeff6', mount = 'claw', shape = 'round', length = width) =>
  ['left', 'right'].map(side => stone(shape, color, width, length, { side, mount }))
const palette = {
  blue: '#2351b0', green: '#14785a', violet: '#7547a4', ocean: '#15849b', garnet: '#912139', honey: '#e7a135',
  peach: '#ef9372', rose: '#d44479', leaf: '#8aa441', ice: '#9ad6eb', plum: '#83396a', mist: '#c4d7ed',
  ink: '#2a367e', smoke: '#81644c', lagoon: '#117771', clear: '#ebeff6', lilac: '#b08bd2', amber: '#cd6327'
}
const p = palette
const special = 'Ask for a quote for the setting.'
const accents = 'Extra stones and settings need a separate quote.'
const bands = [
  ['First Light', 'A softly rounded band with a bright mirror finish.', sterling('classic', 2.6, 1.55)],
  ['Low Tide', 'A satin ribbon curves down one side and rises on the other.', sterling('wave', 2.35, 1.5, 'flat', 'satin', { sweep: 1.5 })],
  ['Rain on Sand', 'Small hammer marks catch the light across a flat band.', sterling('classic', 3.15, 1.3, 'flat', 'hammered')],
  ['Palm Tip', 'Two rounded shoulders meet in a polished V.', sterling('chevron', 2.1, 1.5)],
  ['Salt Line', 'A crisp central edge divides two brushed silver faces.', sterling('classic', 2.95, 1.4, 'knife', 'brushed')],
  ['Moonrise', 'A slim band swells into a low, polished dome.', sterling('dome', 1.75, 1.25)],
  ['Sandbar', 'A broad satin face narrows gently towards the palm.', sterling('classic', 2.35, 1.4, 'flat', 'satin', { flare: 1.6 })],
  ['Sea Breeze', 'A gentle S curve runs through a slender round band.', sterling('wave', 1.85, 1.6, 'round', 'polished', { sweep: -1.45 })],
  ['Shell Ridge', 'A raised crest follows the full circle of the ring.', sterling('ridge', 2.25, 1.3, 'knife')],
  ['Pearl Strand', 'A fine, smooth band with a softly frosted surface.', sterling('classic', 1.85, 1.75, 'round', 'satin')],
  ['Harbour', 'A broad, polished strip of silver with straight sides.', sterling('classic', 3.2, 1.3, 'flat')],
  ['Wild Grass', 'A brushed band tapers to a narrow waist at the front.', sterling('taper', 3.25, 1.4, 'round', 'brushed')],
  ['Sun Shower', 'A fine rounded band scatters light from tiny hammered facets.', sterling('classic', 2.15, 1.65, 'round', 'hammered')],
  ['Wishbone', 'A narrow satin ridge traces a pointed arch.', sterling('chevron', 2.5, 1.25, 'knife', 'satin', { flare: 0.78 })],
  ['Foam', 'A wider hammered crest sits slightly to one side.', sterling('classic', 2.35, 1.35, 'flat', 'hammered', { outline: [1, 1, 1.12, 1.42, 1.56, 1.32, 1.07, 1, 1] })],
  ['Canal Bend', 'A flat, polished band takes a long curve across the finger.', sterling('wave', 2.75, 1.35, 'flat', 'polished', { sweep: 1.6 })],
  ['Quiet Shore', 'Fine brush lines follow a broad band with rounded edges.', sterling('classic', 3.1, 1.32, 'round', 'brushed')],
  ['Reed', 'A polished edge narrows between two wider shoulders.', sterling('taper', 3, 1.45, 'knife')],
  ['River Pebble', 'Softly rounded silver widens into a smooth oval face.', sterling('classic', 1.95, 1.5, 'round', 'polished', { outline: [1, 1, 1.08, 1.54, 1.96, 1.54, 1.08, 1, 1] })],
  ['High Water', 'A shallow curve brings a hammered silver ribbon to the front.', sterling('wave', 2.55, 1.4, 'round', 'hammered', { sweep: -1.25, flare: 1.25 })]
]
const singles = [
  ['Negombo Blue', 'A smooth silver rim follows the outline of a deep blue oval.', sterling('taper', 3, 1.65), 'Blue oval', stone('oval', p.blue, 5, 6.5), 0],
  ['Roselle', 'A pink pear sits point up between polished shoulders.', sterling('classic', 2.25, 1.65), 'Pink pear', stone('pear', p.rose, 4.8, 7), 1],
  ['Tea Garden', 'A green step cut contrasts with the soft sheen of a satin band.', sterling('classic', 2.95, 1.7, 'flat', 'satin'), 'Green emerald cut', stone('emerald', p.green, 4.5, 6), 0],
  ['Honey Drop', 'An open basket lifts a golden round stone above the band.', sterling('classic', 2.15, 1.6), 'Golden round', stone('round', p.honey, 5.5), 1, 'solitaire'],
  ['Lagoon Leaf', 'A long blue-green marquise spans a wave of silver.', sterling('wave', 2.4, 1.6, 'round', 'polished', { sweep: 1.35 }), 'Teal marquise', stone('marquise', p.lagoon, 3.8, 7.5), 0],
  ['Mulberry', 'Fine claws frame a wine-red cushion on a brushed band.', sterling('classic', 3, 1.65, 'round', 'brushed'), 'Red cushion', stone('cushion', p.garnet, 5.5, 6), 1],
  ['Cloud Pool', 'A rounded pale blue cabochon sits inside a polished rim.', sterling('classic', 2.75, 1.65, 'round', 'polished', { flare: 1.3 }), 'Pale blue cabochon', stone('oval', p.mist, 5, 6, { dome: true }), 0],
  ['Orchid Stem', 'An oval stone sits lengthwise along a slender silver band.', sterling('classic', 2.4, 1.5, 'round', 'polished', { turn: 90 }), 'Violet oval', stone('oval', p.violet, 4.5, 7), 0],
  ['Apricot', 'A peach round stone brings warmth to a hammered band.', sterling('classic', 2.85, 1.55, 'flat', 'hammered'), 'Peach round', stone('round', p.peach, 4.5), 0],
  ['North Point', 'A triangular stone sets off a crisp ridge of polished silver.', sterling('classic', 2.9, 1.7, 'knife'), 'Blue trillion', stone('trillion', p.ink, 5.8, 5.8), 1],
  ['Lily Pad', 'Two slim silver arcs frame a fresh green oval.', sterling('classic', 2.55, 1.65), 'Lime oval', stone('oval', p.leaf, 5, 7), 0, 'half', special],
  ['Hibiscus', 'A vivid pink round sits at the bend of a rippling band.', sterling('flow', 2.45, 1.65, 'round', 'polished', { liquid: 0.48 }), 'Pink round', stone('round', p.rose, 5), 1],
  ['Jetty', 'A narrow rectangular stone lies across a flat satin band.', sterling('classic', 3.3, 1.65, 'flat', 'satin', { turn: 90 }), 'Ice blue baguette', stone('baguette', p.ice, 3.5, 6.5), 0],
  ['Cinnamon Bark', 'A warm brown hexagon meets brushed silver shoulders.', sterling('taper', 3.5, 1.65, 'flat', 'brushed'), 'Brown hexagon', stone('hexagon', p.smoke, 5.3, 6), 0],
  ['Frangipani', 'Six slender tips surround a pale lilac stone.', sterling('taper', 2.75, 1.55), 'Lilac round', stone('round', p.lilac, 5.5), 1, 'six', special],
  ['Monsoon', 'A blue pear sits at the crest of a tapered band.', sterling('taper', 2.6, 1.6, 'round', 'polished', { sweep: 1 }), 'Sea blue pear', stone('pear', p.ocean, 5, 7.5), 0],
  ['Sugar Cube', 'A pale square stone rests above a crisp, flat band.', sterling('classic', 3.25, 1.65, 'flat'), 'Clear princess cut', stone('princess', p.clear, 5), 1],
  ['Firefly', 'A tiny orange stone sits level with a broad satin surface.', sterling('classic', 3.5, 1.95, 'flat', 'satin'), 'Orange round', stone('round', p.amber, 2.15), 0, 'flush', special],
  ['Rose Apple', 'A curved silver rim follows the lobes and point of a pink heart.', sterling('classic', 2.35, 1.6), 'Pink heart', stone('heart', p.rose, 5.8, 5.8), 0],
  ['Kingfisher', 'A bright blue oval turns slightly across a sinuous band.', sterling('wave', 2.6, 1.55, 'round', 'polished', { sweep: -1.35 }), 'Blue oval', stone('oval', p.ocean, 4.8, 7.2, { angle: 28 }), 1]
]
const occasions = [
  ['Midnight Garden', 'A deep blue oval sits between two bright round accents.', sterling('taper', 3.7, 1.85), 'Blue oval + 2 accents', [stone('oval', p.blue, 6, 8.5), ...pair(2.8, p.clear, 'bezel')], 1, 'eight', accents],
  ['Temple Flower', 'A rim of silver rays surrounds a honey-coloured centre.', sterling('classic', 3.35, 1.8), 'Golden round', [stone('round', p.honey, 6.5)], 3, 'sunburst', special],
  ['Twin Rivers', 'Two polished shoulders divide to cradle a green pear.', sterling('taper', 3.9, 1.85, 'round', 'polished', { flare: 0.84 }), 'Green pear', [stone('pear', p.green, 6.2, 9)], 2, 'splitClaw', special],
  ['Rose Window', 'A row of tiny silver beads frames a pink rectangular stone.', sterling('classic', 3.15, 1.8, 'flat', 'satin'), 'Rose emerald cut', [stone('emerald', p.rose, 5.5, 7.5)], 3, 'milgrain', special],
  ['Southern Cross', 'Four pale points trail away from a violet centre stone.', sterling('classic', 3.45, 1.9), 'Violet round + 4 accents', [stone('round', p.violet, 6.4), ...pair(2.35), ...pair(1.75)], 1, 'six', accents],
  ['Breakwater', 'A wide satin signet brings a small teal stone level with the face.', sterling('signet', 3.25, 1.6, 'flat', 'satin'), 'Teal round', [stone('round', p.lagoon, 3.2)], 0, 'flush', special],
  ['Mango Blossom', 'A peach oval rises from curved silver petals and a twisted band.', sterling('twist', 3.6, 1.85, 'round', 'polished', { twist: 1 }), 'Peach oval', [stone('oval', p.peach, 6, 8)], 1, 'petal', special],
  ['Catamaran', 'Parallel silver rails carry a blue step cut across the finger.', sterling('double', 4.1, 1.85, 'flat', 'polished', { turn: 90 }), 'Blue emerald cut', [stone('emerald', p.ink, 5, 8.5)], 0, 'step', special],
  ['Banyan', 'Two small green stones flank a pale oval in a flowing silver rim.', sterling('melt', 3.2, 1.75, 'round', 'polished', { liquid: 0.77 }), 'Pale oval + 2 accents', [stone('oval', p.mist, 5.3, 7.5, { angle: 18, dome: true }), ...pair(2.6, p.green, 'molten')], 0, 'reef', accents],
  ['Moon Gate', 'Split shoulders open into a six-claw crown for a clear round stone.', sterling('classic', 3.95, 1.8, 'round', 'polished', { flare: 1.08 }), 'Clear round', [stone('round', p.clear, 7)], 2, 'splitSix', special],
  ['Cardamom', 'Twisted silver wire borders a fresh green cushion.', sterling('classic', 3.25, 1.8, 'round', 'brushed'), 'Lime cushion', [stone('cushion', p.leaf, 6.5, 7)], 0, 'ropeRim', special],
  ['Water Lily', 'A blue oval rises above a pale pair of pear-shaped stones.', sterling('classic', 3.15, 1.9), 'Blue oval + 2 pears', [stone('oval', p.ocean, 6.4, 8.8), ...pair(2.5, p.ice, 'bezel', 'pear', 3.8).map((g, i) => ({ ...g, angle: i ? 90 : 270 }))], 1, 'eight', accents],
  ['Night Bloom', 'Leaf-shaped claws hold a garnet-red oval on a gently curved band.', sterling('flow', 3.1, 1.85, 'round', 'polished', { liquid: 0.46 }), 'Red oval', [stone('oval', p.garnet, 6.2, 8.6)], 1, 'vintage', special],
  ['Promise', 'Paired claws frame a clear stone above two rounded silver rails.', sterling('double', 3.95, 1.85), 'Clear radiant cut', [stone('radiant', p.clear, 6, 7.5)], 1, 'twin', special],
  ['Silver Rain', 'Seven blue and clear stones run between continuous silver rails.', sterling('classic', 4, 2.25, 'flat', 'satin'), '7 round stones', [stone('round', p.blue, 2.25), ...pair(2.25, p.clear, 'channel'), ...pair(2.25, p.blue, 'channel'), ...pair(2.25, p.clear, 'channel')], 0, 'channel', accents],
  ['Royal Palm', 'A purple marquise spans a band with a sharp central ridge.', sterling('classic', 3.25, 1.85, 'knife'), 'Plum marquise', [stone('marquise', p.plum, 5.5, 10.5)], 1, 'compass', special],
  ['Coral Fan', 'Scalloped silver surrounds a pale pink cabochon.', sterling('wave', 3.25, 1.8, 'round', 'polished', { sweep: -2.6 }), 'Pink cabochon', [stone('round', p.peach, 6.8, 6.8, { dome: true })], 0, 'scallop', special],
  ['Island Chain', 'A strong blue centre leads into six pale stones in silver rims.', sterling('classic', 3.65, 1.75, 'flat', 'brushed'), 'Blue cushion + 6 accents', [stone('cushion', p.ink, 5.5, 6.5), ...pair(2.2, p.ice, 'bezel'), ...pair(1.85, p.mist, 'bezel'), ...pair(1.5, p.clear, 'bezel')], 0, null, accents],
  ['Jasmine Vine', 'Six claws hold a lilac pear above a twisted silver band.', sterling('rope', 3.65, 2.05), 'Lilac pear', [stone('pear', p.lilac, 6.3, 9)], 1, 'six', special],
  ['Ocean Pearl', 'A smooth blue cabochon glows inside an undulating silver rim.', sterling('pebble', 3.25, 1.8, 'round', 'polished', { liquid: 0.46 }), 'Blue cabochon', [stone('oval', p.ice, 5.2, 7.2, { dome: true, angle: 334 })], 0, 'molten', special]
]

export const designs = Object.entries({ essential: bands, signature: singles, ceremony: occasions }).flatMap(([pkg, rows]) =>
  rows.map(([title, description, band, label = 'No stone', centre, variant = 0, setting, extra = ''], i) => {
    const id = pkg + '-' + String(i + 1).padStart(2, '0')
    const gems = Array.isArray(centre) ? centre : centre ? [centre] : []
    const c = { ...band, bare: !gems.length, gems }
    if (setting) c.setting = setting
    return { id, title, package: pkg, model: { c, variant }, description, stone: label, extra }
  })
)
