import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { SCRIPT_LETTERS } from '../data/lessons';
import type { ScriptLetter } from '../types/app';
import { speakKannada } from '../utils/audio';

export function ScriptGuide() {
  const [filter, setFilter] = useState<'all' | 'vowel' | 'consonant'>('all');
  const [selected, setSelected] = useState<ScriptLetter>(SCRIPT_LETTERS[0]);
  const [speechNotice, setSpeechNotice] = useState('');
  const [speakingText, setSpeakingText] = useState<string | null>(null);

  const filteredLetters =
    filter === 'all'
      ? SCRIPT_LETTERS
      : SCRIPT_LETTERS.filter((letter) => letter.group === filter);

  const handleListen = (kannadaText: string, fallbackText: string) => {
    const result = speakKannada(kannadaText, fallbackText, {
      onStart: () => setSpeakingText(kannadaText),
      onEnd: () => setSpeakingText((cur) => (cur === kannadaText ? null : cur)),
    });
    if (!result.ok || result.message) {
      setSpeechNotice(result.message ?? 'Speech playback is unavailable in this browser.');
      window.setTimeout(() => setSpeechNotice(''), 4200);
    } else {
      setSpeechNotice('');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Kannada Akṣaramāle · Bundled offline reference
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            Script Guide
          </h1>
          <p className="mt-1.5 max-w-xl text-[15px] text-slate-600">
            Tap any vowel or consonant to inspect its sound, an everyday example word, and a simple
            handwriting tip.
          </p>
        </div>

        {/* Interactive filter tabs */}
        <div
          className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 self-start"
          role="tablist"
          aria-label="Filter script letters"
        >
          {(['all', 'vowel', 'consonant'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={filter === tab}
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'all' ? 'All Letters' : tab === 'vowel' ? 'Vowels (ಸ್ವರ)' : 'Consonants (ವ್ಯಂಜನ)'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Letter Grid */}
        <div className="lg:col-span-7">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {filteredLetters.map((item) => {
              const active = selected.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item)}
                  className={`flex flex-col items-center justify-center rounded-2xl p-4 cursor-pointer transition-colors ${
                    active
                      ? 'border-2 border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'btn-tactile-neutral text-slate-900'
                  }`}
                >
                  <span className="font-kannada text-3xl font-bold leading-tight">
                    {item.glyph}
                  </span>
                  <span className="mt-1 text-xs font-semibold text-slate-600">
                    {item.transliteration}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Letter Detail Deck */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {selected.group === 'vowel' ? 'Vowel · ಸ್ವರ' : 'Consonant · ವ್ಯಂಜನ'}
                </p>
                <div className="mt-2 font-kannada text-7xl font-bold leading-none text-emerald-700">
                  {selected.glyph}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleListen(selected.glyph, selected.transliteration)}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl shrink-0 cursor-pointer transition-colors ${
                  speakingText === selected.glyph
                    ? 'bg-emerald-600 text-white'
                    : 'btn-tactile-neutral text-emerald-700'
                }`}
                aria-label={`Hear pronunciation of ${selected.transliteration}`}
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>

            {speechNotice && <p className="mt-2 text-xs text-slate-500">{speechNotice}</p>}

            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5">
              <div>
                <div className="text-xs text-slate-500">Sound</div>
                <div className="mt-1 text-lg font-bold text-slate-900">
                  {selected.transliteration}
                </div>
                <div className="text-xs text-slate-500">{selected.soundCue}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Example word</div>
                <button
                  type="button"
                  onClick={() => handleListen(selected.exampleWord, selected.exampleTranslit)}
                  className="mt-1 inline-flex items-center gap-1.5 font-kannada text-xl font-bold text-slate-900 hover:text-emerald-700 cursor-pointer"
                >
                  {selected.exampleWord}
                  <Volume2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                </button>
                <div className="text-xs text-slate-500">
                  {selected.exampleTranslit} · {selected.exampleMeaning}
                </div>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-5">
              <div className="text-xs font-semibold text-slate-900">Writing tip</div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {selected.strokeTip}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
