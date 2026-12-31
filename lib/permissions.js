// Which request fields each role may write. Anything not listed is dropped.

const PROJECT_FIELDS = [
  "clientName", "profileName", "orderId", "orderStatus", "firstDraft", "deliveryDate", "orderStart",
  "incomingDate", "orderSheet", "remarks", "deadline", "priority", "progress", "files", "currency",
];
const PROJECT_OWNER_FIELDS = ["value"]; // admin, or whoever created the order
const PROJECT_ADMIN_FIELDS = ["developer", "star", "developerPayout", "profitMargin"];

const PROFILE_FIELDS = ["name", "phone", "bio", "location", "skills", "avatar", "coverPhoto", "facebook", "linkedin"];
const OWN_PREFERENCES = ["emailNotifications", "deadlineAlerts", "paymentAlerts"];

const pick = (source, keys) =>
  Object.fromEntries(keys.filter((key) => source?.[key] !== undefined).map((key) => [key, source[key]]));

export function pickProjectFields(body, { isAdmin, isCreator }) {
  return pick(body, [
    ...PROJECT_FIELDS,
    ...(isAdmin || isCreator ? PROJECT_OWNER_FIELDS : []),
    ...(isAdmin ? PROJECT_ADMIN_FIELDS : []),
  ]);
}

export function pickUserFields(body, { isAdmin }) {
  const update = pick(body, PROFILE_FIELDS);
  if (isAdmin) Object.assign(update, pick(body, ["role", "status"]));

  // dotted keys change single preferences and leave the others as they are
  const allowed = isAdmin ? [...OWN_PREFERENCES, "monthlyTarget"] : OWN_PREFERENCES;
  for (const [key, value] of Object.entries(pick(body?.preferences, allowed))) {
    update[`preferences.${key}`] = value;
  }
  return update;
}
