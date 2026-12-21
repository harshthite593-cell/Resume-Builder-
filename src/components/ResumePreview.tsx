import { useLayoutEffect, useRef, useState } from 'react';
import { ResumeDocument } from '../resume/ResumeDocument';
import type { Resume } from '../resume/types';
import { cn } from '../utils/cn';

/** A4 width at 96 DPI — previews render at true page proportions, then scale to fit any screen. */
const PAGE_WIDTH = 794;

/** Fits the full-size A4 resume document into the available width without reflowing its layout. */
export function ResumePreview({ resume, className }: { resume: Resume; className?: string }) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState({ scale: 1, height: 0 });

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const update = () => {
      const width = outer.clientWidth;
      if (width <= 0) return;
      const scale = Math.min(1, width / PAGE_WIDTH);
      const height = inner.scrollHeight;
      setBox(prev => (prev.scale === scale && prev.height === height ? prev : { scale, height }));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return <div ref={outerRef} className={cn('w-full overflow-hidden', className)}>
    <div style={{ height: box.height ? box.height * box.scale : 0 }}>
      <div ref={innerRef} style={{ width: PAGE_WIDTH, transform: `scale(${box.scale})`, transformOrigin: 'top left' }}>
        <ResumeDocument resume={resume} />
      </div>
    </div>
  </div>;
}
