import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  computed,
  effect,
} from '@angular/core';

type PresetType = 'blur' | 'shake' | 'scale' | 'fade' | 'slide';
type PerType = 'word' | 'char' | 'line';

const STAGGER: Record<PerType, number> = {
  char: 0.05,
  word: 0.10,
  line: 0.18,
};

@Component({
  selector: 'app-text-effect',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './text-effect.component.html',
  styleUrl: './text-effect.component.scss',
})
export class TextEffectComponent {
  text = input.required<string>();
  per = input<PerType>('word');
  preset = input<PresetType>('fade');
  delay = input<number>(0);
  stagger = input<number>();
  trigger = input<boolean>(true);

  animationComplete = output<void>();

  private completedCount = 0;

  segments = computed(() => {
    const per = this.per();
    const text = this.text();
    if (per === 'line') return text.split('\n');
    if (per === 'word') return text.split(/(\s+)/).filter(s => s.length > 0);
    return text.split('');
  });

  segmentClass = computed(() => `text-effect-item preset-${this.preset()}`);

  constructor() {
    effect(() => {
      this.trigger();
      this.completedCount = 0;
    });
  }

  getDelay(index: number): number {
    return this.delay() + index * (this.stagger() ?? STAGGER[this.per()]);
  }

  onSegmentAnimationEnd(): void {
    if (++this.completedCount === this.segments().length) {
      this.animationComplete.emit();
      this.completedCount = 0;
    }
  }
}
