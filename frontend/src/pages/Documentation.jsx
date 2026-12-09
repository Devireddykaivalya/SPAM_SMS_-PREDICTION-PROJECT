import React from 'react'
import { ArrowRight, ArrowDown, BookOpen } from 'lucide-react'

const ARCHITECTURE_LAYERS = [
  'React Frontend',
  'Flask REST API',
  'Text Preprocessing & Vectorization',
  'Trained Naive Bayes Pipeline',
  'Prediction Result',
  'SQLite Database',
]

const PREDICTION_FLOW = [
  'User Enters SMS',
  'Input Validation (Frontend & Flask)',
  'Lowercase & Whitespace Normalization',
  'TF-IDF Transform (Learned Vocabulary)',
  'MultinomialNB.predict_proba()',
  'Save Record to SQLite & Display Explanation',
]

export default function Documentation() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header-row" style={{ marginBottom: 4 }}>
        <div>
          <p className="page-subtitle">
            Comprehensive undergraduate Computer Science & Engineering project report for SMS SHIELD.
          </p>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">1. Project Abstract</h2>
          </div>
          <BookOpen size={18} style={{ color: 'var(--primary-blue)' }} />
        </div>
        <p>
          <strong>SMS SHIELD</strong> is an intelligent full-stack machine learning web application
          developed to classify Short Message Service (SMS) texts as <strong>SPAM</strong> or{' '}
          <strong>HAM (Legitimate)</strong> using the <strong>Multinomial Naive Bayes</strong>{' '}
          algorithm. Built with a React + Vite analytics dashboard, a Python Flask REST API, a
          Scikit-learn TF-IDF + MultinomialNB pipeline trained on the UCI SMS Spam Collection
          dataset, and an embedded SQLite database, the system provides real-time probabilistic
          classification, transparent prediction explanations, persistent history tracking, dataset
          exploration, and reproducible evaluation metrics.
        </p>
      </section>

      <div className="grid-2" style={{ marginBottom: 0 }}>
        <section className="card">
          <h2 className="card-title mb-16">2. Introduction & 3. Problem Statement</h2>
          <p style={{ marginBottom: 10 }}>
            <strong>Introduction:</strong> SMS messaging remains universally used for banking OTPs,
            delivery updates, and personal communication. Because SMS lacks rich email headers,
            attackers exploit it for smishing (SMS phishing), fraudulent prize claims, and
            unsolicited promotions.
          </p>
          <p>
            <strong>Problem Statement:</strong> Manual filtering or static keyword blacklists fail
            as spammers constantly alter phrasing. There is a need for an automated, lightweight,
            explainable machine-learning system that learns word probabilities from real data and
            alerts users with confidence scores.
          </p>
        </section>

        <section className="card">
          <h2 className="card-title mb-16">4. Existing System vs 5. Proposed System</h2>
          <p style={{ marginBottom: 10 }}>
            <strong>Existing System:</strong> Rule-based spam filters rely on rigid keyword rules
            (e.g., blocking "free"), resulting in high false positives on legitimate texts and poor
            adaptability to evolving spam vocabulary.
          </p>
          <p>
            <strong>Proposed System:</strong> SMS SHIELD uses statistical NLP (TF-IDF unigrams and
            bigrams) with Multinomial Naive Bayes, providing probabilistic SPAM/HAM predictions,
            feature-level explanations, persistent SQLite logging, and interactive model evaluation.
          </p>
        </section>
      </div>

      <div className="grid-2" style={{ marginBottom: 0 }}>
        <section className="card">
          <h2 className="card-title mb-16">6. Objectives & 7. Scope</h2>
          <ul style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <li>Train and persist an accurate Multinomial Naive Bayes classifier on real SMS data.</li>
            <li>Expose clean REST endpoints for inference, history, dataset inspection, and metrics.</li>
            <li>Provide an intuitive dashboard for real-time SMS detection and model transparency.</li>
            <li>Support safe custom CSV dataset uploads with explicit confirmation before retraining.</li>
            <li>Educate students and reviewers on Bayes’ Theorem and classification metrics.</li>
          </ul>
        </section>

        <section className="card">
          <h2 className="card-title mb-16">8. Technologies Used & 9. System Requirements</h2>
          <p style={{ marginBottom: 8 }}>
            <strong>Frontend:</strong> React 18, Vite, React Router DOM, Axios, Recharts, Lucide React.
          </p>
          <p style={{ marginBottom: 8 }}>
            <strong>Backend & ML:</strong> Python 3, Flask, Flask-CORS, Scikit-learn, Pandas, NumPy, Joblib, Pytest.
          </p>
          <p style={{ marginBottom: 8 }}>
            <strong>Database:</strong> SQLite3 (zero-config embedded relational storage).
          </p>
          <p>
            <strong>System Requirements:</strong> Any modern OS (Windows/Linux/macOS), 4 GB+ RAM, Python 3.10+, Node.js 18+, modern web browser.
          </p>
        </section>
      </div>

      <section className="card">
        <h2 className="card-title mb-16">10. System Architecture Diagram</h2>
        <div className="flow-diagram" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
          {ARCHITECTURE_LAYERS.map((layer, idx) => (
            <React.Fragment key={layer}>
              <div className={`flow-node ${idx === 3 ? 'highlight' : ''}`} style={{ minWidth: 260, textAlign: 'center' }}>
                {layer}
              </div>
              {idx < ARCHITECTURE_LAYERS.length - 1 && (
                <div style={{ paddingLeft: 120, color: 'var(--text-secondary)' }}>
                  <ArrowDown size={16} />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 className="card-title mb-16">11. Data Flow & Prediction Workflow Diagram</h2>
        <div className="flow-diagram">
          {PREDICTION_FLOW.map((step, idx) => (
            <React.Fragment key={step}>
              <div className={`flow-node ${idx === PREDICTION_FLOW.length - 1 ? 'highlight' : ''}`}>
                {step}
              </div>
              {idx < PREDICTION_FLOW.length - 1 && (
                <span className="flow-arrow">
                  <ArrowRight size={16} />
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>

      <div className="grid-2" style={{ marginBottom: 0 }}>
        <section className="card">
          <h2 className="card-title mb-16">12. Dataset & 13. Data Preprocessing</h2>
          <p style={{ marginBottom: 8 }}>
            <strong>Dataset Description:</strong> Uses the UCI SMS Spam Collection dataset (labeled
            English SMS messages categorized into <em>ham</em> and <em>spam</em>), or any validated
            user-uploaded CSV matching standard label/message schemas.
          </p>
          <p>
            <strong>Data Preprocessing:</strong> Null and empty rows are dropped, labels are
            normalized, exact duplicates are removed, and text is lowercased with whitespace
            normalized—while preserving currency symbols, digits, and URLs.
          </p>
        </section>

        <section className="card">
          <h2 className="card-title mb-16">14. Feature Extraction & 15. Naive Bayes</h2>
          <p style={{ marginBottom: 8 }}>
            <strong>Feature Extraction:</strong> <code>TfidfVectorizer</code> converts cleaned text
            into numerical unigram and bigram weights with sublinear term frequency scaling.
          </p>
          <p>
            <strong>Algorithm:</strong> <code>MultinomialNB</code> with Laplace smoothing (α = 0.5)
            estimates class log-probabilities and outputs calibrated posterior probabilities via{' '}
            <code>predict_proba()</code>.
          </p>
        </section>
      </div>

      <div className="grid-2" style={{ marginBottom: 0 }}>
        <section className="card">
          <h2 className="card-title mb-16">16. Model Training & 17. Model Evaluation</h2>
          <p style={{ marginBottom: 8 }}>
            <strong>Training:</strong> Data is partitioned using a stratified 80/20 train/test split
            (<code>random_state=42</code>) so class proportions remain balanced and zero test data
            leaks into the vectorizer.
          </p>
          <p>
            <strong>Evaluation:</strong> Held-out test predictions are scored using Accuracy,
            Precision, Recall, F1-score, Confusion Matrix (TN, FP, FN, TP), and Classification Report.
          </p>
        </section>

        <section className="card">
          <h2 className="card-title mb-16">18. Database Design (SQLite)</h2>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Column</th>
                  <th>Type</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="mono">id</td>
                  <td className="mono">INTEGER PK</td>
                  <td>Auto-increment record ID</td>
                </tr>
                <tr>
                  <td className="mono">message</td>
                  <td className="mono">TEXT NOT NULL</td>
                  <td>Submitted SMS content</td>
                </tr>
                <tr>
                  <td className="mono">predicted_label</td>
                  <td className="mono">TEXT NOT NULL</td>
                  <td>SPAM or HAM</td>
                </tr>
                <tr>
                  <td className="mono">spam_probability</td>
                  <td className="mono">REAL</td>
                  <td>Posterior spam probability</td>
                </tr>
                <tr>
                  <td className="mono">ham_probability</td>
                  <td className="mono">REAL</td>
                  <td>Posterior ham probability</td>
                </tr>
                <tr>
                  <td className="mono">confidence</td>
                  <td className="mono">REAL</td>
                  <td>Maximum class probability</td>
                </tr>
                <tr>
                  <td className="mono">created_at</td>
                  <td className="mono">TEXT (UTC)</td>
                  <td>ISO-8601 prediction timestamp</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="grid-2" style={{ marginBottom: 0 }}>
        <section className="card">
          <h2 className="card-title mb-16">19. Advantages & 20. Limitations</h2>
          <p style={{ marginBottom: 8 }}>
            <strong>Advantages:</strong> Sub-millisecond inference, interpretable token weights,
            zero external database setup, reproducible evaluation, and clean modular architecture.
          </p>
          <p>
            <strong>Limitations:</strong> Naive Bayes assumes conditional word independence and
            struggles with unseen slang, heavy obfuscation, or multi-lingual SMS unless retrained.
          </p>
        </section>

        <section className="card">
          <h2 className="card-title mb-16">21. Future Enhancements & 22. Conclusion</h2>
          <p style={{ marginBottom: 8 }}>
            <strong>Future Enhancements:</strong> Multi-language SMS support, transformer/BERT
            comparison mode, batch CSV prediction scoring, and mobile SMS gateway integration.
          </p>
          <p>
            <strong>Conclusion:</strong> SMS SHIELD successfully demonstrates how classical
            probabilistic NLP paired with modern full-stack engineering delivers a reliable,
            educational, and practical spam detection solution.
          </p>
        </section>
      </div>
    </div>
  )
}
