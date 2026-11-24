import { Button } from '@toss/tds-mobile'
import { useEffect, useId, useRef, useState } from 'react'
import { indexedSubmissions } from './mockSubmissions'
import type { QuizSubmission as Submission } from './mockSubmissions'
import '../components/NoticeModal.css'

const submissionDate = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  dateStyle: 'medium',
})

const submissionStatus = { pending: '검토중', approved: '승인', rejected: '거절' }

type HistoryItem = Submission & { index: number }

export function SubmissionHistoryScreen({ testing, onBack, onEdit }: {
  testing: boolean
  onBack: () => void
  onEdit: (item: HistoryItem) => void
}) {
  const [selected, setSelected] = useState<HistoryItem | null>(null)
  let submissions: HistoryItem[] | null
  try {
    submissions = indexedSubmissions(testing)
    submissions.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
  } catch {
    submissions = null
  }

  return (
    <>
      <div className="submission-back">
        <button type="button" onClick={onBack}><span>뒤로가기</span></button>
      </div>
      <h1>등록문제 내역</h1>
      {submissions === null ? (
        <p role="alert">등록 내역을 불러오지 못했어요.</p>
      ) : submissions.length === 0 ? (
        <p>아직 등록한 문제가 없어요.</p>
      ) : (
        <ul className="submission-history">
          {submissions.map((item) => (
            <li key={item.index}>
              <button className="submission-history-row" type="button" aria-haspopup="dialog" onClick={() => setSelected(item)}>
                <strong>{item.index < 0 ? '예시 · ' : ''}{item.question}</strong>
                <span className="submission-history-meta">
                  <time dateTime={item.submittedAt}>{submissionDate.format(new Date(item.submittedAt))}</time>
                  <span className="submission-history-status" data-status={item.status}>
                    {submissionStatus[item.status]}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected && <SubmissionDetails item={selected} onClose={() => setSelected(null)} onEdit={() => onEdit(selected)} />}
    </>
  )
}

function SubmissionDetails({ item, onClose, onEdit }: { item: Submission; onClose: () => void; onEdit: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])

  return (
    <dialog ref={dialog} className="notice-modal submission-details" aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId}>등록문제 상세보기</h2>
      <dl>
        <dt>신청 날짜</dt><dd><time dateTime={item.submittedAt}>{submissionDate.format(new Date(item.submittedAt))}</time></dd>
        <dt>문제</dt><dd>{item.question}</dd>
        <dt>답변</dt><dd>{item.answer}</dd>
        <dt>힌트 1</dt><dd>{item.hints[0] || '없음'}</dd>
        <dt>힌트 2</dt><dd>{item.hints[1] || '없음'}</dd>
        <dt>결과</dt><dd><strong className="submission-history-status" data-status={item.status}>{submissionStatus[item.status]}</strong></dd>
        {item.status === 'rejected' && (
          <><dt>거절 사유</dt><dd>{item.rejectionReason || '입력된 사유가 없어요.'}</dd></>
        )}
      </dl>
      <div className="submission-details-actions">
        {item.status === 'rejected' && <Button type="button" onClick={onEdit}>수정하러가기</Button>}
        <Button type="button" variant="weak" onClick={() => dialog.current?.close()}>닫기</Button>
      </div>
    </dialog>
  )
}
