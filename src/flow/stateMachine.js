export const initialFlow = {
  stage: 'welcome', mode: 'live', scenario: null, fallback: false, failure: null, story: '',
  category: 'other', questions: [], answers: [], facts: [], confirmedFacts: [],
  safetyShown: false, safetyResume: 'question', results: null,
}

function afterFacts(state) {
  return { ...state, stage: state.facts.length ? 'confirm' : 'generating' }
}

export function flowReducer(state, action) {
  switch (action.type) {
    case 'reset':
      return { ...initialFlow, stage: action.stage ?? 'welcome', mode: action.stage === 'demoPicker' ? 'demo' : 'live' }
    case 'begin':
      return { ...initialFlow, stage: 'story', mode: action.scenario ? 'demo' : 'live', scenario: action.scenario ?? null }
    case 'move':
      return { ...state, stage: action.stage }
    case 'story':
      return { ...state, story: action.story, stage: 'thanks' }
    case 'safety':
      return { ...state, stage: 'safety', safetyShown: true, safetyResume: action.resume }
    case 'continueSafety':
      return { ...state, stage: state.safetyResume }
    case 'followups': {
      const next = { ...state, category: action.category, questions: action.questions, stage: 'question' }
      return action.questions.length ? next : afterFacts({ ...next, facts: action.facts })
    }
    case 'rephrase':
      return { ...state, questions: action.questions }
    case 'answer': {
      const next = { ...state, answers: [...state.answers, action.answer] }
      return next.answers.length < state.questions.length ? next : afterFacts({ ...next, facts: action.facts })
    }
    case 'confirm': {
      const [fact, ...facts] = state.facts
      if (!fact) return state
      return afterFacts({ ...state, facts, confirmedFacts: action.accept ? [...state.confirmedFacts, fact] : state.confirmedFacts })
    }
    case 'correct':
      return { ...state, stage: 'correct' }
    case 'corrected':
      return { ...state, stage: 'confirm', facts: [{ ...state.facts[0], value: action.value }, ...state.facts.slice(1)] }
    case 'fallback':
      return { ...state, mode: 'demo', fallback: true, failure: action.failure }
    case 'retryLive':
      if (!state.fallback || (state.stage !== 'results' && (state.stage !== 'question' || state.answers.length))) return state
      return {
        ...state, mode: 'live', fallback: false, failure: null,
        stage: state.stage === 'question' ? 'preparing' : 'generating',
      }
    case 'results':
      return { ...state, results: action.results, stage: 'results' }
    default:
      return state
  }
}
