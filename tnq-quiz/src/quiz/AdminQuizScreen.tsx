import { Button } from '@toss/tds-mobile'
import { useEffect, useId, useRef, useState } from 'react'
import { indexedSubmissions, reviewSubmission } from './mockSubmissions'
import './AdminQuizScreen.css'

const sampleQuizzes = [
  ['박하늘', '왕이 넘어지면?', '킹콩', '영어와 한글을 조합한 말장난이에요.', '왕을 영어로 하면 King이에요.'],
  ['김다온', '오리가 얼면?', '언덕', '오리를 영어로 생각해 보세요.', "얼었다는 뜻의 '언'과 영어 단어를 합쳐 보세요."],
  ['이하람', '아몬드가 죽으면?', '다이아몬드', '영어 단어가 숨어 있어요.', '죽다는 영어로 Die예요.'],
  ['최가온', '자동차를 톡 치면?', '카톡', '자동차를 영어로 생각해 보세요.', '메신저 앱 이름과 같아요.'],
  ['정서율', '미국에 비가 내리면?', 'USB', '미국을 영어 약자로 표현해 보세요.', '컴퓨터에 연결하는 장치와 관련 있어요.'],
  ['윤나래', '소가 불에 타면?', '탄소', '불에 탄 상태를 생각해 보세요.', "'탄'이라는 글자와 동물 이름을 합쳐 보세요."],
  ['한예준', '세상에서 가장 뜨거운 바다는?', '열받아', '실제 바다의 온도와는 상관없어요.', '화가 났을 때 사용하는 표현이에요.'],
  ['오유진', '세상에서 가장 가난한 왕은?', '최저임금', '돈과 관련된 표현이에요.', '가장 낮은 급여 기준을 생각해 보세요.'],
  ['문지안', '세상에서 가장 뜨거운 과일은?', '천도복숭아', '과일 이름에 숫자가 들어가요.', '온도가 1,000도라면 어떨까요?'],
  ['임수현', '세상에서 가장 지루한 중학교는?', '로딩중', '실제 존재하는 학교는 아니에요.', '컴퓨터가 무언가를 불러올 때 나타나는 단어예요.'],
].map(([author, question, answer, hint1, hint2], index) => ({
  id: `sample-${index}`,
  author,
  question,
  answer,
  hints: [hint1, hint2],
  submittedAt: new Date(Date.UTC(2026, 10, 24 - index, 2)).toISOString(),
}))

type ReviewDecision = 'approved' | 'rejected'
type ReviewItem = (typeof sampleQuizzes)[number] & {
  localIndex?: number
  status?: 'pending' | ReviewDecision
  rejectionReason?: string
}

const statusLabels = { pending: '검수 대기', approved: '승인', rejected: '거절' }

const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  dateStyle: 'medium',
})

const filterDateFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

function periodStart(today: string, period: string) {
  const boundary = new Date(`${today}T00:00:00Z`)
  if (period === 'week') {
    boundary.setUTCDate(boundary.getUTCDate() - 6)
  } else {
    const day = boundary.getUTCDate()
    boundary.setUTCDate(1)
    boundary.setUTCMonth(boundary.getUTCMonth() - Number(period))
    const lastDay = new Date(Date.UTC(boundary.getUTCFullYear(), boundary.getUTCMonth() + 1, 0)).getUTCDate()
    boundary.setUTCDate(Math.min(day, lastDay))
  }
  return boundary.toISOString().slice(0, 10)
}

function reviewItems(testing: boolean): ReviewItem[] {
  try {
    const local = indexedSubmissions(testing).map((item) => ({
      ...item,
      id: `local-${item.index}`,
      localIndex: item.index,
      author: item.index < 0 ? '테스트 사용자' : '이 브라우저에서 제출',
    }))
    return [...local, ...sampleQuizzes].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
  } catch {
    return sampleQuizzes
  }
}

