export const CORRECT_ANSWERS_PER_SUBMISSION = 5

type QuizDraft = {
  question: string
  answer: string
  hint1: string
  hint2: string
}

export type QuizSubmission = {
  question: string
  answer: string
  hints: string[]
  status: 'pending' | 'approved' | 'rejected'
  rejectionReason?: string
  submittedAt: string
}

const examples: QuizSubmission[] = [
  {
    question: '왕이 넘어지면?',
    answer: '킹콩',
    hints: ['왕을 영어로 떠올려 보세요.', '넘어질 때 나는 소리를 붙여 보세요.'],
    status: 'rejected',
    rejectionReason: '이미 출제된 문제예요. 새로운 문제로 수정해 주세요.',
    submittedAt: '2026-11-24T01:00:00.000Z',
  },
  {
    question: '아몬드가 죽으면?',
    answer: '다이아몬드',
    hints: ['영어 단어가 숨어 있어요.', '죽다는 영어로 Die예요.'],
    status: 'pending',
    submittedAt: '2026-11-24T02:00:00.000Z',
  },
  {
    question: '오리가 얼면?',
    answer: '언덕',
    hints: ['오리를 영어로 생각해 보세요.', "얼었다는 뜻의 '언'과 영어 단어를 합쳐 보세요."],
    status: 'approved',
    submittedAt: '2026-11-23T01:00:00.000Z',
  },
]

function exampleKey(index: number) {
  return index === -1 ? 'tnq-quiz:rejected-example:v1' : `tnq-quiz:submission-example:v1:${index}`
}

function readExample(index: number) {
  const saved = localStorage.getItem(exampleKey(index))
  return saved ? JSON.parse(saved) as QuizSubmission : examples[-index - 1]
}

export function indexedSubmissions(testing: boolean) {
  const submissions = readSubmissions(testing).map((item, index) => ({ ...item, index }))
  if (testing) {
    submissions.push(...examples.map((_, offset) => {
      const index = -offset - 1
      return { ...readExample(index), index }
    }))
  }
  return submissions
}

function storageKey(testing: boolean) {
  return testing ? 'tnq-quiz:submissions:v1:test' : 'tnq-quiz:submissions:v1'
}

export function readSubmissions(testing: boolean): QuizSubmission[] {
  return JSON.parse(localStorage.getItem(storageKey(testing)) ?? '[]') as QuizSubmission[]
}

export function reviewSubmission(index: number, status: 'approved' | 'rejected', reason: string, testing: boolean) {
  try {
    if (testing && index < 0) {
      const example = readExample(index)
      if (example?.status !== 'pending') return false
      localStorage.setItem(exampleKey(index), JSON.stringify({
        ...example, status, rejectionReason: status === 'rejected' ? reason : undefined,
      }))
      return true
    }
    const submissions = readSubmissions(testing)
    const submission = submissions[index]
    if (!submission || submission.status !== 'pending') return false
    submission.status = status
    if (status === 'rejected' && reason) submission.rejectionReason = reason
    localStorage.setItem(storageKey(testing), JSON.stringify(submissions))
    return true
  } catch {
    return false
  }
}

export function remainingSubmissionChances(correctCount: number, testing: boolean) {
  try {
    return Math.max(0, Math.floor(correctCount / CORRECT_ANSWERS_PER_SUBMISSION) - readSubmissions(testing).length)
  } catch {
    return 0
  }
}

export function saveSubmission(draft: QuizDraft, correctCount: number, testing: boolean, editIndex?: number) {
  const question = draft.question.trim()
  const answer = draft.answer.trim()
  const hints = [draft.hint1.trim(), draft.hint2.trim()]
  if (!hints[1]) hints.pop()
  if (hints.length === 1 && !hints[0]) hints.pop()
  if (!question || !answer) {
    return '문제와 답변을 모두 입력해 주세요.'
  }

  try {
    const updated: QuizSubmission = {
      question,
      answer,
      hints,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    }
    if (testing && editIndex !== undefined && editIndex < 0) {
      if (readExample(editIndex)?.status !== 'rejected') return '거절된 문제만 수정할 수 있어요.'
      localStorage.setItem(exampleKey(editIndex), JSON.stringify(updated))
      return ''
    }
    const submissions = readSubmissions(testing)
    if (editIndex !== undefined) {
      if (submissions[editIndex]?.status !== 'rejected') return '거절된 문제만 수정할 수 있어요.'
      submissions[editIndex] = updated
    } else if (submissions.length >= Math.floor(correctCount / CORRECT_ANSWERS_PER_SUBMISSION)) {
      return '사용할 수 있는 문제 등록 기회가 없어요.'
    } else {
      submissions.push(updated)
    }
    localStorage.setItem(storageKey(testing), JSON.stringify(submissions))
    return ''
  } catch {
    return '문제를 저장할 수 없어요. 브라우저 저장 설정을 확인해 주세요.'
  }
}
