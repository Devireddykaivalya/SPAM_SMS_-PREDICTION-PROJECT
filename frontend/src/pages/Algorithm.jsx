import React from 'react'
import { ArrowRight, BrainCircuit, Calculator, Layers, Sparkles } from 'lucide-react'

const CONCEPTS = [
  {
    num: 1,
    title: 'What is Machine Learning?',
    body: 'Machine Learning (ML) is a branch of Artificial Intelligence where computers learn patterns directly from historical examples (data) instead of relying on manually written if/else rules.',
  },
  {
    num: 2,
    title: 'What is Text Classification?',
    body: 'Text classification is the supervised ML task of assigning a predefined category (such as SPAM or HAM) to unstructured text documents like SMS messages or emails.',
  },
  {
    num: 3,
    title: 'What is Naive Bayes?',
    body: 'Naive Bayes is a family of fast, probabilistic classifiers based on Bayes’ Theorem. It computes the probability that a message belongs to each class given the words inside it.',
  },
  {
    num: 4,
    title: 'Why Naive Bayes Excels at Spam Detection',
    body: 'SMS spam messages contain strong lexical clues ("free", "claim", "win", "urgent", currency symbols). Naive Bayes handles thousands of vocabulary features efficiently, trains in milliseconds, and works well even on modest datasets.',
  },
  {
    num: 5,
    title: "Bayes' Theorem",
    body: 'Bayes’ Theorem updates our belief about a hypothesis (e.g., whether an SMS is Spam) after observing evidence (the words in the message).',
  },
  {
    num: 6,
    title: 'Prior Probability — P(Spam)',
    body: 'The baseline probability of a class before reading the message. If 13% of training SMS messages are spam, then P(Spam) ≈ 0.13 and P(Ham) ≈ 0.87.',
  },
  {
    num: 7,
    title: 'Likelihood — P(Message | Spam)',
    body: 'How likely we are to observe this specific combination of words given that the message is spam. Words like "prize" or "call" have much higher likelihood in spam than in ham.',
  },
  {
    num: 8,
    title: 'Posterior Probability — P(Spam | Message)',
    body: 'The final probability that the SMS is spam after combining the prior probability and the word likelihoods. The class with higher posterior probability becomes the prediction.',
  },
  {
    num: 9,
    title: 'Conditional Independence Assumption',
    body: 'The "naive" assumption is that every word in the SMS contributes independently given the class label. Although words in real language have grammar dependencies, this simplification still produces highly accurate rankings.',
  },
  {
    num: 10,
    title: 'Multinomial Naive Bayes',
    body: 'Multinomial Naive Bayes models word counts or TF-IDF weights across a vocabulary. Unlike Gaussian NB (which assumes continuous bell curves), Multinomial NB is purpose-built for discrete text token frequencies.',
  },
  {
    num: 11,
    title: 'Laplace Smoothing (α)',
    body: 'If a word in a new SMS never appeared in spam during training, its raw probability would be 0, wiping out the whole product. Adding a small constant α (e.g., α = 0.5 or 1.0) ensures no token ever gets zero probability.',
  },
  {
    num: 12,
    title: 'Text Preprocessing',
    body: 'Standardizes input text before vectorization: converting text to lowercase, trimming extra whitespace, removing duplicates, while keeping numbers, currency symbols (£, $), and URLs that signal spam.',
  },
  {
    num: 13,
    title: 'Feature Extraction (TF-IDF Vectorization)',
    body: 'Computers cannot multiply raw strings. TF-IDF converts each SMS into a numerical vector of unigrams and bigrams, emphasizing words frequent in a message yet rare across normal messages.',
  },
  {
    num: 14,
    title: 'Model Training',
    body: 'During fit(), the pipeline learns the vocabulary from the training split only (to avoid data leakage), counts token weights per class, and estimates log-priors and smoothed log-likelihoods.',
  },
  {
    num: 15,
    title: 'Model Prediction',
    body: 'During predict_proba(), a new SMS passes through the exact same preprocessing and TF-IDF vocabulary, sums log-probabilities for Spam and Ham, and normalizes them into confidence percentages.',
  },
]