export function AdminQuizScreen({ testing, onBack }: { testing: boolean; onBack: () => void }) {
  const [items, setItems] = useState(() => reviewItems(testing))
  const [selected, setSelected] = useState<ReviewItem | null>(null)
  const [period, setPeriod] = useState('custom')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const today = filterDateFormat.format(new Date())
  const custom = period === 'custom'
  const start = custom ? startDate : periodStart(today, period)
  const end = custom ? endDate : today
  const invalidRange = Boolean(start && end && start > end)
  const visibleItems = start && end && !invalidRange ? items.filter((item) => {
    const date = filterDateFormat.format(new Date(item.submittedAt))
    return date >= start && date <= end
  }) : items

  return (
    <>
      <div className="submission-back">
        <button type="button" onClick={onBack}><span>뒤로가기</span></button>
      </div>
      <h1>퀴즈 검수 요청</h1>
      <p>이 브라우저의 제출 내역과 샘플 10건을 볼 수 있어요.</p>
      <div className="review-filter">
        <div className="review-filter-field">
          <label htmlFor="review-period">신청 기간</label>
          <select id="review-period" value={period} onChange={(event) => setPeriod(event.target.value)}>
            <option value="custom">직접선택</option>
            <option value="6">6개월</option>
            <option value="3">3개월</option>
            <option value="1">1개월</option>
            <option value="week">1주</option>
          </select>
        </div>
      </div>
      {custom && (
        <div className="review-date-range">
          <div className="review-filter-field">
            <label htmlFor="review-start">시작일</label>
            <input id="review-start" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          </div>
          <div className="review-filter-field">
            <label htmlFor="review-end">종료일</label>
            <input id="review-end" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </div>
        </div>
      )}
      {invalidRange && <p role="alert">종료일은 시작일과 같거나 이후여야 해요.</p>}
      {visibleItems.length === 0 && <p role="status">선택한 기간에 신청한 퀴즈가 없어요.</p>}
      {!invalidRange && <ul className="review-list">
        {visibleItems.map((item) => (
          <li key={item.id}>
            <button type="button" aria-haspopup="dialog" onClick={() => setSelected(item)}>
              <strong>{item.question}</strong>
              <span>{item.author} · <time dateTime={item.submittedAt}>{dateFormat.format(new Date(item.submittedAt))}</time> · {statusLabels[item.status ?? 'pending']}</span>
            </button>
          </li>
        ))}
      </ul>}
      {selected && (
        <ReviewSheet item={selected} onClose={() => setSelected(null)} onReview={(status, reason) => {
          if (selected.localIndex !== undefined && !reviewSubmission(selected.localIndex, status, reason, testing)) return false
          const updated = { ...selected, status, rejectionReason: reason || undefined }
          setItems((current) => current.map((item) => item.id === updated.id ? updated : item))
          return true
        }} />
      )}
    </>
  )
}

function ReviewSheet({ item, onClose, onReview }: {
  item: ReviewItem
  onClose: () => void
  onReview: (status: ReviewDecision, reason: string) => boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const reasonId = useId()
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const status = item.status ?? 'pending'

  useEffect(() => {
    const sheet = dialog.current
    if (sheet && !sheet.open) sheet.showModal()
  }, [])

  function decide(decision: ReviewDecision) {
    const saved = onReview(decision, decision === 'rejected' ? reason.trim() : '')
    if (saved) dialog.current?.close()
    else setError('검수 결과를 저장하지 못했어요. 목록을 다시 열어 확인해 주세요.')
  }

  return (
    <dialog ref={dialog} className="review-sheet" aria-labelledby={titleId} onClose={onClose}>
      <div className="review-sheet-header">
        <h2 id={titleId}>퀴즈 상세 보기</h2>
        <button type="button" className="review-sheet-close" aria-label="상세 보기 닫기" onClick={() => dialog.current?.close()}>×</button>
      </div>
      <dl>
        <dt>작성자</dt><dd>{item.author}</dd>
        <dt>신청 날짜</dt><dd><time dateTime={item.submittedAt}>{dateFormat.format(new Date(item.submittedAt))}</time></dd>
        <dt>문제</dt><dd>{item.question}</dd>
        <dt>답변</dt><dd>{item.answer}</dd>
        <dt>힌트 1</dt><dd>{item.hints[0] || '없음'}</dd>
        <dt>힌트 2</dt><dd>{item.hints[1] || '없음'}</dd>
        <dt>검수 상태</dt><dd>{statusLabels[status]}</dd>
        {item.rejectionReason && <><dt>거절 사유</dt><dd>{item.rejectionReason}</dd></>}
      </dl>
      {status === 'pending' && (
        <>
          {rejecting && (
            <div className="review-reason">
              <label htmlFor={reasonId}>거절 사유 (선택)</label>
              <textarea id={reasonId} value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} rows={3} />
            </div>
          )}
          <div className="review-sheet-actions">
            {rejecting ? (
              <>
                <Button type="button" variant="weak" onClick={() => setRejecting(false)}>취소</Button>
                <Button type="button" onClick={() => decide('rejected')}>저장</Button>
              </>
            ) : (
              <>
                <Button type="button" onClick={() => decide('approved')}>승인</Button>
                <Button type="button" variant="weak" onClick={() => setRejecting(true)}>거절</Button>
              </>
            )}
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  )
}
