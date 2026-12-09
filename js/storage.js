import { SEED_STORIES } from './seed-stories.js';
import { APP_CONFIG } from './config.js';

const STORAGE_KEY = 'lanka_lore_user_stories_v1';

/**
 * Load user-created stories from localStorage safely.
 */
export function loadUserStories() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValidStory) : [];
  } catch {
    return [];
  }
}

/**
 * Persist user-created stories to localStorage.
 */
export function saveUserStories(userStories) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userStories));
    return true;
  } catch {
    return false;
  }
}

/**
 * Return all stories (curated seed + user-pinned stories).
 */
export function getAllStories() {
  const seeds = SEED_STORIES.map((s) => ({ ...s, isSeed: true }));
  const userStories = loadUserStories().map((s) => ({ ...s, isSeed: false }));
  return [...userStories, ...seeds];
}

/**
 * Add a new story pin and persist to localStorage.
 */
export function addUserStory(input) {
  const newStory = {
    id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: input.title.trim(),
    category: input.category,
    location: input.location.trim(),
    lat: Number(input.lat),
    lng: Number(input.lng),
    author: (input.author || '').trim() || 'Anonymous Wanderer',
    era: (input.era || '').trim() || 'Community Pin',
    story: input.story.trim(),
    createdAt: new Date().toISOString(),
    isSeed: false
  };

  const current = loadUserStories();
  const updated = [newStory, ...current];
  saveUserStories(updated);
  return newStory;
}

/**
 * Delete a user-created story by id.
 */
export function deleteUserStory(id) {
  const current = loadUserStories();
  const updated = current.filter((s) => s.id !== id);
  saveUserStories(updated);
  return updated;
}

/**
 * Import an array of story objects (merges without duplicating existing ids).
 */
export function importStoriesFromJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  const incoming = Array.isArray(parsed) ? parsed : [parsed];
  const validIncoming = incoming.filter(isValidStory);
  if (!validIncoming.length) {
    throw new Error('No valid story objects found in JSON.');
  }

  const existingUser = loadUserStories();
  const existingIds = new Set([
    ...SEED_STORIES.map((s) => s.id),
    ...existingUser.map((s) => s.id)
  ]);

  let addedCount = 0;
  const merged = [...existingUser];

  for (const item of validIncoming) {
    const id = item.id && !existingIds.has(item.id)
      ? item.id
      : `import-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    existingIds.add(id);
    merged.unshift({
      id,
      title: String(item.title).trim(),
      category: ['legend', 'ghost', 'folk', 'fable'].includes(item.category)
        ? item.category
        : 'legend',
      location: String(item.location || 'Sri Lanka').trim(),
      lat: Number(item.lat),
      lng: Number(item.lng),
      author: String(item.author || 'Community Contributor').trim(),
      era: String(item.era || 'Imported Pin').trim(),
      story: String(item.story).trim(),
      createdAt: item.createdAt || new Date().toISOString()
    });
    addedCount++;
  }

  saveUserStories(merged);
  return addedCount;
}

/**
 * Build a pre-filled GitHub Issue URL so community pins can be submitted to the repo.
 */
export function buildGitHubSubmissionUrl(story) {
  if (!APP_CONFIG.GITHUB_REPO) return null;
  const cleanJson = JSON.stringify(
    {
      id: story.id,
      title: story.title,
      category: story.category,
      location: story.location,
      lat: Number(story.lat.toFixed(5)),
      lng: Number(story.lng.toFixed(5)),
      author: story.author,
      era: story.era,
      story: story.story
    },
    null,
    2
  );

  const title = encodeURIComponent(`[Story Pin] ${story.title} (${story.location})`);
  const body = encodeURIComponent(
    `### New Sri Lanka Story Submission\n\n` +
    `**Category:** ${story.category}\n` +
    `**Location:** ${story.location} (${story.lat.toFixed(4)}, ${story.lng.toFixed(4)})\n` +
    `**Contributor:** ${story.author}\n\n` +
    `\`\`\`json\n${cleanJson}\n\`\`\`\n`
  );
  return `https://github.com/${APP_CONFIG.GITHUB_REPO}/issues/new?title=${title}&body=${body}`;
}

function isValidStory(item) {
  return (
    item &&
    typeof item === 'object' &&
    typeof item.title === 'string' &&
    item.title.trim().length > 0 &&
    typeof item.story === 'string' &&
    item.story.trim().length > 0 &&
    Number.isFinite(Number(item.lat)) &&
    Number.isFinite(Number(item.lng))
  );
}