const WORKFLOW_STEPS = [
  'SMS Input',
  'Text Cleaning',
  'Tokenization / Feature Extraction',
  'Vectorization (TF-IDF)',
  'Naive Bayes Classification',
  'SPAM or HAM',
]

export default function Algorithm() {
  return (
    <div>
      <div className="page-header-row">
        <div>
          <p className="page-subtitle">
            Beginner-friendly guide to how SMS SHIELD classifies text using Bayes’ Theorem and Multinomial Naive Bayes.
          </p>
        </div>
      </div>

      <section className="card mb-20">
        <div className="card-header">
          <div>
            <h2 className="card-title">Classification Pipeline Workflow</h2>
            <p className="card-description">End-to-end journey of an SMS message during training and inference</p>
          </div>
          <Layers size={18} style={{ color: 'var(--primary-blue)' }} />
        </div>
        <div className="flow-diagram">
          {WORKFLOW_STEPS.map((step, idx) => (
            <React.Fragment key={step}>
              <div
                className={`flow-node ${
                  idx === WORKFLOW_STEPS.length - 1 ? 'highlight' : ''
                }`}
              >
                {step}
              </div>
              {idx < WORKFLOW_STEPS.length - 1 && (
                <span className="flow-arrow">
                  <ArrowRight size={16} />
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>

      <div className="grid-2 mb-20">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Bayes’ Theorem Mathematical Formula</h2>
              <p className="card-description">Core equation powering the classifier</p>
            </div>
            <Calculator size={18} style={{ color: 'var(--primary-blue)' }} />
          </div>

          <div className="formula-box mb-16">
            P(Spam | Message) = [P(Message | Spam) × P(Spam)] / P(Message)
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <div>
              <strong>P(Spam | Message) — Posterior Probability:</strong> Probability the SMS is
              spam given its observed words.
            </div>
            <div>
              <strong>P(Message | Spam) — Likelihood:</strong> Product (or sum in log-space) of
              probabilities of each word appearing in spam messages.
            </div>
            <div>
              <strong>P(Spam) — Prior Probability:</strong> Overall proportion of spam messages in
              the training dataset.
            </div>
            <div>
              <strong>P(Message) — Evidence:</strong> Total probability of observing the message across
              both spam and ham classes (acts as a normalizing constant).
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Worked Example: "Win free prize"</h2>
              <p className="card-description">How learned word probabilities combine</p>
            </div>
            <Sparkles size={18} style={{ color: 'var(--success-green)' }} />
          </div>

          <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p>
              Suppose our training data has <strong>P(Spam) = 0.13</strong> and{' '}
              <strong>P(Ham) = 0.87</strong>, with learned word likelihoods:
            </p>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Word Token</th>
                    <th>P(word | Spam)</th>
                    <th>P(word | Ham)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="mono">"win"</td>
                    <td className="mono">0.025</td>
                    <td className="mono">0.0005</td>
                  </tr>
                  <tr>
                    <td className="mono">"free"</td>
                    <td className="mono">0.040</td>
                    <td className="mono">0.0020</td>
                  </tr>
                  <tr>
                    <td className="mono">"prize"</td>
                    <td className="mono">0.030</td>
                    <td className="mono">0.0002</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-muted">
              Multiplying the likelihoods: Spam score ∝ 0.13 × 0.025 × 0.040 × 0.030 ={' '}
              <span className="mono">3.9 × 10⁻⁶</span>, whereas Ham score ∝ 0.87 × 0.0005 × 0.0020 ×
              0.0002 = <span className="mono">1.74 × 10⁻¹⁰</span>. After normalization, P(Spam |
              Message) exceeds 99.9%!
            </p>
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">15 Core Concepts Explained</h2>
            <p className="card-description">Essential theory for project presentations and viva examinations</p>
          </div>
          <BrainCircuit size={18} style={{ color: 'var(--primary-blue)' }} />
        </div>

        <div className="grid-3">
          {CONCEPTS.map((item) => (
            <div
              key={item.num}
              style={{
                border: '1px solid var(--border-color)',
                borderRadius: 10,
                padding: 16,
                backgroundColor: 'var(--bg-subtle)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <span className="badge badge-blue">{item.num}</span>
                <h3 style={{ fontSize: 14, fontWeight: 600 }}>{item.title}</h3>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-primary)' }}>{item.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
