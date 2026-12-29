import React from 'react';
import { BookOpen, CheckCircle2, RotateCcw } from 'lucide-react';
import { LEARNING_EXERCISES } from '../utils/pianoMapping.js';

export default function LearningMode({
  enabled,
  onToggle,
  exerciseId,
  onSelectExercise,
  stepIndex,
  onReset,
}) {
  const exercise =
    LEARNING_EXERCISES.find((e) => e.id === exerciseId) || LEARNING_EXERCISES[0];
  const isComplete = stepIndex >= exercise.notes.length;
  const targetNote = isComplete ? null : exercise.notes[stepIndex];

  return (
    <section className="glass-panel" aria-label="Learning mode">
      <div className="panel-heading">
        <h3>
          <BookOpen size={14} /> Learning Mode
        </h3>
        <button
          type="button"
          className={`btn btn-sm ${enabled ? 'btn-violet' : ''}`}
          onClick={() => onToggle(!enabled)}
        >
          {enabled ? 'Active' : 'Enable'}
        </button>
      </div>

      <div className="control-row">
        <label className="control-label" htmlFor="exercise-select">
          <span>Practice Exercise</span>
          <span className="control-value">{exercise.difficulty}</span>
        </label>
        <select
          id="exercise-select"
          className="studio-select"
          value={exercise.id}
          onChange={(e) => onSelectExercise(e.target.value)}
        >
          {LEARNING_EXERCISES.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.title} ({ex.notes.length} notes)
            </option>
          ))}
        </select>
      </div>

      <p style={{ margin: 0, fontSize: '0.79rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
        {exercise.description}
      </p>

      <div className="lesson-steps">
        {exercise.notes.map((n, i) => {
          const cls =
            i < stepIndex
              ? 'done'
              : enabled && i === stepIndex
                ? 'current'
                : '';
          return (
            <span key={`${n}-${i}`} className={`step-chip ${cls}`}>
              {n}
            </span>
          );
        })}
      </div>

      {enabled && (
        <div className="lesson-hint">
          {isComplete ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#a7f3d0' }}>
                <CheckCircle2 size={15} /> Exercise complete! Great job.
              </span>
              <button type="button" className="btn btn-sm" onClick={onReset}>
                <RotateCcw size={13} /> Again
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div>
                Next target key: <strong style={{ color: '#ddd6fe' }}>{targetNote}</strong>{' '}
                ({stepIndex + 1}/{exercise.notes.length})
              </div>
              <div style={{ opacity: 0.85 }}>{exercise.hint}</div>
            </div>
          )}
        </div>
      )}

      {enabled && !isComplete && (
        <button type="button" className="btn btn-sm" onClick={onReset}>
          <RotateCcw size={13} /> Restart Exercise
        </button>
      )}
    </section>
  );
}
