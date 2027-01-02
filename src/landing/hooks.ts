// Copyright (c) 2027 Retra. All rights reserved. Proprietary and confidential; see LICENSE.
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react'

const query = '(prefers-reduced-motion: reduce)'

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}

/** True while the element is on screen, so demos only run when someone can see them. */
export function useInView<T extends Element>(threshold = 0.25): [RefObject<T>, boolean] {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [threshold])
  return [ref, inView]
}

/** Leans an element towards a mouse pointer. Touch screens are left alone. */
export const tilt = {
  onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--tx', ((event.clientX - box.left) / box.width - 0.5).toFixed(3))
    event.currentTarget.style.setProperty('--ty', ((event.clientY - box.top) / box.height - 0.5).toFixed(3))
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.setProperty('--tx', '0')
    event.currentTarget.style.setProperty('--ty', '0')
  },
}

/** Slides `[data-reveal]` blocks in as they are scrolled to, and feeds the scroll progress bar. */
export function usePageMotion(root: RefObject<HTMLElement>) {
  useEffect(() => {
    const page = root.current
    if (!page) return
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      page.style.setProperty('--read', String(max > 0 ? Math.min(1, window.scrollY / max) : 0))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    let observer: IntersectionObserver | undefined
    if (!window.matchMedia(query).matches) {
      observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-in')
        observer?.unobserve(entry.target)
      }), { rootMargin: '0px 0px -8% 0px' })
      page.querySelectorAll('[data-reveal]').forEach(element => observer?.observe(element))
      page.classList.add('has-reveal') // only hide things once something is there to show them again
    }
    return () => { window.removeEventListener('scroll', onScroll); observer?.disconnect() }
  }, [root])
}
