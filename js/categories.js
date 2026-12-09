/**
 * Category metadata and bespoke inline SVG icons for the Sri Lanka Folklore Map.
 * Each category has a distinct color palette, badge label, and crisp vector icon.
 */

export const CATEGORIES = {
  legend: {
    id: 'legend',
    label: 'Local Legends',
    singular: 'Local Legend',
    color: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.38)',
    bgTint: 'rgba(245, 158, 11, 0.14)',
    description: 'Ancient kings, sacred peaks, cursed shores, and mythic origins.',
    // Crowned flame / mythic crest
    iconSvg: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 2.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7L12 2.5z" />
        <path d="M6.5 20.5h11" />
        <path d="M8.5 17.5h7" />
      </svg>
    `
  },
  ghost: {
    id: 'ghost',
    label: 'Ghost Encounters',
    singular: 'Ghost Encounter',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.42)',
    bgTint: 'rgba(56, 189, 248, 0.14)',
    description: 'Apparitions at lonely junctions, colonial forts, and misty estates.',
    // Spectral wisp / spirit
    iconSvg: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3a6.5 6.5 0 0 0-6.5 6.5v9.2c0 .7.8 1 1.3.6l2-1.6c.4-.3 1-.3 1.4 0l1.1.9c.4.3 1 .3 1.4 0l1.1-.9c.4-.3 1-.3 1.4 0l2 1.6c.5.4 1.3.1 1.3-.6V9.5A6.5 6.5 0 0 0 12 3z" />
        <circle cx="9.75" cy="10" r="1" fill="currentColor" stroke="none" />
        <circle cx="14.25" cy="10" r="1" fill="currentColor" stroke="none" />
      </svg>
    `
  },
  folk: {
    id: 'folk',
    label: 'Folk Stories',
    singular: 'Folk Story',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.36)',
    bgTint: 'rgba(52, 211, 153, 0.14)',
    description: 'Village wit, royal court tales, and oral traditions passed by hearth.',
    // Traditional oil lamp (Pahana) flame
    iconSvg: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3c1.6 2.1 2.4 3.7 2.4 5a2.4 2.4 0 1 1-4.8 0c0-1.3.8-2.9 2.4-5z" />
        <path d="M5 13.5h14c-.6 2.7-3.4 4.5-7 4.5s-6.4-1.8-7-4.5z" />
        <path d="M12 18v3" />
        <path d="M8.5 21h7" />
      </svg>
    `
  },
  fable: {
    id: 'fable',
    label: 'Fables',
    singular: 'Fable',
    color: '#fb7185',
    glow: 'rgba(251, 113, 133, 0.38)',
    bgTint: 'rgba(251, 113, 133, 0.14)',
    description: 'Animal parables, Jataka wisdom, and moral tales from rivers and forests.',
    // Crescent moon & quill / tale emblem
    iconSvg: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M20 4c-4.5.5-8.5 3.5-10.5 7.5-1.2 2.4-1.5 5-1.5 7.5 2.5 0 5.1-.3 7.5-1.5C19.5 15.5 22.5 11.5 20 4z" />
        <path d="M4 20l7-7" />
        <path d="M11 13l2.5-2.5" />
      </svg>
    `
  }
};

export const CATEGORY_ORDER = ['legend', 'ghost', 'folk', 'fable'];

export function getCategory(key) {
  return CATEGORIES[key] || CATEGORIES.legend;
}
