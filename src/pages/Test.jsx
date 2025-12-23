import questions from '../data/testQuestions.json'

function Test() {
  const firstQuestion = questions[0]

  return (
    <div className="h-full w-full px-4 py-8">
      <div className="mx-auto w-full max-w-2xl rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-900">Test Page</h1>
        <p className="mt-2 text-sm text-slate-600">
          Savollar soni: {questions.length}
        </p>
        {firstQuestion ? (
          <p className="mt-4 text-sm text-slate-700">
            1. {firstQuestion.question}
          </p>
        ) : null}
      </div>
    </div>
  )
}

export default Test
