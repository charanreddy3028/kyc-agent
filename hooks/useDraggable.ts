
import { useEffect, useState, useRef, useCallback } from 'react';
import type { RefObject } from 'react';

export const useDraggable = (elRef: RefObject<HTMLElement>) => {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const dragStartPosRef = useRef({ x: 0, y: 0 });
  const elStartPosRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    // Center the element initially
    const el = elRef.current;
    if (el) {
        const { innerWidth, innerHeight } = window;
        const { offsetWidth, offsetHeight } = el;
        setPosition({
            x: (innerWidth - offsetWidth) / 2,
            y: (innerHeight - offsetHeight) / 2,
        });
    }
  }, [elRef]);

  const onMouseDown = useCallback((e: MouseEvent) => {
    if (elRef.current && elRef.current.contains(e.target as Node)) {
        isDraggingRef.current = true;
        dragStartPosRef.current = { x: e.clientX, y: e.clientY };
        elStartPosRef.current = { ...position };
        document.body.style.userSelect = 'none'; // Prevent text selection
    }
  }, [position, elRef]);

  const onMouseMove = useCallback((e: MouseEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragStartPosRef.current.x;
    const dy = e.clientY - dragStartPosRef.current.y;
    setPosition({
        x: elStartPosRef.current.x + dx,
        y: elStartPosRef.current.y + dy,
    });
  }, []);

  const onMouseUp = useCallback(() => {
    isDraggingRef.current = false;
    document.body.style.userSelect = '';
  }, []);
  
  useEffect(() => {
    const el = elRef.current;
    if (el) {
        const header = el.querySelector('.drag-handle');
        const target = header || el;
        target.addEventListener('mousedown', onMouseDown as EventListener);
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        
        return () => {
            target.removeEventListener('mousedown', onMouseDown as EventListener);
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };
    }
  }, [elRef, onMouseDown, onMouseMove, onMouseUp]);

  return {
    transform: `translate(${position.x}px, ${position.y}px)`,
  };
};
