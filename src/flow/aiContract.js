export const categories = ['wages', 'tenancy', 'loan', 'medical', 'gig', 'consumer', 'other']
export const factKinds = ['party', 'date', 'amount']

export function isText(value, limit) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= limit
}

export function validAiResponse(mode, value) {
  if (!value || !categories.includes(value.category) || typeof value.safetyFlag !== 'boolean') return false
  if (mode === 'followups') {
    return isText(value.summary, 600) && Array.isArray(value.questions) && value.questions.length <= 3 &&
      value.questions.every((question) => isText(question, 160))
  }
  return isText(value.rights, 1100) && Array.isArray(value.steps) &&
    value.steps.length >= 3 && value.steps.length <= 4 && value.steps.every((step) => isText(step, 380)) &&
    isText(value.authority?.name, 200) && isText(value.authority?.howToReach, 380) &&
    isText(value.complaint?.title, 200) && isText(value.complaint?.body, 3500)
}
