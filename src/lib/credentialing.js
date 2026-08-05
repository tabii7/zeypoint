// Shared credentialing rules — used by onboarding and the shift access gate.
// A caregiver must upload at least one document in each required group before
// they can finish onboarding or unlock the shift board.

export const REQUIRED_DOC_GROUPS = [
  { key: 'credential', label: 'Professional license or certification', categories: ['License', 'Certification'] },
  { key: 'id', label: 'Photo ID', categories: ['ID'] },
];

export function docsByGroup(docs) {
  return REQUIRED_DOC_GROUPS.map((g) => ({
    ...g,
    uploaded: (docs || []).some((d) => g.categories.includes(d.category)),
  }));
}

export function hasAllRequiredDocs(docs) {
  return docsByGroup(docs).every((g) => g.uploaded);
}

export function missingRequiredDocs(docs) {
  return docsByGroup(docs).filter((g) => !g.uploaded).map((g) => g.label);
}