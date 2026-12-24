// Refresh the original copy while preserving subsequent field edits in Sanity.
const revisions = {
  'sri-lankan-jewellery-making-experience': {
    title: 'Ring making in Sri Lanka: a beginner’s guide to our Negombo workshop',
    description: 'Compare class prices and times in Negombo, see what you make at the bench and choose between a silver band and a gemstone ring.',
    intro: 'You can make a sterling silver band in about 1½–2 hours at our private jewellery-making workshop in Negombo. A local jeweller works alongside you from the first size check to the final polish. Beginners are welcome.',
    sections: [
      {
        heading: 'What will I do at the workbench?',
        paragraphs: [
          'First, try a band close to the width you want. A wide band can feel snug even in your usual size. Once you like the fit, you’ll work with a strip of silver, file the ends and bend it into a loop.',
          'Your jeweller guides the join and any torch work. You’ll round the band on a tapered steel tool called a mandrel, then check the fit again. Leave the surface smooth or add small hammer marks that catch the light as you turn your hand.'
        ]
      },
      {
        heading: 'Should I make a silver band or a gemstone ring?',
        paragraphs: [
          'For the most time shaping and finishing the metal yourself, choose a plain or hammered band. If you have a stone in mind, start with its shape and size. A tall setting changes the profile of the ring and how it sits next to another band.',
          'Ask your jeweller to show you the stone against the silver before settling on the design. We’ll explain which parts you can do yourself and which steps, such as setting the stone, the jeweller will handle.'
        ]
      },
      {
        heading: 'What can change the price?',
        paragraphs: [
          'A wider or thicker band may need more silver than your package includes. If you choose a gemstone above the included allowance, you pay the difference. A more intricate setting can also cost extra. We’ll go through those costs with you before you decide.'
        ]
      },
      {
        heading: 'Can I take my ring home that day?',
        paragraphs: [
          'You finish a simple silver band during your session and take it with you. For a more intricate design, send a photo and your departure time before booking so we can confirm what will fit.',
          'You’ll find us at 63/1 Porutota Road, Negombo. Tell us your preferred date and how many people want to make a ring. We’ll confirm the time and price with you before you book.'
        ]
      }
    ]
  },
  'make-your-own-wedding-rings-sri-lanka': {
    description: 'Plan a pair of wedding bands in Negombo, Sri Lanka. Compare workshop costs for two, choose silver or gold and decide on sizing and engraving.',
    intro: 'For a pair of handmade wedding bands, start with two choices. Do you both want the same width, and do you want the same finish? A narrow polished ring and a wider hammered ring can share one detail, such as a date engraved inside.'
  }
};

export function updateVisitorGuides(posts, originals) {
  if (!Array.isArray(posts)) return posts;
  return posts.map(post => {
    const changes = Object.hasOwn(revisions, post.slug) && revisions[post.slug];
    if (!changes) return post;
    const original = originals.find(item => item.slug === post.slug);
    if (!original) return post;
    const revised = { ...post };
    for (const [key, value] of Object.entries(changes)) {
      // GROQ object keys may arrive in any order.
      const unchanged = key === 'sections'
        ? post.sections?.length === original.sections.length && post.sections.every((section, i) =>
            !section.source && section.heading === original.sections[i].heading &&
            JSON.stringify(section.paragraphs) === JSON.stringify(original.sections[i].paragraphs))
        : post[key] === original[key];
      if (unchanged) revised[key] = value;
    }
    return revised;
  });
}
