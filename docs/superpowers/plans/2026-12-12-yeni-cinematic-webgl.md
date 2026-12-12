# /yeni Sinematik WebGL Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** `/yeni`'ye WebGL "Hücreden pakete" bölümü, sinematik atmosfer ve UI iyileştirmeleri eklemek; DayScene korunur.
**Architecture:** WebGL sahneleri `@react-three/fiber` ile, `next/dynamic({ ssr:false })` üzerinden yüklenen istemci bileşenleri. Kaydırma ilerlemesi framer-motion `useScroll` ile ölçülüp sahneye ref üzerinden aktarılır (her frame React render yok).
**Tech Stack:** Next 16, React 19, three, @react-three/fiber, framer-motion, Tailwind 4.
**Spec:** docs/superpowers/specs/2026-12-12-yeni-cinematic-webgl-design.md

## Global Constraints
- `/` ve `DayScene` davranışı değişmez. `/yeni` noindex kalır.
- `prefers-reduced-motion` veya WebGL yoksa: statik, okunur içerik.
- Mobil: DPR ≤ 1.5, daha az parçacık.

## Review Focus
- WebGL context yok (eski cihaz) → bölüm metinleri yine görünür, sayfa hata vermez.
- Reduced motion → animasyon yok, adımlar düz liste.
- SSR → `three` sunucuda import edilmez (build hatası olmaz).
- Küçük ekran → metin sahneyi kapatmaz, yatay taşma yok.
- Hızlı kaydırma → adım metni ve sahne senkron kalır.

### Task 1: Pack timeline modeli
**Files:** Create `components/yeni/pack-build/steps.ts`
**Produces:** `PACK_STEPS: {key,title,body}[]` (5 adım), `stepAt(p:number): {index:number; local:number}` (p∈[0,1] → adım ve adım içi 0..1).
- [ ] stepAt(0)→{0,0}, stepAt(1)→{4,1}, stepAt(0.5)→{2,0.5}; build tip kontrolü.

### Task 2: WebGL paket sahnesi
**Files:** Create `components/yeni/pack-build/pack-scene.tsx` (Canvas, hücreler instancedMesh, holder, nikel, BMS, shirink, kıvılcım).
**Consumes:** `stepAt`. Props: `progress: MotionValue<number>`.
- [ ] Görsel doğrulama: tarayıcıda 5 adımın her biri.

### Task 3: Bölüm kabuğu
**Files:** Create `components/yeni/pack-build/pack-build-section.tsx`; Modify `app/yeni/page.tsx` (DayScene ile Manifesto arası).
- [ ] Sticky tam ekran, adım metinleri, ilerleme çubuğu, CTA; reduced-motion/WebGL yok yedeği.

### Task 4: Atmosfer + UI
**Files:** Create `components/yeni/atmosphere.tsx` (WebGL parçacık katmanı, DayScene arkası), Modify `yeni-header.tsx` (cam efekti), `yeni.css` (grain/vinyet), `solutions-reel.tsx` (kart ışığı/derinlik).
- [ ] DayScene görünümü değişmeden kalır; header okunur.

### Task 5: Doğrulama ve push
- [ ] `npm run lint`, `npm run build` temiz; tarayıcıda /yeni masaüstü + mobil; commit + push main.
