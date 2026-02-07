'use client';

import { useState, useRef, useEffect } from 'react';
import styles from './PromptBar.module.css';

interface PromptBarProps {
  onSubmit: (prompt: string) => void;
  isLoading?: boolean;
  visible?: boolean;
  placeholder?: string;
}

export default function PromptBar({
  onSubmit,
  isLoading = false,
  visible = true,
  placeholder = 'Describe changes to the world...',
}: PromptBarProps) {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (visible && inputRef.current) {
      inputRef.current.focus();
    }
  }, [visible]);

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    onSubmit(trimmed);
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
    // Stop propagation so WASD doesn't move the player while typing
    e.stopPropagation();
  };

  if (!visible) return null;

  return (
    <div className={styles.promptBar}>
      <span className={styles.hint}>Press Enter to submit, Escape to close</span>
      <input
        ref={inputRef}
        type="text"
        className={styles.input}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={isLoading}
      />
      <button
        className={styles.sendBtn}
        onClick={handleSubmit}
        disabled={isLoading || !text.trim()}
      >
        {isLoading ? 'Generating...' : 'Generate'}
      </button>
    </div>
  );
}
