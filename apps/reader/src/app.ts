import { h } from './dom.ts';
import { parseRoute, routeHref, type Route } from './router.ts';
import { createLazyAudioBus } from './runtime/lazy-audio-bus.ts';
import { errorView, type Cleanup, type ViewContext } from './views/shared.ts';
import { shelfView } from './views/shelf.ts';

export function startApp(): void {
  const back = h('span', { class: 'kn-back-slot' });
  const title = h('span', { class: 'kn-bar-title' });
  const audio = createLazyAudioBus();
  const bar = h(
    'header',
    { class: 'kn-bar' },
    back,
    title,
    h(
      'button',
      {
        type: 'button',
        class: 'kn-settings-btn',
        'aria-label': 'Reading settings',
        onClick: () => void import('./views/settings.ts').then((m) => m.openSettings(audio)),
      },
      'Aa',
    ),
  );
  const main = h('main', { class: 'kn-main', id: 'main' });
  document.body.append(bar, main);

  let cleanup: Cleanup | null = null;
  let generation = 0;

  const navigate = (route: Route, push = true): void => {
    if (push) history.pushState(null, '', routeHref(route));
    void show(route);
  };

  const link = (route: Route, ...children: (Node | string | null)[]): HTMLAnchorElement => {
    const a = h('a', { href: routeHref(route) }, ...children);
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      navigate(route);
    });
    return a;
  };

  const ctx: ViewContext = {
    main,
    audio,
    link,
    setBar(text, backTo) {
      title.textContent = text;
      document.title = backTo ? `${text} · Kinetic Reader` : 'Kinetic Reader';
      const a = backTo ? link(backTo, '‹') : null;
      a?.setAttribute('class', 'kn-back');
      a?.setAttribute('aria-label', 'Back');
      back.replaceChildren(...(a ? [a] : []));
    },
  };

  const show = async (route: Route): Promise<void> => {
    const mine = ++generation;
    cleanup?.();
    cleanup = null;
    main.removeAttribute('style');
    // Soft Page Harmony tokens belong to the open book only (re-applied by dna-apply.ts).
    for (const k of ['--dna-page-bg', '--dna-page-font', '--dna-page-accent'])
      document.documentElement.style.removeProperty(k);
    main.replaceChildren();
    scrollTo(0, 0);
    try {
      let result: Cleanup | null = null;
      if (route.view === 'shelf') await shelfView(ctx);
      else if (route.view === 'seasons')
        await (await import('./views/toc.ts')).seasonsView(ctx, route.novel);
      else if (route.view === 'chapters')
        await (await import('./views/toc.ts')).chaptersView(ctx, route.novel, route.season);
      else result = await (await import('./views/reading.ts')).readingView(ctx, route);
      if (mine !== generation) result?.();
      else cleanup = result;
    } catch (err) {
      if (mine === generation) errorView(main, err);
    }
  };

  // Writer live preview: a tiny lazy chunk; ordinary readers never download it.
  if (
    new URLSearchParams(location.search).get('preview') === '1' ||
    '__KN_OFFLINE_PREVIEW__' in window
  ) {
    void import('./preview/view.ts')
      .then((m) => m.startPreview(ctx))
      .catch((err: unknown) => errorView(main, err));
    return;
  }

  addEventListener('popstate', () => void show(parseRoute(location.search, location.hash)));
  void show(parseRoute(location.search, location.hash));
}
