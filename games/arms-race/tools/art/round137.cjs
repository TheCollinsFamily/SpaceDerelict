/**
 * Round 137 (Dec 25 2026): paintings for the ten forms that wore the plain painting marked in code (forms.ts mark) since rounds 131 and 134,
 * because every session that tried to draw them held a replaced RFab key and got 401 (see the repo's tools/rfab-key.cjs). p_<part>_3, each
 * laid out the way the part's other forms are (round6.cjs, round14.cjs), so one drawing rule fits them all. draw.cjs draws them.
 */
const L = 'the fleshy base at the LEFT, reaching to the RIGHT', T = 'the base at the TOP, the free end at the BOTTOM', B = 'the flat base along the BOTTOM, rising to the TOP', R = 'the base at the RIGHT, the free end at the LEFT';
const P = {
  hooks: ['a fan of five long curved grasping hooks, each with a row of saw teeth along its inner edge', L],
  mandible: ['a pair of curved hollow fangs with a drop of green venom at each tip and a swollen green venom sac at their base', L + ', side view, one above the other'],
  eye: ['one large round eye glowing pale blue-green from inside like a deep-sea lantern, a soft halo of light round it', 'on a short thick stalk, ' + B],
  flaps: ['one single broad swimming flap with a row of short sharp spines along its free edge', T + ' leaning a little to the LEFT'],
  tail: ['one long tapering tail fringed along both edges with fine soft feathery filaments', R + ', side view'],
  plate: ['one very thick heavy low armor plate built of stacked layers like slate, much wider than tall', 'side view, much wider than tall, ' + B],
  enroll: ['an arched band of seven thin light smooth translucent armor segments', 'side view, wider than tall, flat along the BOTTOM, arched along the TOP'],
  lash: ['one long thin muscular whip tentacle ending in a curled grasping tip lined with small suckers', 'standing upright, the fleshy base along the BOTTOM, rising to the TOP'],
  dart: ['one fleshy launcher tube with one long dart sticking out of the top, the dart covered in rows of backward-pointing barbs', 'standing upright, the fleshy base along the BOTTOM, rising to the TOP'],
  nose: ['a low fleshy pad covered in a cluster of small round pits, each a dark wet hollow lined with tiny sensory bumps', 'standing upright, the fleshy base along the BOTTOM, rising to the TOP'],
};
module.exports = { PARTS: Object.entries(P).map(([k, [look, way]]) => [`${k}_3`, `${look}, ${way}`]) };
